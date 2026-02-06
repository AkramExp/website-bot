// middleware/ipFilter.js

const logger = require('../utils/logger');

class IPFilterService {
    constructor() {
        // Blocked IPs (can be loaded from database)
        this.blockedIPs = new Set([
            // Add known malicious IPs
        ]);

        // Allowed IPs (for admin endpoints)
        this.allowedIPs = new Set([
            '127.0.0.1',
            '::1',
            // Add your office IPs for admin access
        ]);

        // Blocked IP ranges (CIDR notation)
        this.blockedRanges = [
            // Example: '192.168.1.0/24'
        ];
    }

    /**
     * Check if IP is blocked
     */
    isBlocked(ip) {
        // Direct match
        if (this.blockedIPs.has(ip)) {
            return true;
        }

        // Range match (simplified - use ipaddr.js for production)
        // TODO: Implement CIDR range checking

        return false;
    }

    /**
     * Check if IP is allowed (for admin endpoints)
     */
    isAllowed(ip) {
        return this.allowedIPs.has(ip);
    }

    /**
     * Add IP to blocklist
     */
    blockIP(ip, reason) {
        this.blockedIPs.add(ip);
        logger.warn(`IP blocked: ${ip}`, { reason });

        // TODO: Persist to database
    }

    /**
     * Remove IP from blocklist
     */
    unblockIP(ip) {
        this.blockedIPs.delete(ip);
        logger.info(`IP unblocked: ${ip}`);

        // TODO: Update database
    }
}

const ipFilterService = new IPFilterService();

/**
 * Middleware to block malicious IPs
 */
const blockMaliciousIPs = (req, res, next) => {
    const ip = req.ip;

    if (ipFilterService.isBlocked(ip)) {
        logger.warn(`Blocked IP attempted access: ${ip}`, {
            path: req.path,
            userAgent: req.get('user-agent'),
        });

        return res.status(403).json({
            success: false,
            error: 'Access denied',
        });
    }

    next();
};

/**
 * Middleware to restrict admin endpoints to allowed IPs
 */
const requireAllowedIP = (req, res, next) => {
    const ip = req.ip;

    // In development, allow all
    if (process.env.NODE_ENV === 'development') {
        return next();
    }

    if (!ipFilterService.isAllowed(ip)) {
        logger.warn(`Unauthorized IP attempted admin access: ${ip}`);

        return res.status(403).json({
            success: false,
            error: 'Admin access restricted to allowed IP addresses',
        });
    }

    next();
};

module.exports = {
    blockMaliciousIPs,
    requireAllowedIP,
    ipFilterService,
};