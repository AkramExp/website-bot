const EMBEDDING_CONFIG = {
    model: 'text-embedding-3-small',  // Primary choice
    dimensions: 1536,                 // Default for this model
    encoding_format: 'float',         // Required for MongoDB

    // Alternative (if you need higher quality):
    // model: 'text-embedding-3-large',
    // dimensions: 3072,
    // Cost: 5x more expensive
};