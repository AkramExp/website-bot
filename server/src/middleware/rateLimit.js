// middleware/rateLimit.js

const rateLimit = require('express-rate-limit');
const logger = require('../utils/logger');

// General API rate limiter
const apiLimiter = rateLimit({
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 60000, // 1 minute
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 10,
    message: {
        success: false,
        error: 'Too many requests from this IP, please try again later.',
    },
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
        logger.warn(`Rate limit exceeded for IP: ${req.ip}`);
        res.status(429).json({
            success: false,
            error: 'Too many requests, please try again later.',
        });
    },
});

// Stricter limiter for chat endpoint
const chatLimiter = rateLimit({
    windowMs: 60000, // 1 minute
    max: 10,
    skipSuccessfulRequests: false,
    keyGenerator: (req) => {
        // Use session_id if available, otherwise IP
        return req.body?.session_id || req.ip;
    },
});

// More permissive for admin endpoints
const adminLimiter = rateLimit({
    windowMs: 60000,
    max: 100,
});

module.exports = { apiLimiter, chatLimiter, adminLimiter };