import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load root .env if present, then backend/.env
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const NODE_ENV = process.env.NODE_ENV || 'development';

const JWT_SECRET_MIN_LENGTH = 32;
const TEST_JWT_SECRET = 'opspulse-test-only-jwt-secret-do-not-use-in-production';

/**
 * Resolve the JWT signing secret. There is no insecure fallback: outside of the
 * test environment a missing or weak secret is a fatal configuration error, so
 * the server fails fast at startup. The test environment receives an ephemeral
 * secret so the suite can run without external configuration.
 */
export function resolveJwtSecret({ secret, nodeEnv }) {
  if (typeof secret === 'string' && secret.trim().length >= JWT_SECRET_MIN_LENGTH) {
    return secret;
  }
  if (nodeEnv === 'test') {
    return TEST_JWT_SECRET;
  }
  throw new Error(
    `JWT_SECRET is required and must be at least ${JWT_SECRET_MIN_LENGTH} characters long. ` +
      'Set a strong, random JWT_SECRET environment variable before starting the server.'
  );
}

export const env = {
  nodeEnv: NODE_ENV,
  port: Number(process.env.PORT) || 5001,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/opspulse',
  jwtSecret: resolveJwtSecret({ secret: process.env.JWT_SECRET, nodeEnv: NODE_ENV }),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  useInMemoryDb: process.env.USE_IN_MEMORY_DB === 'true',
  seedDemoData: process.env.SEED_DEMO_DATA !== 'false',
};
