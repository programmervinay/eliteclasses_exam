// Vercel Serverless Endpoint: Authenticated Redis-Cached Published Exams & Subjects by Class
import { createClient } from '@supabase/supabase-js';
import { cacheGet, cacheSet, getCacheBackend } from '../_lib/redis.js';
import { applyApiSecurityHeaders, sanitizeClass } from '../_lib/security.js';

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://thmpfhhqtplgiosjebwx.supabase.co';
const supabaseAnonKey =
  process.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRobXBmaGhxdHBsZ2lvc2plYnd4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQyMDc4ODYsImV4cCI6MjEwOTc4Mzg4Nn0.oUvrLMFAkBd1KTqVlxWgrdniiK3cqpU91EGT6YI0XgQ';

export default async function handler(req, res) {
  applyApiSecurityHeaders(req, res, 'GET,OPTIONS');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const authHeader = req.headers?.authorization || '';
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    if (!bearerToken) {
      return res.status(401).json({ error: 'Authentication required to load exams' });
    }

    const targetClass = sanitizeClass(req.query?.class, '10th');
    if (targetClass === 'all') {
      return res.status(400).json({ error: 'Specific student class is required' });
    }

    // Create a per-request Supabase client carrying the user's JWT so RLS executes as the signed-in user
    const userSupabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: {
          Authorization: `Bearer ${bearerToken}`,
        },
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const {
      data: { user },
      error: authErr,
    } = await userSupabase.auth.getUser(bearerToken);

    if (authErr || !user) {
      return res.status(401).json({ error: 'Invalid or expired session' });
    }

    const { data: userProfile, error: profileErr } = await userSupabase
      .from('profiles')
      .select('class, role, is_blocked')
      .eq('id', user.id)
      .single();

    if (profileErr || !userProfile || userProfile.is_blocked) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const isPrivileged =
      userProfile.role === 'admin' ||
      userProfile.role === 'teacher' ||
      user.email?.toLowerCase() === 'gitwala.vinay@gmail.com';

    if (!isPrivileged && userProfile.class !== targetClass) {
      return res.status(403).json({ error: 'Class access denied' });
    }

    // Versioned key (v2) bypasses any previously cached empty arrays from unauthenticated queries
    const cacheKey = `elite:exams:v2:${targetClass}`;
    const forceRefresh = req.query?.refresh === '1';

    if (!forceRefresh) {
      const cachedPayload = await cacheGet(cacheKey);
      if (
        cachedPayload &&
        Array.isArray(cachedPayload.exams) &&
        cachedPayload.exams.length > 0 &&
        Array.isArray(cachedPayload.subjects) &&
        cachedPayload.subjects.length > 0
      ) {
        res.setHeader('X-Cache', 'HIT');
        res.setHeader('X-Cache-Backend', getCacheBackend());
        res.setHeader('Cache-Control', 'private, max-age=10, stale-while-revalidate=30');
        return res.status(200).json({ ...cachedPayload, cached: true });
      }
    }

    const [{ data: examsData, error: examsErr }, { data: subjectsData, error: subErr }] =
      await Promise.all([
        userSupabase
          .from('exams')
          .select('*, subject:subjects(*)')
          .eq('class', targetClass)
          .in('status', ['published', 'scheduled', 'completed'])
          .order('created_at', { ascending: false }),
        userSupabase
          .from('subjects')
          .select('*')
          .eq('class', targetClass)
          .order('name'),
      ]);

    if (examsErr) throw examsErr;
    if (subErr) throw subErr;

    const payload = {
      exams: examsData || [],
      subjects: subjectsData || [],
      targetClass,
      backend: getCacheBackend(),
      cachedAt: new Date().toISOString(),
    };

    // Only cache when subjects exist (prevents poisoning cache with empty RLS responses)
    if (Array.isArray(subjectsData) && subjectsData.length > 0) {
      await cacheSet(cacheKey, payload, 60);
    }

    res.setHeader('X-Cache', 'MISS');
    res.setHeader('X-Cache-Backend', getCacheBackend());
    res.setHeader('Cache-Control', 'private, max-age=10, stale-while-revalidate=30');
    return res.status(200).json({ ...payload, cached: false });
  } catch (err) {
    console.error('Exams cache error:', err);
    return res.status(500).json({ error: 'Failed to load exams cache' });
  }
}
