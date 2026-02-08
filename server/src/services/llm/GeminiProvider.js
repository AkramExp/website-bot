// services/llm/GeminiProvider.js

const { GoogleGenerativeAI } = require('@google/generative-ai');
const LLMProvider = require('./LLMProvider');
const logger = require('../../utils/logger');

class GeminiProvider extends LLMProvider {

    constructor(config = {}) {
        super();

        const apiKey = config.apiKey || process.env.GEMINI_API_KEY;

        if (!apiKey) {
            throw new Error('Gemini API key not provided');
        }

        this.client = new GoogleGenerativeAI(apiKey);

        this.config = {
            model: config.model || process.env.GEMINI_CHAT_MODEL || 'gemini-2.5-flash',
            temperature: parseFloat(config.temperature || process.env.GEMINI_TEMPERATURE || 0.3),
            maxTokens: parseInt(config.maxTokens || process.env.GEMINI_MAX_TOKENS || 500),
            embeddingModel: config.embeddingModel || process.env.GEMINI_EMBEDDING_MODEL || 'text-embedding-004',
        };

        logger.info('Gemini Provider initialized', {
            model: this.config.model,
            embeddingModel: this.config.embeddingModel,
        });
    }

    async generateCompletion({ systemPrompt, userPrompt, temperature, maxTokens }) {
        try {
            const model = this.client.getGenerativeModel({
                model: this.config.model,
                systemInstruction: systemPrompt,
            });

            const generationConfig = {
                temperature: temperature ?? this.config.temperature,
                maxOutputTokens: maxTokens ?? this.config.maxTokens,
                topP: 1,
                topK: 40,
            };

            const result = await model.generateContent({
                contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
                generationConfig,
            });

            const response = result.response;
            const text = response.text();

            // Gemini doesn't provide detailed token usage like OpenAI
            // Estimate tokens (rough approximation)
            const estimateTokens = (str) => Math.ceil(str.length / 4);

            return {
                content: text,
                model: this.config.model,
                usage: {
                    prompt_tokens: estimateTokens(systemPrompt + userPrompt),
                    completion_tokens: estimateTokens(text),
                    total_tokens: estimateTokens(systemPrompt + userPrompt + text),
                },
            };

        } catch (error) {
            logger.error('Gemini completion error:', error);

            // Handle specific Gemini errors
            if (error.message?.includes('quota')) {
                throw new Error('Gemini API quota exceeded');
            }
            if (error.message?.includes('blocked')) {
                throw new Error('Content blocked by Gemini safety filters');
            }

            throw new Error(`Gemini API error: ${error.message}`);
        }
    }

    async generateEmbedding(text) {
        try {
            const model = this.client.getGenerativeModel({
                model: this.config.embeddingModel,
            });

            // Clean and truncate text
            const cleanedText = text.trim().replace(/\s+/g, ' ');
            const maxChars = 30000;
            const truncatedText = cleanedText.length > maxChars
                ? cleanedText.substring(0, maxChars)
                : cleanedText;

            const result = await model.embedContent(truncatedText);

            return result.embedding.values;

        } catch (error) {
            logger.error('Gemini embedding error:', error);
            throw new Error(`Gemini embedding error: ${error.message}`);
        }
    }

    async generateEmbeddingsBatch(texts) {
        try {
            const model = this.client.getGenerativeModel({
                model: this.config.embeddingModel,
            });

            // Gemini supports batch embedding
            const result = await model.batchEmbedContents({
                requests: texts.map(text => ({
                    content: { parts: [{ text }] },
                })),
            });

            return result.embeddings.map(emb => emb.values);

        } catch (error) {
            logger.error('Gemini batch embedding error:', error);

            // Fallback to sequential processing
            logger.warn('Falling back to sequential embedding generation');
            const embeddings = [];
            for (const text of texts) {
                const embedding = await this.generateEmbedding(text);
                embeddings.push(embedding);
            }
            return embeddings;
        }
    }

    getName() {
        return 'gemini';
    }

}

module.exports = GeminiProvider;