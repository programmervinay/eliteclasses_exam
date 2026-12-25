// Serverless Redis Cache Layer (Upstash Redis with Bounded In-Memory TTL Fallback)
import { Redis } from '@upstash/redis';

const upstashUrl = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '';
const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '';

let redisClient = null;
if (upstashUrl && upstashToken) {
  redisClient = new Redis({
    url: upstashUrl,
    token: upstashToken,
  });
}

// Lightweight per-instance fallback cache when Upstash env vars are not yet configured
const memoryCache = new Map();
const MAX_MEMORY_ENTRIES = 100;

export function getCacheBackend() {
  return redisClient ? 'upstash-redis' : 'memory-fallback';
}

export async function cacheGet(key) {
  if (redisClient) {
    try {
      const value = await redisClient.get(key);
      return value ?? null;
    } catch (err) {
      console.warn('Redis GET warning:', err?.message || err);
    }
  }

  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    memoryCache.delete(key);
    return null;
  }
  return entry.value;
}

export async function cacheSet(key, value, ttlSeconds = 60) {
  if (redisClient) {
    try {
      await redisClient.set(key, value, { ex: ttlSeconds });
      return true;
    } catch (err) {
      console.warn('Redis SET warning:', err?.message || err);
    }
  }

  if (memoryCache.size >= MAX_MEMORY_ENTRIES) {
    const oldestKey = memoryCache.keys().next().value;
    if (oldestKey) memoryCache.delete(oldestKey);
  }
  memoryCache.set(key, {
    value,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
  return true;
}

export async function cacheDel(keys) {
  const keyList = Array.isArray(keys) ? keys : [keys];
  if (keyList.length === 0) return;

  if (redisClient) {
    try {
      await redisClient.del(...keyList);
    } catch (err) {
      console.warn('Redis DEL warning:', err?.message || err);
    }
  }

  for (const k of keyList) {
    memoryCache.delete(k);
  }
}
