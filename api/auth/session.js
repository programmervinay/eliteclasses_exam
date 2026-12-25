// Vercel Serverless Endpoint: Hardened HttpOnly Secure Session Cookie Sync
import { createClient } from '@supabase/supabase-js';
import { applyApiSecurityHeaders } from '../_lib/security.js';
import { serializeSecureCookie } from '../_lib/cookies.js';

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://thmpfhhqtplgiosjebwx.supabase.co';
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRobXBmaGhxdHBsZ2lvc2plYnd4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQyMDc4ODYsImV4cCI6MjEwOTc4Mzg4Nn0.oUvrLMFAkBd1KTqVlxWgrdniiK3cqpU91EGT6YI0XgQ';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

export default async function handler(req, res) {
  applyApiSecurityHeaders(req, res, 'POST,DELETE,OPTIONS');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method === 'DELETE') {
    res.setHeader(
      'Set-Cookie',
      serializeSecureCookie('elite_session_active', '', { maxAge: 0, sameSite: 'Lax', httpOnly: true }, req)
    );
    return res.status(200).json({ success: true, cleared: true });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    if (!token) {
      return res.status(401).json({ error: 'Missing bearer token' });
    }

    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) {
      return res.status(401).json({ error: 'Invalid session token' });
    }

    res.setHeader(
      'Set-Cookie',
      serializeSecureCookie(
        'elite_session_active',
        '1',
        {
          maxAge: 60 * 60 * 24 * 7, // 7 days
          sameSite: 'Lax',
          httpOnly: true,
        },
        req
      )
    );

    return res.status(200).json({ success: true, verified: true });
  } catch (err) {
    console.error('Session cookie sync error:', err);
    return res.status(500).json({ error: 'Session sync failed' });
  }
}
