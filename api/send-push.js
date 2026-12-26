// Vercel Serverless Function: Dispatch Background Web Push to Students (Redis Cached + Injection Safe)
import * as webpush from 'web-push';
import { createClient } from '@supabase/supabase-js';
import { cacheGet, cacheSet, cacheDel, getCacheBackend } from './_lib/redis.js';
import {
  applyApiSecurityHeaders,
  sanitizeClass,
  sanitizeNotificationType,
  sanitizeText,
  sanitizeLinkUrl,
} from './_lib/security.js';

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://thmpfhhqtplgiosjebwx.supabase.co';
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRobXBmaGhxdHBsZ2lvc2plYnd4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQyMDc4ODYsImV4cCI6MjEwOTc4Mzg4Nn0.oUvrLMFAkBd1KTqVlxWgrdniiK3cqpU91EGT6YI0XgQ';

const vapidPublicKey = process.env.VITE_VAPID_PUBLIC_KEY || 'BFJPifna1_cGRL797r4nGHMUZh5o45Z-yg1OaTAjFumUILCSSVNRTDWx7r_XTZjonpEROPv8SC_wvkv3YP8PCZg';
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY || 'XkbcGIHWsSQkyQaYdqze6Pbt_GNcajyE584DG_W_T2w';

webpush.setVapidDetails(
  'mailto:gitwala.vinay@gmail.com',
  vapidPublicKey,
  vapidPrivateKey
);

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
    const body = req.body || {};
    const safeClass = sanitizeClass(body.targetClass, 'all');
    const safeTitle = sanitizeText(body.title, 180);
    const safeMessage = sanitizeText(body.message, 800);
    const safeLinkUrl = sanitizeLinkUrl(body.linkUrl, '/dashboard');
    const safeType = sanitizeNotificationType(body.notificationType, 'exam');

    if (!safeTitle || !safeMessage) {
      return res.status(400).json({ error: 'Title and message are required' });
    }

    // 1. Fetch push subscriptions via Redis cache first, falling back to parameterized Supabase query
    const cacheKey = `elite:push_subs:${safeClass}`;
    let subscriptions = await cacheGet(cacheKey);
    let cacheHit = Boolean(subscriptions);

    if (!subscriptions) {
      let query = supabase.from('push_subscriptions').select('*');
      if (safeClass !== 'all') {
        query = query.in('student_class', [safeClass, 'all']);
      }

      const { data: dbSubs, error: dbError } = await query;

      if (dbError) {
        console.warn('Could not query push_subscriptions table:', dbError.message);
        return res.status(200).json({
          success: true,
          sent: 0,
          total: 0,
          note: `Database subscription table notice: ${dbError.message}`,
        });
      }

      subscriptions = dbSubs || [];
      await cacheSet(cacheKey, subscriptions, 120);
    }

    res.setHeader('X-Cache', cacheHit ? 'HIT' : 'MISS');
    res.setHeader('X-Cache-Backend', getCacheBackend());

    if (!subscriptions || subscriptions.length === 0) {
      return res.status(200).json({
        success: true,
        sent: 0,
        total: 0,
        message: 'No registered push devices found for this class.',
      });
    }

    // 2. Prepare Web Push Payload
    const payload = JSON.stringify({
      title: safeTitle.startsWith('Elite') ? safeTitle : `Elite Classes: ${safeTitle}`,
      message: safeMessage,
      body: safeMessage,
      link_url: safeLinkUrl,
      notification_type: safeType,
      tag: `elite-${Date.now()}`,
      timestamp: Date.now(),
    });

    let sentCount = 0;
    let failedCount = 0;
    const expiredEndpoints = [];

    // 3. Dispatch pushes in parallel
    await Promise.all(
      subscriptions.map(async (sub) => {
        try {
          const pushSubscription = {
            endpoint: sub.endpoint,
            keys: {
              p256dh: sub.p256dh,
              auth: sub.auth,
            },
          };

          await webpush.sendNotification(pushSubscription, payload);
          sentCount++;
        } catch (err) {
          failedCount++;
          if (err.statusCode === 404 || err.statusCode === 410) {
            expiredEndpoints.push(sub.endpoint);
          } else {
            console.warn('Web push delivery warning:', err.message);
          }
        }
      })
    );

    // 4. Clean up expired endpoints & invalidate Redis push cache
    if (expiredEndpoints.length > 0) {
      await supabase
        .from('push_subscriptions')
        .delete()
        .in('endpoint', expiredEndpoints);
      await cacheDel([
        'elite:push_subs:all',
        'elite:push_subs:4th',
        'elite:push_subs:5th',
        'elite:push_subs:6th',
        'elite:push_subs:7th',
        'elite:push_subs:8th',
        'elite:push_subs:9th',
        'elite:push_subs:10th',
      ]);
    }

    return res.status(200).json({
      success: true,
      sent: sentCount,
      total: subscriptions.length,
      failed: failedCount,
      targetClass: safeClass,
      cached: cacheHit,
    });
  } catch (err) {
    console.error('Error in send-push handler:', err);
    return res.status(500).json({ error: err.message || 'Push dispatch failed' });
  }
}
