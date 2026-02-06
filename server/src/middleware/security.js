// middleware/security.js

const helmet = require('helmet');
const cors = require('cors');

/**
 * Security headers configuration
 */
const securityHeaders = helmet({
    // Content Security Policy
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            scriptSrc: ["'self'"],
            imgSrc: ["'self'", 'data:', 'https:'],
            connectSrc: ["'self'"],
            fontSrc: ["'self'"],
            objectSrc: ["'none'"],
            mediaSrc: ["'self'"],
            frameSrc: ["'none'"],
        },
    },

    // Prevent clickjacking
    frameguard: {
        action: 'deny',
    },

    // Hide X-Powered-By header
    hidePoweredBy: true,

    // Prevent MIME type sniffing
    noSniff: true,

    // Enable HSTS
    hsts: {
        maxAge: 31536000, // 1 year
        includeSubDomains: true,
        preload: true,
    },

    // Prevent DNS prefetching
    dnsPrefetchControl: {
        allow: false,
    },

    // Prevent IE from executing downloads
    ieNoOpen: true,

    // XSS Protection
    xssFilter: true,
});

/**
 * CORS configuration
 */
const corsOptions = {
    origin: function (origin, callback) {
        // Allowed origins
        const allowedOrigins = [
            process.env.FRONTEND_URL || 'http://localhost:3000',
            'https://yourdomain.com',
            'https://www.yourdomain.com',
        ];

        // Allow requests with no origin (mobile apps, curl, etc.)
        if (!origin) return callback(null, true);

        if (allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true, // Allow cookies
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 86400, // 24 hours
};

module.exports = {
    securityHeaders,
    corsOptions: cors(corsOptions),
};