// services/embeddingService.js

const OpenAI = require("openai")

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

class EmbeddingService {

    /**
     * Generate embedding for a single text
     * @param {string} text - Text to embed
     * @returns {Promise<number[]>} - 1536-dimensional vector
     */
    async generateEmbedding(text) {
        try {
            // Input validation
            if (!text || typeof text !== 'string') {
                throw new Error('Invalid text input for embedding');
            }

            // Trim and normalize whitespace
            const cleanedText = text.trim().replace(/\s+/g, ' ');

            if (cleanedText.length === 0) {
                throw new Error('Cannot generate embedding for empty text');
            }

            // Truncate if too long (OpenAI limit: ~8191 tokens for text-embedding-3-small)
            // Rough estimate: 1 token ≈ 4 characters
            const maxChars = 30000; // ~7500 tokens (safe margin)
            const truncatedText = cleanedText.length > maxChars
                ? cleanedText.substring(0, maxChars)
                : cleanedText;

            // Call OpenAI API
            const response = await openai.embeddings.create({
                model: 'text-embedding-3-small',
                input: truncatedText,
                encoding_format: 'float', // MongoDB requires float array
            });

            // Extract embedding vector
            const embedding = response.data[0].embedding;

            // Validation
            if (!Array.isArray(embedding) || embedding.length !== 1536) {
                throw new Error('Invalid embedding format received from OpenAI');
            }

            return embedding;

        } catch (error) {
            console.error('Embedding generation failed:', error);

            // Distinguish between different error types
            if (error.response?.status === 429) {
                throw new Error('OpenAI API rate limit exceeded. Retry later.');
            } else if (error.response?.status === 401) {
                throw new Error('Invalid OpenAI API key');
            } else {
                throw new Error(`Embedding generation failed: ${error.message}`);
            }
        }
    }

    /**
     * Generate embeddings for multiple texts (batched)
     * OpenAI allows up to 2048 inputs per request
     * @param {string[]} texts - Array of texts
     * @returns {Promise<number[][]>} - Array of embeddings
     */
    async generateEmbeddingsBatch(texts) {
        try {
            if (!Array.isArray(texts) || texts.length === 0) {
                throw new Error('Invalid batch input');
            }

            // OpenAI limit: 2048 inputs per request
            const BATCH_SIZE = 2048;

            if (texts.length <= BATCH_SIZE) {
                // Single batch
                const response = await openai.embeddings.create({
                    model: 'text-embedding-3-small',
                    input: texts,
                    encoding_format: 'float',
                });

                return response.data.map(item => item.embedding);

            } else {
                // Multiple batches
                const embeddings = [];
                for (let i = 0; i < texts.length; i += BATCH_SIZE) {
                    const batch = texts.slice(i, i + BATCH_SIZE);
                    const response = await openai.embeddings.create({
                        model: 'text-embedding-3-small',
                        input: batch,
                        encoding_format: 'float',
                    });
                    embeddings.push(...response.data.map(item => item.embedding));
                }
                return embeddings;
            }

        } catch (error) {
            console.error('Batch embedding generation failed:', error);
            throw error;
        }
    }

    /**
     * Generate embedding optimized for question-answer pairs
     * Combines question and answer for better semantic matching
     * @param {string} question 
     * @param {string} answer 
     * @returns {Promise<number[]>}
     */
    async generateKnowledgeEmbedding(question, answer) {
        // Strategy: Embed the question (primary) with answer context
        // This helps match user queries to the right knowledge

        // Option 1: Question-only (simpler, faster)
        // return this.generateEmbedding(question);

        // Option 2: Question + Answer prefix (better semantic coverage)
        const combinedText = `${question}\n\nAnswer: ${answer.substring(0, 200)}`;
        return this.generateEmbedding(combinedText);
    }

}

module.exports = new EmbeddingService();