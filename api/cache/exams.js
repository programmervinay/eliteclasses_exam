// Vercel Serverless Endpoint: Redis-Cached Published Exams & Subjects by Class
import { createClient } from '@supabase/supabase-js';
import { cacheGet, cacheSet, getCacheBackend } from '../_lib/redis.js';
import { applyApiSecurityHeaders, sanitizeClass } from '../_lib/security.js';

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://thmpfhhqtplgiosjebwx.supabase.co';
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRobXBmaGhxdHBsZ2lvc2plYnd4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQyMDc4ODYsImV4cCI6MjEwOTc4Mzg4Nn0.oUvrLMFAkBd1KTqVlxWgrdniiK3cqpU91EGT6YI0XgQ';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

export default async function handler(req, res) {
  applyApiSecurityHeaders(req, res, 'GET,OPTIONS');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const targetClass = sanitizeClass(req.query?.class, '10th');
    if (targetClass === 'all') {
      return res.status(400).json({ error: 'Specific student class is required' });
    }

    const cacheKey = `elite:exams:${targetClass}`;
    const forceRefresh = req.query?.refresh === '1';

    if (!forceRefresh) {
      const cachedPayload = await cacheGet(cacheKey);
      if (cachedPayload) {
        res.setHeader('X-Cache', 'HIT');
        res.setHeader('X-Cache-Backend', getCacheBackend());
        res.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=45');
        return res.status(200).json({ ...cachedPayload, cached: true });
      }
    }

    const [{ data: examsData, error: examsErr }, { data: subjectsData, error: subErr }] =
      await Promise.all([
        supabase
          .from('exams')
          .select('*, subject:subjects(*)')
          .eq('class', targetClass)
          .in('status', ['published', 'scheduled', 'completed'])
          .order('created_at', { ascending: false }),
        supabase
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

    await cacheSet(cacheKey, payload, 60);

    res.setHeader('X-Cache', 'MISS');
    res.setHeader('X-Cache-Backend', getCacheBackend());
    res.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=45');
    return res.status(200).json({ ...payload, cached: false });
  } catch (err) {
    console.error('Exams cache error:', err);
    return res.status(500).json({ error: 'Failed to load exams cache' });
  }
}
