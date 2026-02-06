// middleware/advancedRateLimit.js

const rateLimit = require('express-rate-limit');
const RedisStore = require('rate-limit-redis');
const Redis = require('ioredis');
const logger = require('../utils/logger');

// Redis client (optional but recommended for production)
const redisClient = process.env.REDIS_URL
    ? new Redis(process.env.REDIS_URL)
    : null;

/**
 * LAYER 1: Global API Rate Limiter
 * Protects entire API from being overwhelmed
 */
const globalLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 100, // 100 requests per minute globally
    message: {
        success: false,
        error: 'Server is experiencing high traffic. Please try again later.',
    },
    standardHeaders: true,
    legacyHeaders: false,
    // Use Redis if available, otherwise in-memory
    store: redisClient ? new RedisStore({
        client: redisClient,
        prefix: 'rl:global:',
    }) : undefined,
});

/**
 * LAYER 2: Per-IP Chat Rate Limiter
 * Prevents individual users from spamming
 */
const chatIPLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 10, // 10 requests per minute per IP
    skipSuccessfulRequests: false,
    keyGenerator: (req) => {
        // Use forwarded IP if behind proxy (e.g., nginx, CloudFlare)
        return req.headers['x-forwarded-for']?.split(',')[0].trim() ||
            req.headers['x-real-ip'] ||
            req.ip;
    },
    handler: (req, res) => {
        const ip = req.ip;
        logger.warn(`Rate limit exceeded for IP: ${ip}`, {
            path: req.path,
            userAgent: req.get('user-agent'),
        });

        res.status(429).json({
            success: false,
            error: 'Too many requests. Please wait a minute before trying again.',
            retry_after: 60,
        });
    },
    store: redisClient ? new RedisStore({
        client: redisClient,
        prefix: 'rl:ip:',
    }) : undefined,
});

/**
 * LAYER 3: Per-Session Rate Limiter
 * Prevents session abuse
 */
const chatSessionLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 15, // Slightly higher than IP limit (allows multi-device same user)
    keyGenerator: (req) => {
        return req.body?.session_id || req.ip;
    },
    skipFailedRequests: true, // Don't count failed requests
    store: redisClient ? new RedisStore({
        client: redisClient,
        prefix: 'rl:session:',
    }) : undefined,
});

/**
 * LAYER 4: Sliding Window Rate Limiter (More sophisticated)
 * Prevents burst attacks that reset at window boundaries
 */
class SlidingWindowRateLimiter {
    constructor(windowMs, maxRequests) {
        this.windowMs = windowMs;
        this.maxRequests = maxRequests;
        this.requests = new Map(); // key -> array of timestamps
    }

    async isAllowed(key) {
        const now = Date.now();
        const windowStart = now - this.windowMs;

        // Get existing requests for this key
        let timestamps = this.requests.get(key) || [];

        // Remove expired timestamps
        timestamps = timestamps.filter(ts => ts > windowStart);

        // Check if limit exceeded
        if (timestamps.length >= this.maxRequests) {
            return {
                allowed: false,
                retryAfter: Math.ceil((timestamps[0] - windowStart) / 1000),
            };
        }

        // Add current request
        timestamps.push(now);
        this.requests.set(key, timestamps);

        // Cleanup old entries periodically
        if (Math.random() < 0.01) { // 1% chance
            this._cleanup();
        }

        return { allowed: true };
    }

    _cleanup() {
        const now = Date.now();
        for (const [key, timestamps] of this.requests.entries()) {
            const validTimestamps = timestamps.filter(ts => ts > now - this.windowMs);
            if (validTimestamps.length === 0) {
                this.requests.delete(key);
            } else {
                this.requests.set(key, validTimestamps);
            }
        }
    }
}

// Instantiate sliding window limiter
const slidingWindowLimiter = new SlidingWindowRateLimiter(
    60 * 1000, // 1 minute
    10 // 10 requests
);

/**
 * Middleware wrapper for sliding window limiter
 */
const slidingWindowMiddleware = async (req, res, next) => {
    const key = req.ip;
    const result = await slidingWindowLimiter.isAllowed(key);

    if (!result.allowed) {
        return res.status(429).json({
            success: false,
            error: 'Rate limit exceeded',
            retry_after: result.retryAfter,
        });
    }

    next();
};

/**
 * Cost-based rate limiter
 * Tracks cumulative cost and blocks if threshold exceeded
 */
class CostBasedRateLimiter {
    constructor(maxCostPerHour = 1.0) { // $1 per hour max
        this.maxCostPerHour = maxCostPerHour;
        this.costs = new Map(); // key -> { cost, windowStart }
    }

    async trackCost(key, cost) {
        const now = Date.now();
        const hourAgo = now - 60 * 60 * 1000;

        let record = this.costs.get(key) || { cost: 0, windowStart: now };

        // Reset if window expired
        if (record.windowStart < hourAgo) {
            record = { cost: 0, windowStart: now };
        }

        // Add new cost
        record.cost += cost;
        this.costs.set(key, record);

        // Check if exceeded
        if (record.cost > this.maxCostPerHour) {
            logger.warn(`Cost limit exceeded for key: ${key}`, {
                cost: record.cost,
                limit: this.maxCostPerHour,
            });
            return false;
        }

        return true;
    }

    async isAllowed(key) {
        const record = this.costs.get(key);
        if (!record) return true;

        const now = Date.now();
        const hourAgo = now - 60 * 60 * 1000;

        if (record.windowStart < hourAgo) {
            return true;
        }

        return record.cost < this.maxCostPerHour;
    }
}

const costLimiter = new CostBasedRateLimiter(1.0); // $1/hour

module.exports = {
    globalLimiter,
    chatIPLimiter,
    chatSessionLimiter,
    slidingWindowMiddleware,
    costLimiter,
};