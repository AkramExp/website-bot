// scripts/listAllGeminiModels.js

require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function listAllModels() {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

    try {
        console.log('Fetching all available Gemini models...\n');
        console.log('API Key:', process.env.GEMINI_API_KEY.substring(0, 10) + '...\n');

        const models = await genAI.listModels();

        console.log(`Found ${models.length} models\n`);
        console.log('='.repeat(70));

        // Group models by type
        const embeddingModels = [];
        const chatModels = [];
        const otherModels = [];

        models.forEach(model => {
            const methods = model.supportedGenerationMethods || [];

            if (methods.includes('embedContent')) {
                embeddingModels.push(model);
            } else if (methods.includes('generateContent')) {
                chatModels.push(model);
            } else {
                otherModels.push(model);
            }
        });

        // Display embedding models
        console.log('\n🔍 EMBEDDING MODELS (support embedContent):');
        console.log('─'.repeat(70));

        if (embeddingModels.length === 0) {
            console.log('❌ No embedding models found!');
            console.log('\nThis could mean:');
            console.log('1. Your API key does not have access to embedding models');
            console.log('2. Embedding models are not available in your region');
            console.log('3. You need to enable the Generative Language API in Google Cloud Console\n');
        } else {
            embeddingModels.forEach(model => {
                console.log(`\n✅ ${model.name}`);
                console.log(`   Display Name: ${model.displayName}`);
                console.log(`   Description: ${model.description || 'N/A'}`);
                console.log(`   Methods: ${model.supportedGenerationMethods.join(', ')}`);
                console.log(`   Input Token Limit: ${model.inputTokenLimit || 'N/A'}`);
                console.log(`   Output Token Limit: ${model.outputTokenLimit || 'N/A'}`);
            });
        }

        // Display chat models
        console.log('\n\n💬 CHAT MODELS (support generateContent):');
        console.log('─'.repeat(70));

        chatModels.slice(0, 5).forEach(model => {
            console.log(`\n✅ ${model.name}`);
            console.log(`   Display Name: ${model.displayName}`);
        });

        if (chatModels.length > 5) {
            console.log(`\n... and ${chatModels.length - 5} more chat models`);
        }

        // Summary
        console.log('\n\n📊 SUMMARY:');
        console.log('─'.repeat(70));
        console.log(`Total models: ${models.length}`);
        console.log(`Embedding models: ${embeddingModels.length}`);
        console.log(`Chat models: ${chatModels.length}`);
        console.log(`Other models: ${otherModels.length}`);

        // Recommendations
        console.log('\n\n💡 RECOMMENDATIONS:');
        console.log('─'.repeat(70));

        if (embeddingModels.length === 0) {
            console.log('\n❌ NO EMBEDDING MODELS AVAILABLE');
            console.log('\nYou have 2 options:');
            console.log('\n1. Use OpenAI for embeddings (recommended):');
            console.log('   - Reliable and well-tested');
            console.log('   - 1536 dimensions (text-embedding-3-small)');
            console.log('   - Cost: $0.02 per 1M tokens');
            console.log('\n2. Check Google Cloud Console:');
            console.log('   - Go to https://console.cloud.google.com/');
            console.log('   - Enable "Generative Language API"');
            console.log('   - Generate a new API key');
        } else {
            console.log('\n✅ Use this embedding model:');
            console.log(`   Model: ${embeddingModels[0].name}`);
        }

    } catch (error) {
        console.error('❌ Error:', error.message);

        if (error.message.includes('API key')) {
            console.log('\n⚠️  Your API key may be invalid or expired');
            console.log('Get a new one from: https://makersuite.google.com/app/apikey');
        }
    }
}

listAllModels();