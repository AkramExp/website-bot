// scripts/createVectorIndex.js

require('dotenv').config();
const { MongoClient } = require('mongodb');

async function createVectorIndex() {
    const client = new MongoClient(process.env.MONGODB_URI);

    try {
        console.log('Connecting to MongoDB...');
        await client.connect();
        console.log('✓ Connected\n');

        const db = client.db('chatbot');
        const collection = db.collection('knowledgebases');

        console.log('Creating 768-dimension vector search index...');

        const result = await collection.createSearchIndex({
            name: 'vector_index',
            type: 'vectorSearch',
            definition: {
                fields: [
                    {
                        type: 'vector',
                        path: 'embedding',
                        numDimensions: 768,  // Gemini dimensions
                        similarity: 'cosine',
                    },
                    {
                        type: 'filter',
                        path: 'status',
                    },
                    {
                        type: 'filter',
                        path: 'category',
                    },
                ],
            },
        });

        console.log('✓ Vector index created!');
        console.log('Index ID:', result);
        console.log('\nNote: Index is building. Check Atlas UI for "ACTIVE" status.');
        console.log('This usually takes 1-5 minutes.\n');

    } catch (error) {
        if (error.code === 68) {
            console.log('⚠️  Index "vector_index" already exists');
            console.log('Delete it first with: node scripts/deleteVectorIndex.js');
        } else {
            console.error('❌ Error:', error.message);
        }
    } finally {
        await client.close();
    }
}

createVectorIndex();