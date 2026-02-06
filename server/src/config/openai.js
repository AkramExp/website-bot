// config/openai.js

const OpenAI = require('openai');

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

// Model configuration
const CHAT_CONFIG = {
    model: 'gpt-4o-mini',  // Cost-effective for production
    temperature: 0.3,      // Low temperature for consistency
    max_tokens: 500,       // Limit response length
    top_p: 1,
    frequency_penalty: 0,
    presence_penalty: 0,
};

// Alternative for higher quality (more expensive)
const CHAT_CONFIG_PREMIUM = {
    model: 'gpt-4o',
    temperature: 0.3,
    max_tokens: 800,
};

module.exports = { openai, CHAT_CONFIG, CHAT_CONFIG_PREMIUM };