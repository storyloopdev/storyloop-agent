/**
 * Application-Wide Rate Limiter for Tinybird API
 *
 * Uses Upstash Redis with sliding window algorithm to protect
 * our Tinybird quota across all users and serverless instances.
 *
 * Why Upstash?
 * - Industry standard for serverless rate limiting
 * - Works across all Next.js/Vercel instances
 * - Sliding window prevents request bursts
 * - ~$0.20/100k requests (essentially free)
 */

import 'server-only'

import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'

// Lazy initialization to avoid errors when env vars are missing
let limiter: Ratelimit | null = null

function getRateLimiter(): Ratelimit | null {
  if (limiter) return limiter

  const url = process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN

  // Skip rate limiting if Upstash is not configured
  // This allows local development without Redis
  if (!url || !token) {
    return null
  }

  const redis = new Redis({ url, token })

  // Tinybird free tier: 1000 requests/day
  // Using 800/day gives us 20% buffer for safety
  // Sliding window distributes requests evenly throughout the day
  limiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(800, '1 d'),
    prefix: 'tinybird',
    analytics: true, // Enable Upstash analytics dashboard
  })

  return limiter
}

export interface RateLimitResult {
  allowed: boolean
  remaining: number
  resetAt: Date
}

/**
 * Check if we can make a Tinybird request
 *
 * Uses a global key so all requests across all users share the same limit.
 * This protects our Tinybird quota at the application level.
 *
 * @returns Result with allowed status, remaining requests, and reset time
 */
export async function checkTinybirdRateLimit(): Promise<RateLimitResult> {
  const rateLimiter = getRateLimiter()

  // If rate limiter not configured, allow all requests
  // Circuit breaker will still catch actual 429s from Tinybird
  if (!rateLimiter) {
    return {
      allowed: true,
      remaining: Infinity,
      resetAt: new Date(),
    }
  }

  const { success, remaining, reset } = await rateLimiter.limit('global')

  return {
    allowed: success,
    remaining,
    resetAt: new Date(reset),
  }
}

/**
 * Get current rate limit status without consuming a request
 *
 * Useful for debugging or showing remaining quota in UI
 */
export async function getTinybirdRateLimitStatus(): Promise<RateLimitResult | null> {
  const rateLimiter = getRateLimiter()

  if (!rateLimiter) {
    return null
  }

  // Use remaining() to check status without consuming
  const { remaining, reset } = await rateLimiter.getRemaining('global')

  return {
    allowed: remaining > 0,
    remaining,
    resetAt: new Date(reset),
  }
}
