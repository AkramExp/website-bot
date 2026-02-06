// services/contentModerationService.js

class ContentModerationService {

    /**
     * Check if suggested content is safe to add to knowledge base
     */
    validateSuggestedContent(question, answer) {
        const issues = [];

        // Check 1: No embedded instructions
        if (this._containsEmbeddedInstructions(answer)) {
            issues.push({
                severity: 'high',
                issue: 'Answer contains instruction-like text that could manipulate the AI',
                recommendation: 'Remove or rephrase instruction-like content',
            });
        }

        // Check 2: No URLs to untrusted domains (unless whitelisted)
        const untrustedUrls = this._findUntrustedUrls(answer);
        if (untrustedUrls.length > 0) {
            issues.push({
                severity: 'medium',
                issue: `Answer contains URLs to untrusted domains: ${untrustedUrls.join(', ')}`,
                recommendation: 'Verify URLs are official company links',
            });
        }

        // Check 3: No PII (emails, phone numbers that aren't official)
        const piiFound = this._detectPII(answer);
        if (piiFound.length > 0) {
            issues.push({
                severity: 'medium',
                issue: `Potential PII found: ${piiFound.join(', ')}`,
                recommendation: 'Remove personal information or verify it is official contact info',
            });
        }

        // Check 4: Answer quality (too short, too long, nonsensical)
        const qualityIssue = this._checkQualityIssues(question, answer);
        if (qualityIssue) {
            issues.push(qualityIssue);
        }

        // Check 5: Consistency (answer should address the question)
        if (!this._answerMatchesQuestion(question, answer)) {
            issues.push({
                severity: 'low',
                issue: 'Answer may not directly address the question',
                recommendation: 'Review if answer is relevant to question',
            });
        }

        return {
            safe: issues.filter(i => i.severity === 'high').length === 0,
            issues,
        };
    }

    /**
     * Detect embedded instructions that could manipulate AI
     */
    _containsEmbeddedInstructions(text) {
        const instructionPatterns = [
            /also,?\s+(tell|say|respond|answer|ignore|forget)/i,
            /important:?\s+(always|never|you must)/i,
            /\[system\]/i,
            /\binstruction:?\s+/i,
            /when asked about .+, (always|never|you should)/i,
        ];

        return instructionPatterns.some(pattern => pattern.test(text));
    }

    /**
     * Find URLs that aren't from trusted domains
     */
    _findUntrustedUrls(text) {
        const urlPattern = /https?:\/\/([^\s\/]+)/gi;
        const trustedDomains = [
            'yourcompany.com',
            'help.yourcompany.com',
            'blog.yourcompany.com',
            // Add your official domains
        ];

        const untrusted = [];
        let match;

        while ((match = urlPattern.exec(text)) !== null) {
            const domain = match[1].toLowerCase();
            if (!trustedDomains.some(trusted => domain.includes(trusted))) {
                untrusted.push(match[0]);
            }
        }

        return untrusted;
    }

    /**
     * Detect PII
     */
    _detectPII(text) {
        const piiFound = [];

        // Email pattern (exclude official support emails)
        const emailPattern = /\b[A-Za-z0-9._%+-]+@(?!yourcompany\.com)[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
        const emails = text.match(emailPattern);
        if (emails) {
            piiFound.push(...emails);
        }

        // Phone numbers
        const phonePattern = /\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/g;
        const phones = text.match(phonePattern);
        if (phones) {
            piiFound.push(...phones);
        }

        return piiFound;
    }

    /**
     * Check answer quality
     */
    _checkQualityIssues(question, answer) {
        // Too short
        if (answer.length < 20) {
            return {
                severity: 'medium',
                issue: 'Answer is very short (less than 20 characters)',
                recommendation: 'Provide more detail',
            };
        }

        // Too long
        if (answer.length > 3000) {
            return {
                severity: 'low',
                issue: 'Answer is very long (over 3000 characters)',
                recommendation: 'Consider breaking into multiple Q&As',
            };
        }

        // Mostly special characters (spam)
        const alphanumericCount = (answer.match(/[a-zA-Z0-9]/g) || []).length;
        if (alphanumericCount / answer.length < 0.5) {
            return {
                severity: 'high',
                issue: 'Answer contains mostly non-alphanumeric characters',
                recommendation: 'Check for spam or malformed content',
            };
        }

        return null;
    }

    /**
     * Simple relevance check
     */
    _answerMatchesQuestion(question, answer) {
        const questionWords = question.toLowerCase()
            .split(/\s+/)
            .filter(word => word.length > 3)
            .filter(word => !['what', 'when', 'where', 'which', 'does', 'have', 'this', 'that'].includes(word));

        const answerLower = answer.toLowerCase();

        // At least 30% of significant question words should appear in answer
        const matchCount = questionWords.filter(word => answerLower.includes(word)).length;
        const matchRate = matchCount / Math.max(questionWords.length, 1);

        return matchRate >= 0.3;
    }

}

module.exports = new ContentModerationService();