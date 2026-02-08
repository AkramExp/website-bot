module.exports = {
    // Similarity thresholds (same for both providers)
    SIMILARITY: {
        HIGH_CONFIDENCE: 0.85,
        MEDIUM_CONFIDENCE: 0.75,
        LOW_CONFIDENCE: 0.65,
    },

    // Response types
    RESPONSE_TYPE: {
        CONFIDENT: 'confident',
        UNCERTAIN: 'uncertain',
        NO_KNOWLEDGE: 'no_knowledge',
    },

    // Status values
    STATUS: {
        APPROVED: 'approved',
        PENDING: 'pending',
        REJECTED: 'rejected',
        ARCHIVED: 'archived',
    },

    // Limits
    LIMITS: {
        MAX_QUERY_LENGTH: 500,
        MAX_ANSWER_LENGTH: 5000,
        MAX_CONTEXT_ITEMS: 3,
        MAX_CONVERSATION_HISTORY: 10,
    },

    // Feedback
    FEEDBACK_RATING: {
        POSITIVE: 'positive',
        NEGATIVE: 'negative',
    },

    // Gemini-specific
    GEMINI: {
        EMBEDDING_DIMENSIONS: 3072,
        MAX_INPUT_CHARS: 20000,
        BATCH_DELAY_MS: 100, // Delay between batch requests to avoid rate limits
    },
};