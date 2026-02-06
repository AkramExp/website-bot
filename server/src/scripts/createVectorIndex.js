// scripts/createVectorIndex.js

import { MongoClient } from 'mongodb';

async function createVectorIndex() {
    const client = new MongoClient(process.env.MONGODB_URI);

    try {
        await client.connect();
        const db = client.db('chatbot_db');

        await db.command({
            createSearchIndexes: 'knowledge_base',
            indexes: [
                {
                    name: 'vector_index',
                    type: 'vectorSearch',
                    definition: {
                        fields: [
                            {
                                type: 'vector',
                                path: 'embedding',
                                numDimensions: 1536,
                                similarity: 'cosine'
                            }
                        ]
                    }
                }
            ]
        });

        console.log('Vector search index created successfully');

    } catch (error) {
        console.error('Index creation failed:', error);
    } finally {
        await client.close();
    }
}

createVectorIndex();