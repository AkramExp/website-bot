// services/llm/LLMProvider.js

/**
 * Abstract interface for LLM providers
 * All providers must implement these methods
 */
class LLMProvider {

    /**
     * Generate chat completion
     * @param {Object} params
     * @param {string} params.systemPrompt - System instructions
     * @param {string} params.userPrompt - User message
     * @param {number} params.temperature - Randomness (0-1)
     * @param {number} params.maxTokens - Max response length
     * @returns {Promise<Object>} { content, model, usage: { prompt_tokens, completion_tokens, total_tokens } }
     */
    async generateCompletion(params) {
        throw new Error('generateCompletion must be implemented by provider');
    }

    /**
     * Generate embedding for text
     * @param {string} text - Text to embed
     * @returns {Promise<number[]>} - Embedding vector
     */
    async generateEmbedding(text) {
        throw new Error('generateEmbedding must be implemented by provider');
    }

    /**
     * Generate embeddings in batch
     * @param {string[]} texts - Array of texts
     * @returns {Promise<number[][]>} - Array of embeddings
     */
    async generateEmbeddingsBatch(texts) {
        throw new Error('generateEmbeddingsBatch must be implemented by provider');
    }

    /**
     * Get provider name
     * @returns {string}
     */
    getName() {
        throw new Error('getName must be implemented by provider');
    }

}

module.exports = LLMProvider;