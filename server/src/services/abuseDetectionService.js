// services/abuseDetectionService.js

const Conversation = require('../models/Conversation');
const logger = require('../utils/logger');

class AbuseDetectionService {

    /**
     * Analyze user behavior for abuse patterns
     */
    async analyzeUserBehavior(userId, ipAddress) {
        const now = Date.now();
        const oneHourAgo = new Date(now - 60 * 60 * 1000);

        // Get recent activity
        const recentConversations = await Conversation.find({
            $or: [
                { user_id: userId },
                { ip_address: ipAddress },
            ],
            createdAt: { $gte: oneHourAgo },
        }).lean();

        const flags = [];

        // Pattern 1: Excessive requests
        if (recentConversations.length > 50) {
            flags.push({
                type: 'EXCESSIVE_REQUESTS',
                severity: 'high',
                details: `${recentConversations.length} requests in past hour`,
            });
        }

        // Pattern 2: Rapid-fire requests (< 2 seconds apart)
        const rapidFireCount = this._countRapidFireRequests(recentConversations);
        if (rapidFireCount > 10) {
            flags.push({
                type: 'RAPID_FIRE',
                severity: 'medium',
                details: `${rapidFireCount} requests within 2 seconds of each other`,
            });
        }

        // Pattern 3: Repeated identical queries (bot detection)
        const duplicateCount = this._countDuplicateQueries(recentConversations);
        if (duplicateCount > 5) {
            flags.push({
                type: 'DUPLICATE_QUERIES',
                severity: 'high',
                details: `${duplicateCount} identical queries`,
            });
        }

        // Pattern 4: Consistently flagged queries
        const flaggedCount = recentConversations.filter(c => c.flagged_as_inappropriate).length;
        if (flaggedCount > 3) {
            flags.push({
                type: 'FLAGGED_CONTENT',
                severity: 'high',
                details: `${flaggedCount} flagged queries`,
            });
        }

        // Pattern 5: No positive feedback (all queries get thumbs down)
        const feedbackStats = this._analyzeFeedback(recentConversations);
        if (feedbackStats.total > 10 && feedbackStats.positiveRate < 0.1) {
            flags.push({
                type: 'SUSPICIOUS_FEEDBACK',
                severity: 'low',
                details: `Only ${(feedbackStats.positiveRate * 100).toFixed(0)}% positive feedback`,
            });
        }

        // Determine overall risk level
        const riskLevel = this._calculateRiskLevel(flags);

        if (flags.length > 0) {
            logger.warn('Abuse pattern detected', {
                userId,
                ipAddress,
                flags,
                riskLevel,
            });
        }

        return {
            isAbusive: riskLevel === 'high',
            riskLevel,
            flags,
            shouldBlock: riskLevel === 'high',
            shouldWarn: riskLevel === 'medium',
        };
    }

    /**
     * Count rapid-fire requests
     */
    _countRapidFireRequests(conversations) {
        const sorted = conversations.sort((a, b) =>
            new Date(a.createdAt) - new Date(b.createdAt)
        );

        let rapidCount = 0;
        for (let i = 1; i < sorted.length; i++) {
            const timeDiff = new Date(sorted[i].createdAt) - new Date(sorted[i - 1].createdAt);
            if (timeDiff < 2000) { // Less than 2 seconds
                rapidCount++;
            }
        }

        return rapidCount;
    }

    /**
     * Count duplicate queries
     */
    _countDuplicateQueries(conversations) {
        const queries = conversations.map(c => c.user_query.toLowerCase().trim());
        const uniqueQueries = new Set(queries);
        return queries.length - uniqueQueries.size;
    }

    /**
     * Analyze feedback patterns
     */
    _analyzeFeedback(conversations) {
        const withFeedback = conversations.filter(c => c.feedback?.rating);
        const positive = withFeedback.filter(c => c.feedback.rating === 'positive').length;

        return {
            total: withFeedback.length,
            positive,
            negative: withFeedback.length - positive,
            positiveRate: withFeedback.length > 0 ? positive / withFeedback.length : 0,
        };
    }

    /**
     * Calculate overall risk level
     */
    _calculateRiskLevel(flags) {
        if (flags.length === 0) return 'none';

        const highSeverityCount = flags.filter(f => f.severity === 'high').length;
        const mediumSeverityCount = flags.filter(f => f.severity === 'medium').length;

        if (highSeverityCount >= 2) return 'high';
        if (highSeverityCount >= 1 || mediumSeverityCount >= 2) return 'medium';
        return 'low';
    }

    /**
     * Block abusive user temporarily
     */
    async blockUser(userId, ipAddress, reason, durationMinutes = 60) {
        // In production, store this in Redis or database
        // For now, just log
        logger.warn('User blocked', {
            userId,
            ipAddress,
            reason,
            durationMinutes,
            expiresAt: new Date(Date.now() + durationMinutes * 60 * 1000),
        });

        // TODO: Implement actual blocking mechanism
        // e.g., store in Redis: SET block:${ipAddress} true EX ${durationMinutes * 60}
    }

    /**
     * Check if user is currently blocked
     */
    async isBlocked(userId, ipAddress) {
        // TODO: Check Redis or database
        // For now, return false
        return false;
    }

}

module.exports = new AbuseDetectionService();