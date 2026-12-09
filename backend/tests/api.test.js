import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { resolveJwtSecret, env } from '../src/config/env.js';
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

/**
 * Create a user with an explicit role (bypassing the public register flow,
 * which always assigns the default role) and mint a valid HS256 token for it.
 * Used to exercise role-based authorization for the otherwise unreachable
 * 'viewer' role.
 */
async function createUserWithRole(role) {
  const unique = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const user = await User.create({
    name: `${role} user`,
    email: `${role}-${unique}@opspulse.dev`,
    passwordHash: await bcrypt.hash('Password123', 10),
    role,
  });

  const token = jwt.sign(
    { sub: user._id.toString(), role: user.role, email: user.email },
    env.jwtSecret,
    { algorithm: 'HS256', expiresIn: '1h' }
  );

  return { user, token };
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

    it('ignores a client-supplied privileged role and never creates an admin account', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Admin Attempt',
        email: 'attacker@opspulse.dev',
        password: 'Password123',
        role: 'admin',
      });

      expect(res.status).toBe(201);
      expect(res.body.data.user.role).not.toBe('admin');
      expect(res.body.data.user.role).toBe('engineer');

      const persisted = await User.findOne({ email: 'attacker@opspulse.dev' });
      expect(persisted.role).toBe('engineer');
    });

    it('registers, prevents duplicate emails, logs in, and returns /api/auth/me', async () => {
      const regRes = await request(app).post('/api/auth/register').send({
        name: 'Nokesh K',
        email: 'nokesh@opspulse.dev',
        password: 'Password123',
      });
      expect(regRes.status).toBe(201);
      expect(regRes.body.data.token).toBeTruthy();
      expect(regRes.body.data.user.role).toBe('engineer');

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

    it('sorts incidents by severity with correct pagination', async () => {
      const { token } = await registerEngineer();
      const auth = { Authorization: `Bearer ${token}` };

      const svcRes = await request(app)
        .post('/api/services')
        .set(auth)
        .send({ name: 'Severity Sort Svc', ownerTeam: 'SRE', status: 'operational' });
      const serviceId = svcRes.body.data.service.id;

      const createIncidentWithSeverity = (severity, title) =>
        request(app)
          .post('/api/incidents')
          .set(auth)
          .send({
            title,
            description: 'Created to verify severity ordering logic.',
            severity,
            serviceId,
          });

      await createIncidentWithSeverity('low', 'Low severity note');
      await createIncidentWithSeverity('critical', 'Critical severity outage');
      await createIncidentWithSeverity('medium', 'Medium severity warning');

      const page1 = await request(app).get('/api/incidents?sort=severity&limit=2&page=1');
      expect(page1.status).toBe(200);
      expect(page1.body.data.incidents.map((incident) => incident.severity)).toEqual([
        'critical',
        'medium',
      ]);
      expect(page1.body.data.pagination.total).toBe(3);
      expect(page1.body.data.pagination.totalPages).toBe(2);

      const page2 = await request(app).get('/api/incidents?sort=severity&limit=2&page=2');
      expect(page2.body.data.incidents.map((incident) => incident.severity)).toEqual(['low']);
    });

    it('rejects renaming a service to an existing name with a duplicate error', async () => {
      const { token } = await registerEngineer();
      const auth = { Authorization: `Bearer ${token}` };

      await request(app).post('/api/services').set(auth).send({ name: 'Alpha Service', ownerTeam: 'SRE' });
      const second = await request(app)
        .post('/api/services')
        .set(auth)
        .send({ name: 'Beta Service', ownerTeam: 'SRE' });
      expect(second.status).toBe(201);

      const conflict = await request(app)
        .patch(`/api/services/${second.body.data.service.id}`)
        .set(auth)
        .send({ name: 'Alpha Service' });
      expect(conflict.status).toBe(409);
      expect(conflict.body.error.code).toBe('DUPLICATE_SERVICE');
    });
  });
});

describe('JWT secret resolution', () => {
  it('accepts a strong configured secret', () => {
    const secret = 'a-strong-random-secret-of-sufficient-length';
    expect(resolveJwtSecret({ secret, nodeEnv: 'production' })).toBe(secret);
  });

  it('throws when JWT_SECRET is missing outside the test environment', () => {
    expect(() => resolveJwtSecret({ secret: undefined, nodeEnv: 'development' })).toThrow(
      /JWT_SECRET/
    );
    expect(() => resolveJwtSecret({ secret: '', nodeEnv: 'production' })).toThrow(/JWT_SECRET/);
  });

  it('throws when JWT_SECRET is too short', () => {
    expect(() => resolveJwtSecret({ secret: 'short-secret', nodeEnv: 'production' })).toThrow(
      /JWT_SECRET/
    );
  });

  it('provides an ephemeral fallback only for the test environment', () => {
    expect(resolveJwtSecret({ secret: undefined, nodeEnv: 'test' })).toBeTruthy();
  });
});

describe('Security hardening', () => {
  it('rejects a token signed with a non-HS256 algorithm', async () => {
    const forged = jwt.sign(
      { sub: new mongoose.Types.ObjectId().toString(), role: 'engineer' },
      env.jwtSecret,
      { algorithm: 'HS512', expiresIn: '1h' }
    );

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${forged}`);

    expect(res.status).toBe(401);
  });

  it('rejects protected routes when no token is supplied', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });
});

describe('Authentication middleware', () => {
  it('rejects malformed and invalid Authorization headers with 401', async () => {
    const noBearer = await request(app).get('/api/auth/me').set('Authorization', 'Token abc123');
    expect(noBearer.status).toBe(401);
    expect(noBearer.body.error.code).toBe('UNAUTHORIZED');

    const wrongSecret = jwt.sign({ sub: 'someone' }, 'a-completely-different-secret-123456', {
      algorithm: 'HS256',
      expiresIn: '1h',
    });
    const badSignature = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${wrongSecret}`);
    expect(badSignature.status).toBe(401);
    expect(badSignature.body.error.code).toBe('INVALID_TOKEN');
  });

  it('rejects a valid token whose user no longer exists', async () => {
    const { user, token } = await createUserWithRole('engineer');
    await User.deleteOne({ _id: user._id });

    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('forbids viewers from mutating resources while engineers are allowed', async () => {
    const { token: viewerToken } = await createUserWithRole('viewer');
    const forbidden = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({ name: 'Viewer Service', ownerTeam: 'Ops' });
    expect(forbidden.status).toBe(403);
    expect(forbidden.body.error.code).toBe('FORBIDDEN');

    const { token: engineerToken } = await createUserWithRole('engineer');
    const allowed = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${engineerToken}`)
      .send({ name: 'Engineer Service', ownerTeam: 'Ops' });
    expect(allowed.status).toBe(201);
  });
});

describe('Incident lifecycle', () => {
  async function setupIncidentFixtures() {
    const { token } = await registerEngineer();
    const svcRes = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Lifecycle Service', ownerTeam: 'SRE', status: 'operational' });
    return { token, auth: { Authorization: `Bearer ${token}` }, serviceId: svcRes.body.data.service.id };
  }

  it('creates an incident with an auto-generated opening timeline entry', async () => {
    const { auth, serviceId } = await setupIncidentFixtures();

    const res = await request(app).post('/api/incidents').set(auth).send({
      title: 'Elevated request latency',
      description: 'p99 latency exceeded 2s across all pods.',
      severity: 'high',
      serviceId,
      tags: ['latency'],
    });

    expect(res.status).toBe(201);
    const incident = res.body.data.incident;
    expect(incident.id).toBeTruthy();
    expect(incident.status).toBe('investigating');
    expect(incident.timeline).toHaveLength(1);
    expect(incident.timeline[0].authorName).toBe('Test Engineer');
    expect(incident.service.name).toBe('Lifecycle Service');
  });

  it('rejects incident creation when the referenced service does not exist', async () => {
    const { auth } = await setupIncidentFixtures();

    const res = await request(app).post('/api/incidents').set(auth).send({
      title: 'Ghost service incident',
      description: 'References a non-existent service identifier.',
      severity: 'low',
      serviceId: new mongoose.Types.ObjectId().toString(),
    });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('SERVICE_NOT_FOUND');
  });

  it('edits an incident (PATCH) and records the status transition in the timeline', async () => {
    const { auth, serviceId } = await setupIncidentFixtures();
    const created = await request(app).post('/api/incidents').set(auth).send({
      title: 'Editable incident',
      description: 'Initial description of the reported issue.',
      severity: 'medium',
      serviceId,
    });
    const id = created.body.data.incident.id;

    const res = await request(app).patch(`/api/incidents/${id}`).set(auth).send({
      severity: 'critical',
      assignee: 'On-Call Engineer',
      status: 'identified',
      rootCause: 'Cache stampede under peak load.',
    });

    expect(res.status).toBe(200);
    const updated = res.body.data.incident;
    expect(updated.severity).toBe('critical');
    expect(updated.assignee).toBe('On-Call Engineer');
    expect(updated.status).toBe('identified');
    expect(updated.rootCause).toBe('Cache stampede under peak load.');
    expect(updated.timeline).toHaveLength(2);
  });

  it('rejects an empty incident PATCH payload with 400', async () => {
    const { auth, serviceId } = await setupIncidentFixtures();
    const created = await request(app).post('/api/incidents').set(auth).send({
      title: 'No-op incident',
      description: 'A valid description for the no-op test.',
      severity: 'low',
      serviceId,
    });

    const res = await request(app)
      .patch(`/api/incidents/${created.body.data.incident.id}`)
      .set(auth)
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('fetches a single incident by id and 404s for unknown ids', async () => {
    const { auth, serviceId } = await setupIncidentFixtures();
    const created = await request(app).post('/api/incidents').set(auth).send({
      title: 'Fetchable incident',
      description: 'Details used for the single fetch test.',
      severity: 'high',
      serviceId,
    });
    const id = created.body.data.incident.id;

    const found = await request(app).get(`/api/incidents/${id}`);
    expect(found.status).toBe(200);
    expect(found.body.data.incident.id).toBe(id);

    const missing = await request(app).get(
      `/api/incidents/${new mongoose.Types.ObjectId().toString()}`
    );
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('INCIDENT_NOT_FOUND');
  });

  it('updates incident status through the timeline endpoint', async () => {
    const { auth, serviceId } = await setupIncidentFixtures();
    const created = await request(app).post('/api/incidents').set(auth).send({
      title: 'Timeline incident',
      description: 'Used to verify status transitions via timeline.',
      severity: 'medium',
      serviceId,
    });
    const id = created.body.data.incident.id;

    const res = await request(app)
      .post(`/api/incidents/${id}/timeline`)
      .set(auth)
      .send({ status: 'monitoring', message: 'Mitigation applied, monitoring metrics.' });

    expect(res.status).toBe(201);
    expect(res.body.data.incident.status).toBe('monitoring');
    expect(res.body.data.incident.timeline).toHaveLength(2);
  });

  it('deletes an incident and returns 404 on a second delete', async () => {
    const { auth, serviceId } = await setupIncidentFixtures();
    const created = await request(app).post('/api/incidents').set(auth).send({
      title: 'Disposable incident',
      description: 'This incident is deleted during the test.',
      severity: 'low',
      serviceId,
    });
    const id = created.body.data.incident.id;

    const del = await request(app).delete(`/api/incidents/${id}`).set(auth);
    expect(del.status).toBe(200);
    expect(del.body.data.deletedId).toBe(id);

    const again = await request(app).delete(`/api/incidents/${id}`).set(auth);
    expect(again.status).toBe(404);
  });
});

describe('Service registry', () => {
  it('lists services with active incident counts and a status summary', async () => {
    const { token } = await registerEngineer();
    const auth = { Authorization: `Bearer ${token}` };
    const created = await request(app)
      .post('/api/services')
      .set(auth)
      .send({ name: 'Registry Service', ownerTeam: 'SRE', status: 'degraded' });
    const serviceId = created.body.data.service.id;

    await request(app).post('/api/incidents').set(auth).send({
      title: 'Active registry incident',
      description: 'Counts toward the activeIncidents field.',
      severity: 'high',
      serviceId,
    });

    const res = await request(app).get('/api/services');
    expect(res.status).toBe(200);
    const service = res.body.data.services.find((s) => s.id === serviceId);
    expect(service.activeIncidents).toBe(1);
    expect(service.endpointUrl).toBe('');
    expect(res.body.data.summary.total).toBe(1);
    expect(res.body.data.summary.degraded).toBe(1);
  });

  it('updates service fields and regenerates the slug', async () => {
    const { token } = await registerEngineer();
    const auth = { Authorization: `Bearer ${token}` };
    const created = await request(app)
      .post('/api/services')
      .set(auth)
      .send({ name: 'Original Name', ownerTeam: 'SRE', status: 'operational' });
    const id = created.body.data.service.id;
    expect(created.body.data.service.slug).toBe('original-name');

    const res = await request(app)
      .patch(`/api/services/${id}`)
      .set(auth)
      .send({ name: 'Renamed Service', status: 'outage' });

    expect(res.status).toBe(200);
    expect(res.body.data.service.name).toBe('Renamed Service');
    expect(res.body.data.service.status).toBe('outage');
    expect(res.body.data.service.slug).toBe('renamed-service');
  });

  it('rejects an empty service PATCH payload with 400', async () => {
    const { token } = await registerEngineer();
    const auth = { Authorization: `Bearer ${token}` };
    const created = await request(app)
      .post('/api/services')
      .set(auth)
      .send({ name: 'Static Service', ownerTeam: 'SRE' });

    const res = await request(app)
      .patch(`/api/services/${created.body.data.service.id}`)
      .set(auth)
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects an invalid endpoint URL with 400', async () => {
    const { token } = await registerEngineer();
    const res = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Bad URL Service', ownerTeam: 'SRE', endpointUrl: 'ftp://not-http' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('Invalid API requests', () => {
  it('returns 400 with validation details when required fields are missing', async () => {
    const { token } = await registerEngineer();
    const res = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'x' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(Array.isArray(res.body.error.details)).toBe(true);
    expect(res.body.error.details.length).toBeGreaterThan(0);
  });

  it('rejects out-of-range pagination parameters', async () => {
    const tooBig = await request(app).get('/api/incidents?limit=999');
    expect(tooBig.status).toBe(400);
    expect(tooBig.body.error.code).toBe('VALIDATION_ERROR');

    const badPage = await request(app).get('/api/incidents?page=0');
    expect(badPage.status).toBe(400);
  });

  it('rejects an unknown severity filter value', async () => {
    const res = await request(app).get('/api/incidents?severity=bogus');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns a structured 404 for unknown routes', async () => {
    const res = await request(app).get('/api/definitely-not-a-route');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('ROUTE_NOT_FOUND');
  });
});

describe('MongoDB database operations', () => {
  it('generates a lowercase slug derived from the service name', async () => {
    const service = await Service.create({ name: 'My Cool Service!!', ownerTeam: 'SRE' });
    expect(service.slug).toBe('my-cool-service');
  });

  it('enforces the unique slug constraint at the database layer', async () => {
    await Service.create({ name: 'Unique Name', ownerTeam: 'SRE' });
    await expect(
      Service.create({ name: 'Unique Name', ownerTeam: 'Another Team' })
    ).rejects.toThrow();
  });

  it('persists incidents and reads them back with a populated service reference', async () => {
    const { token } = await registerEngineer();
    const auth = { Authorization: `Bearer ${token}` };
    const svc = await request(app)
      .post('/api/services')
      .set(auth)
      .send({ name: 'DB Service', ownerTeam: 'SRE' });
    const serviceId = svc.body.data.service.id;

    await request(app).post('/api/incidents').set(auth).send({
      title: 'Persisted incident',
      description: 'Verifies persistence and populated reads.',
      severity: 'high',
      serviceId,
    });

    const stored = await Incident.findOne({ title: 'Persisted incident' }).populate('service');
    expect(stored).not.toBeNull();
    expect(stored.service.name).toBe('DB Service');
    expect(stored.status).toBe('investigating');
  });

  it('computes open/critical/resolved stats through the aggregation pipeline', async () => {
    const { token } = await registerEngineer();
    const auth = { Authorization: `Bearer ${token}` };
    const svc = await request(app)
      .post('/api/services')
      .set(auth)
      .send({ name: 'Stats Service', ownerTeam: 'SRE' });
    const serviceId = svc.body.data.service.id;

    await request(app).post('/api/incidents').set(auth).send({
      title: 'Critical open incident',
      description: 'A critical incident that stays open.',
      severity: 'critical',
      serviceId,
    });
    await request(app).post('/api/incidents').set(auth).send({
      title: 'Low open incident',
      description: 'A low severity incident that stays open.',
      severity: 'low',
      serviceId,
    });
    const resolved = await request(app).post('/api/incidents').set(auth).send({
      title: 'Resolved incident',
      description: 'Created directly in the resolved state.',
      severity: 'high',
      status: 'resolved',
      serviceId,
    });
    expect(resolved.body.data.incident.resolvedAt).toBeTruthy();

    const res = await request(app).get('/api/incidents');
    expect(res.status).toBe(200);
    expect(res.body.data.stats.total).toBe(3);
    expect(res.body.data.stats.openCount).toBe(2);
    expect(res.body.data.stats.criticalOpenCount).toBe(1);
    expect(res.body.data.stats.resolvedCount).toBe(1);
  });
});
