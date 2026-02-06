// middleware/sessionSecurity.js

const crypto = require('crypto');
const logger = require('../utils/logger');

class SessionSecurityService {

    /**
     * Generate secure session ID
     */
    generateSessionId() {
        return crypto.randomUUID();
    }

    /**
     * Validate session ID format
     */
    isValidSessionId(sessionId) {
        // Must be UUID v4 format
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        return uuidRegex.test(sessionId);
    }

    /**
     * Detect session hijacking attempts
     */
    async detectSessionHijacking(sessionId, currentIP, currentUserAgent) {
        // Get previous request from this session
        const Conversation = require('../models/Conversation');

        const previousRequest = await Conversation.findOne({
            session_id: sessionId,
        }).sort({ createdAt: -1 }).lean();

        if (!previousRequest) {
            // First request in session
            return { hijacked: false };
        }

        const flags = [];

        // Check 1: IP changed
        if (previousRequest.ip_address && previousRequest.ip_address !== currentIP) {
            flags.push({
                type: 'IP_CHANGE',
                previous: previousRequest.ip_address,
                current: currentIP,
            });
        }

        // Check 2: User agent changed
        if (previousRequest.user_agent && previousRequest.user_agent !== currentUserAgent) {
            flags.push({
                type: 'USER_AGENT_CHANGE',
                previous: previousRequest.user_agent,
                current: currentUserAgent,
            });
        }

        // Check 3: Geolocation changed drastically (requires IP geolocation service)
        // TODO: Implement geo-checking

        if (flags.length > 0) {
            logger.warn('Possible session hijacking detected', {
                sessionId,
                flags,
            });

            return {
                hijacked: flags.length >= 2, // Block if 2+ flags
                suspicious: flags.length === 1,
                flags,
            };
        }

        return { hijacked: false };
    }

}

const sessionSecurity = new SessionSecurityService();

/**
 * Middleware to detect session hijacking
 */
const detectSessionHijacking = async (req, res, next) => {
    const sessionId = req.body?.session_id;

    if (!sessionId) {
        // No session ID provided - allowed for new sessions
        return next();
    }

    // Validate format
    if (!sessionSecurity.isValidSessionId(sessionId)) {
        return res.status(400).json({
            success: false,
            error: 'Invalid session ID format',
        });
    }

    // Check for hijacking
    const ip = req.ip;
    const userAgent = req.get('user-agent');

    const result = await sessionSecurity.detectSessionHijacking(sessionId, ip, userAgent);

    if (result.hijacked) {
        logger.error('Session hijacking blocked', {
            sessionId,
            flags: result.flags,
        });

        return res.status(403).json({
            success: false,
            error: 'Session security violation detected. Please start a new session.',
        });
    }

    if (result.suspicious) {
        logger.warn('Suspicious session activity', {
            sessionId,
            flags: result.flags,
        });
    }

    next();
};

module.exports = {
    sessionSecurity,
    detectSessionHijacking,
};