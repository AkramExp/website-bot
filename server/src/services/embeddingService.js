// services/embeddingService.js (Gemini-only)

const { genAI, GEMINI_CONFIG } = require('../config/gemini');
const logger = require('../utils/logger');

class EmbeddingService {

    constructor() {
        this.model = genAI.getGenerativeModel({
            model: GEMINI_CONFIG.embedding.model,
        });

        logger.info('Embedding service initialized with Gemini', {
            model: GEMINI_CONFIG.embedding.model,
            dimensions: GEMINI_CONFIG.embedding.dimensions,
        });
    }

    /**
     * Generate embedding for a single text
     * @param {string} text - Text to embed
     * @returns {Promise<number[]>} - 768-dimensional vector
     */
    async generateEmbedding(text) {
        try {
            // Input validation
            if (!text || typeof text !== 'string') {
                throw new Error('Invalid text input for embedding');
            }

            // Clean and normalize whitespace
            const cleanedText = text.trim().replace(/\s+/g, ' ');

            if (cleanedText.length === 0) {
                throw new Error('Cannot generate embedding for empty text');
            }

            // Truncate if too long (Gemini limit: ~20,000 characters)
            const maxChars = 20000;
            const truncatedText = cleanedText.length > maxChars
                ? cleanedText.substring(0, maxChars)
                : cleanedText;

            // Call Gemini API
            const result = await this.model.embedContent(truncatedText);

            // Extract embedding vector
            const embedding = result.embedding.values;

            // Validation
            if (!Array.isArray(embedding)) {
                throw new Error('Invalid embedding format received from Gemini');
            }

            return embedding;

        } catch (error) {
            logger.error('Embedding generation failed:', error);

            // Handle specific Gemini errors
            if (error.message?.includes('quota')) {
                throw new Error('Gemini API quota exceeded. Please try again later.');
            } else if (error.message?.includes('API key')) {
                throw new Error('Invalid Gemini API key');
            } else {
                throw new Error(`Embedding generation failed: ${error.message}`);
            }
        }
    }

    /**
     * Generate embeddings for multiple texts (batched)
     * @param {string[]} texts - Array of texts
     * @returns {Promise<number[][]>} - Array of embeddings
     */
    async generateEmbeddingsBatch(texts) {
        try {
            if (!Array.isArray(texts) || texts.length === 0) {
                throw new Error('Invalid batch input');
            }

            // Gemini supports batch embedding with batchEmbedContents
            try {
                const result = await this.model.batchEmbedContents({
                    requests: texts.map(text => ({
                        content: { parts: [{ text: text.trim() }] },
                    })),
                });

                return result.embeddings.map(emb => emb.values);

            } catch (batchError) {
                // Fallback to sequential processing if batch fails
                logger.warn('Batch embedding failed, falling back to sequential processing');

                const embeddings = [];
                for (const text of texts) {
                    const embedding = await this.generateEmbedding(text);
                    embeddings.push(embedding);

                    // Small delay to avoid rate limiting
                    await new Promise(resolve => setTimeout(resolve, 100));
                }
                return embeddings;
            }

        } catch (error) {
            logger.error('Batch embedding generation failed:', error);
            throw error;
        }
    }

    /**
     * Generate embedding optimized for question-answer pairs
     * @param {string} question 
     * @param {string} answer 
     * @returns {Promise<number[]>}
     */
    async generateKnowledgeEmbedding(question, answer) {
        // Strategy: Combine question with answer prefix for better semantic coverage
        const combinedText = `${question}\n\nAnswer: ${answer.substring(0, 200)}`;
        return this.generateEmbedding(combinedText);
    }

    /**
     * Get embedding dimensions
     * @returns {number}
     */
    getEmbeddingDimensions() {
        return GEMINI_CONFIG.embedding.dimensions;
    }

}

module.exports = new EmbeddingService();