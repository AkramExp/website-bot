// utils/geminiErrorHandler.js

const logger = require('./logger');

class GeminiErrorHandler {

    /**
     * Parse and handle Gemini-specific errors
     */
    handleError(error) {
        const errorMessage = error.message || '';

        // Quota exceeded
        if (errorMessage.includes('quota') || errorMessage.includes('RESOURCE_EXHAUSTED')) {
            logger.error('Gemini quota exceeded', { error: errorMessage });
            return {
                userMessage: 'Our AI service is currently experiencing high demand. Please try again in a few moments.',
                retryable: true,
                retryAfter: 60, // seconds
            };
        }

        // Content blocked by safety filters
        if (errorMessage.includes('blocked') || errorMessage.includes('SAFETY')) {
            logger.warn('Content blocked by Gemini safety filters', { error: errorMessage });
            return {
                userMessage: 'I apologize, but I cannot process that request. Please rephrase your question.',
                retryable: false,
            };
        }

        // Invalid API key
        if (errorMessage.includes('API key') || errorMessage.includes('INVALID_ARGUMENT')) {
            logger.error('Invalid Gemini API key', { error: errorMessage });
            return {
                userMessage: 'Service configuration error. Please contact support.',
                retryable: false,
            };
        }

        // Rate limiting
        if (errorMessage.includes('rate limit') || errorMessage.includes('RATE_LIMIT_EXCEEDED')) {
            logger.warn('Gemini rate limit hit', { error: errorMessage });
            return {
                userMessage: 'Too many requests. Please wait a moment and try again.',
                retryable: true,
                retryAfter: 30,
            };
        }

        // Network/timeout errors
        if (errorMessage.includes('timeout') || errorMessage.includes('DEADLINE_EXCEEDED')) {
            logger.warn('Gemini request timeout', { error: errorMessage });
            return {
                userMessage: 'Request timed out. Please try again.',
                retryable: true,
                retryAfter: 5,
            };
        }

        // Generic error
        logger.error('Gemini API error', { error: errorMessage });
        return {
            userMessage: 'An error occurred. Please try again.',
            retryable: true,
            retryAfter: 10,
        };
    }

}

module.exports = new GeminiErrorHandler();