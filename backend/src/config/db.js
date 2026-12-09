import mongoose from 'mongoose';

let memoryServerInstance = null;

/**
 * Connect to MongoDB using the configured URI, or spin up an ephemeral
 * in-memory MongoDB server when explicitly enabled for local evaluation.
 */
export async function connectDatabase({ mongodbUri, useInMemoryDb = false }) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  let targetUri = mongodbUri;

  if (useInMemoryDb) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServerInstance = await MongoMemoryServer.create();
    targetUri = memoryServerInstance.getUri();
  }

  await mongoose.connect(targetUri, {
    serverSelectionTimeoutMS: 5000,
  });

  return mongoose.connection;
}

/**
 * Cleanly close Mongoose and stop any in-memory MongoDB instance.
 */
export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServerInstance) {
    await memoryServerInstance.stop();
    memoryServerInstance = null;
  }
}
