// scripts/createVectorIndex3072.js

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

        console.log('Creating 3072-dimension vector search index...');

        const result = await collection.createSearchIndex({
            name: 'vector_index',
            type: 'vectorSearch',
            definition: {
                fields: [
                    {
                        type: 'vector',
                        path: 'embedding',
                        numDimensions: 3072,  // 3072 dimensions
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
        console.log('\n⚠️  Index is building. Wait 2-5 minutes for ACTIVE status.\n');

    } catch (error) {
        if (error.code === 68) {
            console.log('⚠️  Index already exists');
            console.log('Delete it first: node scripts/deleteVectorIndex.js');
        } else {
            console.error('❌ Error:', error.message);
        }
    } finally {
        await client.close();
    }
}

createVectorIndex();