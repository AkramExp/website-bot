// services/monitoringService.js

const logger = require('../utils/logger');

class MonitoringService {

    constructor() {
        this.metrics = {
            requests: 0,
            errors: 0,
            abuseDetections: 0,
            blockedIPs: 0,
            avgResponseTime: 0,
        };
    }

    /**
     * Track request metrics
     */
    trackRequest(responseTimeMs, success = true) {
        this.metrics.requests++;

        if (!success) {
            this.metrics.errors++;
        }

        // Update average response time (simple moving average)
        this.metrics.avgResponseTime =
            (this.metrics.avgResponseTime * (this.metrics.requests - 1) + responseTimeMs) /
            this.metrics.requests;
    }

    /**
     * Track abuse detection
     */
    trackAbuseDetection(type) {
        this.metrics.abuseDetections++;

        // Alert if abuse rate too high
        if (this.metrics.abuseDetections > 100) {
            this.sendAlert('HIGH_ABUSE_RATE', {
                count: this.metrics.abuseDetections,
                type,
            });
        }
    }

    /**
     * Track blocked IP
     */
    trackBlockedIP(ip, reason) {
        this.metrics.blockedIPs++;

        logger.warn('IP blocked', { ip, reason });
    }

    /**
     * Send alert (integrate with PagerDuty, Slack, etc.)
     */
    sendAlert(alertType, data) {
        logger.error(`ALERT: ${alertType}`, data);

        // TODO: Integrate with alerting service
        // - Send to Slack webhook
        // - Send to PagerDuty
        // - Send email to admins
    }

    /**
     * Get current metrics
     */
    getMetrics() {
        return this.metrics;
    }

    /**
     * Reset metrics (call daily/hourly)
     */
    resetMetrics() {
        this.metrics = {
            requests: 0,
            errors: 0,
            abuseDetections: 0,
            blockedIPs: 0,
            avgResponseTime: 0,
        };
    }

}

module.exports = new MonitoringService();