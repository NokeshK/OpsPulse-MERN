import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { Service } from '../src/models/Service.js';
import { Incident } from '../src/models/Incident.js';

let mongoServer;
let app;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  app = createApp();
});

afterAll(async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Service.deleteMany({}),
    Incident.deleteMany({}),
  ]);
});

async function registerEngineer(overrides = {}) {
  const payload = {
    name: 'Test Engineer',
    email: 'eng@opspulse.dev',
    password: 'StrongPass123',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(payload);
  return res.body.data;
}

describe('OpsPulse REST API', () => {
  it('GET /api/health returns ok and connected database status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.database).toBe('connected');
  });

  describe('Authentication & Authorization', () => {
    it('rejects weak passwords with 400 validation error', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'alice@opspulse.dev',
        password: 'weak',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('registers, prevents duplicate emails, logs in, and returns /api/auth/me', async () => {
      const regRes = await request(app).post('/api/auth/register').send({
        name: 'Nokesh K',
        email: 'nokesh@opspulse.dev',
        password: 'Password123',
      });
      expect(regRes.status).toBe(201);
      expect(regRes.body.data.token).toBeTruthy();

      const dupRes = await request(app).post('/api/auth/register').send({
        name: 'Nokesh Duplicate',
        email: 'nokesh@opspulse.dev',
        password: 'Password123',
      });
      expect(dupRes.status).toBe(409);

      const badLogin = await request(app).post('/api/auth/login').send({
        email: 'nokesh@opspulse.dev',
        password: 'WrongPassword1',
      });
      expect(badLogin.status).toBe(401);

      const loginRes = await request(app).post('/api/auth/login').send({
        email: 'nokesh@opspulse.dev',
        password: 'Password123',
      });
      expect(loginRes.status).toBe(200);

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${loginRes.body.data.token}`);
      expect(meRes.status).toBe(200);
      expect(meRes.body.data.user.email).toBe('nokesh@opspulse.dev');
    });
  });

  describe('Services & Incident Workflows', () => {
    it('blocks unauthenticated mutations with 401', async () => {
      const res = await request(app).post('/api/services').send({
        name: 'Edge Router',
        ownerTeam: 'SRE',
      });
      expect(res.status).toBe(401);
    });

    it('validates ObjectIds and returns 404 for unknown resources', async () => {
      const invalidRes = await request(app).get('/api/incidents/not-an-id');
      expect(invalidRes.status).toBe(400);
      expect(invalidRes.body.error.code).toBe('INVALID_OBJECT_ID');

      const missingId = new mongoose.Types.ObjectId().toString();
      const missingRes = await request(app).get(`/api/incidents/${missingId}`);
      expect(missingRes.status).toBe(404);
    });

    it('supports full service + incident creation, filtering, timeline resolution, and referential delete protection', async () => {
      const { token } = await registerEngineer();

      // 1. Create service
      const svcRes = await request(app)
        .post('/api/services')
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'Auth Gateway',
          category: 'api',
          ownerTeam: 'Platform Security',
          status: 'operational',
          endpointUrl: 'https://auth.example.com/health',
        });

      expect(svcRes.status).toBe(201);
      const serviceId = svcRes.body.data.service.id;

      // 2. Create incident linked to service
      const incRes = await request(app)
        .post('/api/incidents')
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: 'Token verification timeout in eu-west',
          description: 'JWKS fetch timing out after 3s on eu-west pods.',
          severity: 'critical',
          serviceId,
          assignee: 'Nokesh',
          tags: ['auth', 'eu-west'],
        });

      expect(incRes.status).toBe(201);
      const incidentId = incRes.body.data.incident.id;
      expect(incRes.body.data.incident.timeline).toHaveLength(1);

      // 3. Cannot delete service while linked incident exists
      const blockedDeleteSvc = await request(app)
        .delete(`/api/services/${serviceId}`)
        .set('Authorization', `Bearer ${token}`);
      expect(blockedDeleteSvc.status).toBe(409);
      expect(blockedDeleteSvc.body.error.code).toBe('SERVICE_HAS_INCIDENTS');

      // 4. Filter incidents by search query and severity
      const searchRes = await request(app).get('/api/incidents?q=JWKS&severity=critical');
      expect(searchRes.status).toBe(200);
      expect(searchRes.body.data.incidents).toHaveLength(1);
      expect(searchRes.body.data.stats.criticalOpenCount).toBe(1);

      // 5. Transition incident to resolved via timeline update
      const resolveRes = await request(app)
        .post(`/api/incidents/${incidentId}/timeline`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          status: 'resolved',
          message: 'Increased JWKS cache TTL and verified 0% 5xx rate.',
          rootCause: 'Cold Redis cache eviction under peak load.',
        });

      expect(resolveRes.status).toBe(201);
      expect(resolveRes.body.data.incident.status).toBe('resolved');
      expect(resolveRes.body.data.incident.resolvedAt).toBeTruthy();
      expect(resolveRes.body.data.incident.rootCause).toContain('Redis');
      expect(resolveRes.body.data.incident.timeline).toHaveLength(2);

      // 6. Delete incident, then delete service cleanly
      const delIncRes = await request(app)
        .delete(`/api/incidents/${incidentId}`)
        .set('Authorization', `Bearer ${token}`);
      expect(delIncRes.status).toBe(200);

      const delSvcRes = await request(app)
        .delete(`/api/services/${serviceId}`)
        .set('Authorization', `Bearer ${token}`);
      expect(delSvcRes.status).toBe(200);
    });
  });
});
