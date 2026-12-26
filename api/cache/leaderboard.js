// Vercel Serverless Endpoint: Redis-Cached Leaderboard Rankings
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
    const targetClass = sanitizeClass(req.query?.class, 'all');
    const cacheKey = `elite:leaderboard:${targetClass}`;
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

    let query = supabase
      .from('profiles')
      .select('id, full_name, class, school_name, xp_points, role, is_blocked, avatar_url')
      .eq('role', 'student')
      .order('xp_points', { ascending: false });

    if (targetClass !== 'all') {
      query = query.eq('class', targetClass);
    }

    const { data, error } = await query;
    if (error) throw error;

    const active = (data || []).filter(
      (s) => !s.is_blocked && !s.full_name?.startsWith('[FRAUD DELETED]')
    );

    const payload = {
      students: active,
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
    console.error('Leaderboard cache error:', err);
    return res.status(500).json({ error: 'Failed to load leaderboard cache' });
  }
}
