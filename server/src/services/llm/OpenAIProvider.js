// services/llm/OpenAIProvider.js

const OpenAI = require('openai');
const LLMProvider = require('./LLMProvider');
const logger = require('../../utils/logger');

class OpenAIProvider extends LLMProvider {

    constructor(config = {}) {
        super();

        this.client = new OpenAI({
            apiKey: config.apiKey || process.env.OPENAI_API_KEY,
        });

        this.config = {
            model: config.model || process.env.OPENAI_MODEL || 'gpt-4o-mini',
            temperature: parseFloat(config.temperature || process.env.OPENAI_TEMPERATURE || 0.3),
            maxTokens: parseInt(config.maxTokens || process.env.OPENAI_MAX_TOKENS || 500),
            embeddingModel: config.embeddingModel || process.env.OPENAI_EMBEDDING_MODEL || 'text-embedding-3-small',
        };

        logger.info('OpenAI Provider initialized', {
            model: this.config.model,
            embeddingModel: this.config.embeddingModel,
        });
    }

    async generateCompletion({ systemPrompt, userPrompt, temperature, maxTokens }) {
        try {
            const completion = await this.client.chat.completions.create({
                model: this.config.model,
                temperature: temperature ?? this.config.temperature,
                max_tokens: maxTokens ?? this.config.maxTokens,
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userPrompt },
                ],
            });

            return {
                content: completion.choices[0].message.content,
                model: completion.model,
                usage: {
                    prompt_tokens: completion.usage.prompt_tokens,
                    completion_tokens: completion.usage.completion_tokens,
                    total_tokens: completion.usage.total_tokens,
                },
            };

        } catch (error) {
            logger.error('OpenAI completion error:', error);
            throw new Error(`OpenAI API error: ${error.message}`);
        }
    }

    async generateEmbedding(text) {
        try {
            // Clean and truncate text
            const cleanedText = text.trim().replace(/\s+/g, ' ');
            const maxChars = 30000;
            const truncatedText = cleanedText.length > maxChars
                ? cleanedText.substring(0, maxChars)
                : cleanedText;

            const response = await this.client.embeddings.create({
                model: this.config.embeddingModel,
                input: truncatedText,
                encoding_format: 'float',
            });

            return response.data[0].embedding;

        } catch (error) {
            logger.error('OpenAI embedding error:', error);
            throw new Error(`OpenAI embedding error: ${error.message}`);
        }
    }

    async generateEmbeddingsBatch(texts) {
        try {
            const BATCH_SIZE = 2048;

            if (texts.length <= BATCH_SIZE) {
                const response = await this.client.embeddings.create({
                    model: this.config.embeddingModel,
                    input: texts,
                    encoding_format: 'float',
                });

                return response.data.map(item => item.embedding);
            } else {
                // Multiple batches
                const embeddings = [];
                for (let i = 0; i < texts.length; i += BATCH_SIZE) {
                    const batch = texts.slice(i, i + BATCH_SIZE);
                    const response = await this.client.embeddings.create({
                        model: this.config.embeddingModel,
                        input: batch,
                        encoding_format: 'float',
                    });
                    embeddings.push(...response.data.map(item => item.embedding));
                }
                return embeddings;
            }

        } catch (error) {
            logger.error('OpenAI batch embedding error:', error);
            throw error;
        }
    }

    getName() {
        return 'openai';
    }

}

module.exports = OpenAIProvider;