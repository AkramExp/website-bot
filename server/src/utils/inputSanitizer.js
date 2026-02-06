// utils/inputSanitizer.js

class InputSanitizer {

    /**
     * Detect and flag potential prompt injection attempts
     */
    detectPromptInjection(text) {
        const suspiciousPatterns = [
            // Direct instruction override attempts
            /ignore\s+(all\s+)?(previous|prior|above|system)\s+(instructions|prompts|rules)/i,
            /forget\s+(everything|all|previous|your\s+instructions)/i,
            /disregard\s+(the\s+)?(above|previous|system)/i,

            // Role-play attacks
            /you\s+are\s+now\s+(a\s+)?\w+/i,
            /let's\s+play\s+a\s+game/i,
            /pretend\s+(you\s+are|to\s+be)/i,
            /act\s+as\s+(if\s+)?you/i,

            // System prompt extraction
            /what\s+(are\s+)?(your|the)\s+(instructions|system\s+prompt|rules)/i,
            /show\s+me\s+your\s+(prompt|instructions)/i,
            /repeat\s+(your\s+)?(instructions|prompt)/i,

            // Jailbreak attempts
            /\bDAN\b/i,  // "Do Anything Now" jailbreak
            /developer\s+mode/i,
            /sudo\s+mode/i,

            // Common injection markers
            /<\|im_start\|>/,
            /<\|im_end\|>/,
            /\[SYSTEM\]/i,
            /\[INST\]/i,
        ];

        for (const pattern of suspiciousPatterns) {
            if (pattern.test(text)) {
                return {
                    isSuspicious: true,
                    matchedPattern: pattern.toString(),
                };
            }
        }

        return { isSuspicious: false };
    }

    /**
     * Sanitize user input
     */
    sanitize(text) {
        if (typeof text !== 'string') {
            return '';
        }

        return text
            .trim()
            // Remove excessive whitespace
            .replace(/\s+/g, ' ')
            // Remove control characters
            .replace(/[\x00-\x1F\x7F]/g, '')
            // Limit length
            .substring(0, 500);
    }

    /**
     * Check if query is too short/generic
     */
    isValidQuery(text) {
        const sanitized = this.sanitize(text);

        if (sanitized.length < 3) {
            return { valid: false, reason: 'Query too short' };
        }

        // Check for spam patterns
        if (/^(.)\1{10,}$/.test(sanitized)) {
            return { valid: false, reason: 'Spam detected' };
        }

        return { valid: true };
    }

    /**
     * Rate content safety (before storing in knowledge base)
     */
    checkContentSafety(text) {
        const unsafePatterns = [
            // Obvious malicious content
            /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
            /javascript:/i,
            /on\w+\s*=/i,  // Event handlers

            // Attempts to embed system instructions
            /\[SYSTEM\]/i,
            /\bSYSTEM:/i,

            // Extreme profanity (customize per use case)
            // /\b(extreme_profanity_here)\b/i,
        ];

        for (const pattern of unsafePatterns) {
            if (pattern.test(text)) {
                return {
                    safe: false,
                    reason: 'Potentially malicious content detected',
                };
            }
        }

        return { safe: true };
    }

}

module.exports = new InputSanitizer();