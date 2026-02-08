// config/gemini.js

const { GoogleGenerativeAI } = require('@google/generative-ai');

if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY environment variable is required');
}

// Initialize Gemini client
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Configuration
const GEMINI_CONFIG = {
    // Chat model configuration
    chat: {
        model: process.env.GEMINI_CHAT_MODEL || 'gemini-2.5-flash',
        temperature: parseFloat(process.env.GEMINI_TEMPERATURE || '0.3'),
        maxOutputTokens: parseInt(process.env.GEMINI_MAX_TOKENS || '500'),
        topP: 1,
        topK: 40,
    },

    // Embedding model configuration
    embedding: {
        model: process.env.GEMINI_EMBEDDING_MODEL || 'text-embedding-004',
        dimensions: 768, // Gemini embeddings are 768-dimensional
    },

    // Safety settings (adjust based on your needs)
    safetySettings: [
        {
            category: 'HARM_CATEGORY_HARASSMENT',
            threshold: 'BLOCK_MEDIUM_AND_ABOVE',
        },
        {
            category: 'HARM_CATEGORY_HATE_SPEECH',
            threshold: 'BLOCK_MEDIUM_AND_ABOVE',
        },
        {
            category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
            threshold: 'BLOCK_MEDIUM_AND_ABOVE',
        },
        {
            category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
            threshold: 'BLOCK_MEDIUM_AND_ABOVE',
        },
    ],
};

module.exports = { genAI, GEMINI_CONFIG };