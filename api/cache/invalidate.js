// Vercel Serverless Endpoint: Invalidate Redis Cache Keys on Admin/Student Mutations
import { cacheDel, getCacheBackend } from '../_lib/redis.js';
import { applyApiSecurityHeaders, sanitizeClass } from '../_lib/security.js';

const ALL_CLASSES = ['all', '4th', '5th', '6th', '7th', '8th', '9th', '10th'];

export default async function handler(req, res) {
  applyApiSecurityHeaders(req, res, 'POST,OPTIONS');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { scopes = ['leaderboard', 'exams'], targetClass } = req.body || {};
    const validScopes = Array.isArray(scopes) ? scopes : ['leaderboard', 'exams'];
    const classesToClear = targetClass ? [sanitizeClass(targetClass, 'all'), 'all'] : ALL_CLASSES;

    const keys = [];
    for (const scope of validScopes) {
      if (scope === 'leaderboard') {
        for (const cls of classesToClear) keys.push(`elite:leaderboard:${cls}`);
      } else if (scope === 'exams') {
        for (const cls of classesToClear) {
          if (cls !== 'all') {
            keys.push(`elite:exams:v2:${cls}`);
            keys.push(`elite:exams:${cls}`);
          }
        }
      } else if (scope === 'push') {
        for (const cls of classesToClear) keys.push(`elite:push_subs:${cls}`);
      }
    }

    await cacheDel([...new Set(keys)]);

    return res.status(200).json({
      success: true,
      clearedKeys: keys.length,
      backend: getCacheBackend(),
    });
  } catch (err) {
    console.error('Cache invalidation error:', err);
    return res.status(500).json({ error: 'Cache invalidation failed' });
  }
}
