import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { createApp } from './app.js';
import { seedDatabaseIfEmpty } from './utils/seed.js';
import { redactError } from './utils/redact.js';

async function startServer() {
  try {
    await connectDatabase({
      mongodbUri: env.mongodbUri,
      useInMemoryDb: env.useInMemoryDb,
    });
    console.log(
      `[OpsPulse] Connected to MongoDB (${env.useInMemoryDb ? 'in-memory' : 'configured URI'})`
    );

    if (env.seedDemoData) {
      await seedDatabaseIfEmpty();
    }

    const app = createApp();
    const server = app.listen(env.port, () => {
      console.log(`[OpsPulse] API server listening on http://localhost:${env.port}`);
    });

    const shutdown = async (signal) => {
      console.log(`[OpsPulse] ${signal} received. Shutting down gracefully...`);
      server.close(async () => {
        await disconnectDatabase();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('[OpsPulse] Failed to start server:', redactError(error));
    process.exit(1);
  }
}

startServer();
