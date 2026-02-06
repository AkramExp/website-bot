// middleware/abuseDetection.js

const abuseDetectionService = require('../services/abuseDetectionService');
const logger = require('../utils/logger');

/**
 * Middleware to check for abusive behavior before processing request
 */
const detectAbuse = async (req, res, next) => {
    try {
        const userId = req.body?.user_id || 'anonymous';
        const ipAddress = req.ip;

        // Check if already blocked
        const isBlocked = await abuseDetectionService.isBlocked(userId, ipAddress);

        if (isBlocked) {
            return res.status(403).json({
                success: false,
                error: 'Access temporarily restricted due to unusual activity. Please try again later.',
            });
        }

        // Analyze behavior
        const analysis = await abuseDetectionService.analyzeUserBehavior(userId, ipAddress);

        if (analysis.shouldBlock) {
            // Block user
            await abuseDetectionService.blockUser(
                userId,
                ipAddress,
                `Automatic block: ${analysis.flags.map(f => f.type).join(', ')}`,
                60 // 60 minutes
            );

            return res.status(403).json({
                success: false,
                error: 'Access temporarily restricted. Please contact support if you believe this is an error.',
            });
        }

        if (analysis.shouldWarn) {
            // Log warning but allow request
            logger.warn('User flagged for suspicious activity', {
                userId,
                ipAddress,
                flags: analysis.flags,
            });
        }

        // Attach analysis to request for later logging
        req.abuseAnalysis = analysis;

        next();

    } catch (error) {
        logger.error('Abuse detection failed:', error);
        // Don't block on error - fail open
        next();
    }
};

module.exports = { detectAbuse };