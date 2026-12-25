// Vercel Serverless Function: Save / Update Web Push Subscription (Validated + Cache Invalidation)
import { createClient } from '@supabase/supabase-js';
import { cacheDel } from './_lib/redis.js';
import { applyApiSecurityHeaders, isValidUUID, sanitizeClass, sanitizeText } from './_lib/security.js';

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://thmpfhhqtplgiosjebwx.supabase.co';
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRobXBmaGhxdHBsZ2lvc2plYnd4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQyMDc4ODYsImV4cCI6MjEwOTc4Mzg4Nn0.oUvrLMFAkBd1KTqVlxWgrdniiK3cqpU91EGT6YI0XgQ';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

export default async function handler(req, res) {
  applyApiSecurityHeaders(req, res, 'POST,OPTIONS');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { subscription, studentClass, userId } = req.body || {};

    if (!subscription || !subscription.endpoint || !subscription.keys) {
      return res.status(400).json({ error: 'Invalid push subscription payload' });
    }

    // Validate push endpoint is an HTTPS URL
    let parsedEndpoint;
    try {
      parsedEndpoint = new URL(subscription.endpoint);
      if (parsedEndpoint.protocol !== 'https:') {
        return res.status(400).json({ error: 'Push endpoint must use HTTPS' });
      }
    } catch {
      return res.status(400).json({ error: 'Malformed push endpoint URL' });
    }

    const safeClass = sanitizeClass(studentClass, 'all');
    const safeUserId = isValidUUID(userId) ? userId.trim() : null;
    const p256dh = sanitizeText(subscription.keys.p256dh, 300);
    const auth = sanitizeText(subscription.keys.auth, 200);
    const userAgent = sanitizeText(req.headers['user-agent'] || '', 300) || null;

    if (!p256dh || !auth) {
      return res.status(400).json({ error: 'Missing Web Push cryptographic keys' });
    }

    // Upsert subscription into Supabase push_subscriptions table
    const { data, error } = await supabase
      .from('push_subscriptions')
      .upsert(
        [
          {
            endpoint: parsedEndpoint.toString(),
            p256dh,
            auth,
            user_id: safeUserId,
            student_class: safeClass,
            user_agent: userAgent,
            updated_at: new Date().toISOString(),
          },
        ],
        { onConflict: 'endpoint' }
      )
      .select();

    if (error) {
      console.warn('Supabase push_subscriptions upsert notice:', error.message);
      return res.status(200).json({
        success: true,
        saved: false,
        note: error.message,
      });
    }

    // Invalidate cached push subscriptions for this class & 'all'
    await cacheDel([`elite:push_subs:${safeClass}`, 'elite:push_subs:all']);

    return res.status(200).json({
      success: true,
      saved: true,
      data,
    });
  } catch (err) {
    console.error('Error handling push subscription:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
}
