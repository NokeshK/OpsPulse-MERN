import { describe, expect, it } from 'vitest';
import { redactSecrets, redactError } from '../src/utils/redact.js';
import { AppError, errorHandler } from '../src/middleware/errorHandler.js';
import { rateLimit } from '../src/middleware/rateLimit.js';

function createMockResponse() {
  return {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe('redactSecrets', () => {
  it('removes credentials from MongoDB connection strings', () => {
    const uri = 'mongodb+srv://admin:s3cr3tP@cluster0.mongodb.net/opspulse';
    const output = redactSecrets(uri);
    expect(output).not.toContain('s3cr3tP');
    expect(output).toContain('admin:***@');
  });

  it('masks sensitive query parameters', () => {
    const output = redactSecrets('https://api.example.com/callback?token=abcdef&page=1');
    expect(output).not.toContain('abcdef');
    expect(output).toContain('token=***');
  });

  it('returns non-string input unchanged', () => {
    expect(redactSecrets(42)).toBe(42);
  });

  it('builds a log-safe error view without leaking credentials', () => {
    const view = redactError(new Error('failed to connect to mongodb://user:pw@host:27017'));
    expect(view.name).toBe('Error');
    expect(view.message).not.toContain('pw');
    expect(view.message).toContain('user:***@');
  });
});

describe('errorHandler', () => {
  it('hides internal messages for unexpected (non-operational) 5xx errors', () => {
    const res = createMockResponse();
    errorHandler(
      new Error('driver failure at mongodb://user:pass@host/opspulse'),
      {},
      res,
      () => {}
    );

    expect(res.statusCode).toBe(500);
    expect(res.body.success).toBe(false);
    expect(res.body.error.message).toBe('An unexpected error occurred');
    // The raw internal message (and its credentials) must not reach the client.
    expect(JSON.stringify(res.body)).not.toContain('pass');
  });

  it('preserves operational AppError messages for 4xx responses', () => {
    const res = createMockResponse();
    errorHandler(new AppError('Incident not found', 404, 'INCIDENT_NOT_FOUND'), {}, res, () => {});

    expect(res.statusCode).toBe(404);
    expect(res.body.error.code).toBe('INCIDENT_NOT_FOUND');
    expect(res.body.error.message).toBe('Incident not found');
  });
});

describe('rateLimit middleware', () => {
  it('allows requests up to the max then rejects with 429', () => {
    const limiter = rateLimit({ max: 2, windowMs: 60_000, skip: () => false });
    const req = { ip: '10.0.0.1' };
    const nexts = [];

    limiter(req, {}, () => nexts.push('ok'));
    limiter(req, {}, () => nexts.push('ok'));
    limiter(req, {}, (err) => nexts.push(err));

    expect(nexts[0]).toBe('ok');
    expect(nexts[1]).toBe('ok');
    expect(nexts[2]).toBeInstanceOf(AppError);
    expect(nexts[2].statusCode).toBe(429);
    expect(nexts[2].code).toBe('RATE_LIMITED');
  });

  it('tracks separate clients independently', () => {
    const limiter = rateLimit({ max: 1, windowMs: 60_000, skip: () => false });
    const results = [];

    limiter({ ip: '10.0.0.2' }, {}, () => results.push('a-ok'));
    limiter({ ip: '10.0.0.3' }, {}, () => results.push('b-ok'));

    expect(results).toEqual(['a-ok', 'b-ok']);
  });
});
