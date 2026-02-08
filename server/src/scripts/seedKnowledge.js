// scripts/seedKnowledge.js (Gemini version)

require('dotenv').config();
const mongoose = require('mongoose');
const KnowledgeBase = require('../models/KnowledgeBase');
const embeddingService = require('../services/embeddingService');

const SEED_DATA = [
    {
        question: "What is your pricing?",
        answer: "We offer three plans: Basic ($9/month), Pro ($29/month), and Enterprise (custom pricing). All plans include a 14-day free trial.",
        category: "pricing"
    },
    {
        question: "How do I cancel my subscription?",
        answer: "You can cancel anytime from Settings > Billing > Cancel Subscription. You'll retain access until the end of your billing period.",
        category: "billing"
    },
    {
        question: "What features are included in the Pro plan?",
        answer: "The Pro plan includes unlimited projects, advanced analytics, priority support, team collaboration (up to 10 members), and API access.",
        category: "features"
    },
    {
        question: "Do you offer a free trial?",
        answer: "Yes! All plans include a 14-day free trial with full access to all features. No credit card required to start your trial.",
        category: "pricing"
    },
    {
        question: "How do I reset my password?",
        answer: "Click 'Forgot Password' on the login page, enter your email, and we'll send you a reset link. The link is valid for 24 hours.",
        category: "account"
    },
];

async function seedKnowledge() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✓ Connected to MongoDB');

        // Clear existing knowledge (optional - comment out if you want to keep existing data)
        // await KnowledgeBase.deleteMany({});
        // console.log('✓ Cleared existing knowledge');

        for (const item of SEED_DATA) {
            console.log(`\nGenerating embedding for: "${item.question}"`);

            const embedding = await embeddingService.generateKnowledgeEmbedding(
                item.question,
                item.answer
            );

            console.log(`✓ Embedding generated (${embedding.length} dimensions)`);

            await KnowledgeBase.create({
                question: item.question,
                answer: item.answer,
                category: item.category,
                embedding: embedding,
                status: 'approved',
                source: 'admin_seeded',
                version: 1,
                created_by: null,
                approved_by: null,
                created_at: new Date(),
                approved_at: new Date(),
                usage_count: 0,
            });

            console.log('✓ Saved to database');
        }

        console.log('\n✅ Knowledge base seeded successfully!');
        console.log(`Total entries: ${SEED_DATA.length}`);

    } catch (error) {
        console.error('❌ Seeding failed:', error);
        process.exit(1);
    } finally {
        await mongoose.disconnect();
    }
}

seedKnowledge();