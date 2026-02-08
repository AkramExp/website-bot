// services/llm/LLMProviderFactory.js

const OpenAIProvider = require('./OpenAIProvider');
const GeminiProvider = require('./GeminiProvider');
const logger = require('../../utils/logger');

class LLMProviderFactory {

    /**
     * Create LLM provider based on configuration
     * @param {string} providerName - 'openai' or 'gemini'
     * @param {Object} config - Optional provider-specific config
     * @returns {LLMProvider}
     */
    static createProvider(providerName, config = {}) {
        const name = (providerName || process.env.LLM_PROVIDER || 'openai').toLowerCase();

        logger.info(`Creating LLM provider: ${name}`);

        switch (name) {
            case 'openai':
                return new OpenAIProvider(config);

            case 'gemini':
                return new GeminiProvider(config);

            default:
                logger.warn(`Unknown provider: ${name}, falling back to OpenAI`);
                return new OpenAIProvider(config);
        }
    }

    /**
     * Create embedding provider
     * Can be different from chat provider
     */
    static createEmbeddingProvider(providerName, config = {}) {
        const name = (providerName || process.env.EMBEDDING_PROVIDER || process.env.LLM_PROVIDER || 'openai').toLowerCase();

        logger.info(`Creating embedding provider: ${name}`);

        return this.createProvider(name, config);
    }

}

module.exports = LLMProviderFactory;