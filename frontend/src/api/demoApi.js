// demoApi.js
// Self-contained in-memory implementation of the OpsPulse API surface.
// Used when the app is hosted on a static host (e.g. GitHub Pages) where
// there is no Express + MongoDB backend. Data is seeded with realistic
// values that match the running application's seeded demo data.
// State is kept in-memory for the page session only.

const minutesAgo = (mins) => new Date(Date.now() - mins * 60 * 1000).toISOString();

const seededUsers = [
  {
    id: 'u-demo',
    name: 'Nokesh Kothagundla',
    email: 'demo@opspulse.dev',
    role: 'engineer',
  },
  {
    id: 'u-meera',
    name: 'Meera Nair',
    email: 'meera@opspulse.dev',
    role: 'engineer',
  },
];

// Password for the demo account is "DemoPass123!" (accepted by login).
const DEMO_PASSWORD = 'DemoPass123!';
const DEMO_TOKEN = 'demo.jwt.token';

const seededServices = [
  {
    id: 'svc-auth',
    name: 'Auth & Token Gateway',
    category: 'api',
    status: 'operational',
    owningTeam: 'Platform Security',
    healthEndpointUrl: 'https://auth.internal.opspulse.dev/health',
    description: 'OAuth2, JWT issuance, and session validation edge service.',
    createdAt: minutesAgo(60 * 24 * 30),
  },
  {
    id: 'svc-billing',
    name: 'Billing Ledger Worker',
    category: 'worker',
    status: 'degraded',
    owningTeam: 'Payments Engineering',
    healthEndpointUrl: 'https://worker.internal.opspulse.dev/metrics',
    description: 'Asynchronous usage metering and invoice reconciliation queue.',
    createdAt: minutesAgo(60 * 24 * 28),
  },
  {
    id: 'svc-console',
    name: 'Cloud Console Web',
    category: 'frontend',
    status: 'maintenance',
    owningTeam: 'Developer Experience',
    healthEndpointUrl: 'https://console.opspulse.dev',
    description: 'Customer-facing dashboard for cluster and deployment telemetry.',
    createdAt: minutesAgo(60 * 24 * 20),
  },
  {
    id: 'svc-ingress',
    name: 'Kubernetes Ingress Mesh',
    category: 'infrastructure',
    status: 'degraded',
    owningTeam: 'Cloud SRE',
    healthEndpointUrl: 'https://ingress.internal.opspulse.dev/readyz',
    description: 'Multi-zone Envoy ingress controllers and TLS termination.',
    createdAt: minutesAgo(60 * 24 * 15),
  },
  {
    id: 'svc-mongo',
    name: 'Primary MongoDB Cluster',
    category: 'database',
    status: 'operational',
    owningTeam: 'Data Infrastructure',
    healthEndpointUrl: 'https://db.internal.opspulse.dev/health',
    description: 'Three-node replica set backing all operational state.',
    createdAt: minutesAgo(60 * 24 * 40),
  },
];

const makeTimeline = (entries) =>
  entries.map((e, i) => ({
    id: `tl-${i}-${Math.random().toString(36).slice(2, 8)}`,
    status: e.status,
    message: e.message,
    authorName: e.authorName,
    createdAt: e.createdAt,
  }));

const seededIncidents = [
  {
    id: 'inc-001',
    title: 'Payment API response delay',
    description:
      'Payment creation endpoints are intermittently exceeding the 2s SLA due to a slow invoice reconciliation step.',
    severity: 'high',
    status: 'resolved',
    serviceId: 'svc-billing',
    assignee: 'Meera Nair',
    tags: ['payment', 'api', 'latency', 'billing'],
    rootCause: 'A missing database index on the invoice line-item table caused full collection scans under load.',
    timeline: makeTimeline([
      { status: 'identified', message: 'Paging alert fired for payment latency > 2s.', authorName: 'Meera Nair', createdAt: minutesAgo(70) },
      { status: 'investigating', message: 'Traced slow query to invoice reconciliation join.', authorName: 'Meera Nair', createdAt: minutesAgo(60) },
      { status: 'resolved', message: 'Added compound index and verified p95 back under 400ms.', authorName: 'Meera Nair', createdAt: minutesAgo(40) },
    ]),
    createdAt: minutesAgo(75),
    resolvedAt: minutesAgo(40),
    updatedAt: minutesAgo(40),
  },
  {
    id: 'inc-002',
    title: 'Elevated 502 error rate on US-East Envoy ingress nodes',
    description:
      'A subset of Envoy ingress pods in us-east-1 are returning 502s for upstream connections to the auth gateway.',
    severity: 'critical',
    status: 'investigating',
    serviceId: 'svc-ingress',
    assignee: 'Nokesh Kothagundla',
    tags: ['ingress', 'tls', 'us-east'],
    timeline: makeTimeline([
      { status: 'identified', message: 'Error budget burn-rate alert triggered for us-east ingress.', authorName: 'Nokesh Kothagundla', createdAt: minutesAgo(130) },
      { status: 'investigating', message: 'Rolling restart of affected pods; draining two nodes.', authorName: 'Nokesh Kothagundla', createdAt: minutesAgo(100) },
    ]),
    createdAt: minutesAgo(135),
    updatedAt: minutesAgo(100),
  },
  {
    id: 'inc-003',
    title: 'Scheduled CDN cache purge & CSP header rollout',
    description: 'Planned maintenance to purge stale CDN assets and roll out a stricter Content-Security-Policy.',
    severity: 'low',
    status: 'identified',
    serviceId: 'svc-console',
    assignee: 'Meera Nair',
    tags: ['cdn', 'csp', 'maintenance'],
    timeline: makeTimeline([
      { status: 'identified', message: 'Change ticket approved; maintenance window booked.', authorName: 'Meera Nair', createdAt: minutesAgo(320) },
    ]),
    createdAt: minutesAgo(320),
    updatedAt: minutesAgo(320),
  },
  {
    id: 'inc-004',
    title: 'Token refresh storm after deploy',
    description:
      'A bug in the token refresh retry logic caused a thundering herd against the auth gateway immediately after a frontend deploy.',
    severity: 'medium',
    status: 'resolved',
    serviceId: 'svc-auth',
    assignee: 'Nokesh Kothagundla',
    tags: ['auth', 'token', 'deploy'],
    rootCause: 'Missing jitter in the refresh retry backoff caused synchronized requests.',
    timeline: makeTimeline([
      { status: 'identified', message: 'Auth gateway 429 rate observed post-deploy.', authorName: 'Nokesh Kothagundla', createdAt: minutesAgo(60 * 26) },
      { status: 'investigating', message: 'Identified synchronized refresh calls from the SPA.', authorName: 'Nokesh Kothagundla', createdAt: minutesAgo(60 * 25) },
      { status: 'resolved', message: 'Shipped jittered backoff; traffic returned to baseline.', authorName: 'Nokesh Kothagundla', createdAt: minutesAgo(60 * 23) },
    ]),
    createdAt: minutesAgo(60 * 27),
    resolvedAt: minutesAgo(60 * 23),
    updatedAt: minutesAgo(60 * 23),
  },
  {
    id: 'inc-005',
    title: 'MongoDB secondary lag during backup snapshot',
    description: 'Replication lag spiked on a secondary node during the nightly backup snapshot window.',
    severity: 'medium',
    status: 'investigating',
    serviceId: 'svc-mongo',
    assignee: 'Meera Nair',
    tags: ['database', 'backup', 'replication'],
    timeline: makeTimeline([
      { status: 'identified', message: 'Replication lag > 30s on secondary-2 during backup.', authorName: 'Meera Nair', createdAt: minutesAgo(60 * 5) },
      { status: 'investigating', message: 'Snapshot IO saturating the node; moving backups to a dedicated hidden member.', authorName: 'Meera Nair', createdAt: minutesAgo(60 * 4) },
    ]),
    createdAt: minutesAgo(60 * 5 + 5),
    updatedAt: minutesAgo(60 * 4),
  },
  {
    id: 'inc-006',
    title: 'Console search returning stale results',
    description: 'The service search box occasionally returns results from the previous query due to an out-of-order response race.',
    severity: 'low',
    status: 'resolved',
    serviceId: 'svc-console',
    assignee: 'Nokesh Kothagundla',
    tags: ['frontend', 'search', 'race'],
    rootCause: 'No request cancellation on rapid input; late responses overwrote newer ones.',
    timeline: makeTimeline([
      { status: 'identified', message: 'User-reported stale search results.', authorName: 'Nokesh Kothagundla', createdAt: minutesAgo(60 * 50) },
      { status: 'resolved', message: 'Added AbortController to cancel in-flight requests.', authorName: 'Nokesh Kothagundla', createdAt: minutesAgo(60 * 48) },
    ]),
    createdAt: minutesAgo(60 * 50),
    resolvedAt: minutesAgo(60 * 48),
    updatedAt: minutesAgo(60 * 48),
  },
];

let services = JSON.parse(JSON.stringify(seededServices));
let incidents = JSON.parse(JSON.stringify(seededIncidents));

const clone = (x) => JSON.parse(JSON.stringify(x));

const isOpen = (status) => status !== 'resolved';

const serviceById = (id) => services.find((s) => s.id === id);

const enrichIncident = (inc) => {
  const svc = serviceById(inc.serviceId);
  return {
    ...inc,
    service: svc ? { id: svc.id, name: svc.name } : null,
  };
};

const computeServiceSummary = () => {
  const summary = { total: services.length, operational: 0, degraded: 0, maintenance: 0 };
  for (const s of services) summary[s.status] = (summary[s.status] || 0) + 1;
  return summary;
};

const computeStats = (list) => {
  const open = list.filter((i) => isOpen(i.status));
  const resolved = list.filter((i) => i.status === 'resolved' && i.resolvedAt);
  const total = list.length;
  let avgMinutes = 0;
  if (resolved.length) {
    const sum = resolved.reduce((acc, i) => {
      const mins = (new Date(i.resolvedAt) - new Date(i.createdAt)) / 60000;
      return acc + mins;
    }, 0);
    avgMinutes = Math.round(sum / resolved.length);
  }
  return {
    openCount: open.length,
    total,
    criticalOpenCount: list.filter((i) => i.severity === 'critical' && isOpen(i.status)).length,
    resolvedCount: resolved.length,
    avgResolutionMinutes: avgMinutes,
  };
};

const activeIncidentCount = (serviceId) =>
  incidents.filter((i) => i.serviceId === serviceId && isOpen(i.status)).length;

const withServiceCounts = (svc) => ({ ...svc, activeIncidentCount: activeIncidentCount(svc.id) });

let nextServiceSeq = 100;
const newServiceId = () => `svc-${nextServiceSeq++}`;
let nextIncidentSeq = 100;
const newIncidentId = () => `inc-${nextIncidentSeq++}`;

const parseTags = (raw) =>
  String(raw || '')
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 6);

const delay = async (ms = 80) => new Promise((r) => setTimeout(r, ms));

export function createDemoApi() {
  return {
    health: async () => {
      await delay();
      return { status: 'ok', database: 'connected', uptimeSec: 1234, timestamp: new Date().toISOString() };
    },

    register: async (body) => {
      await delay();
      const user = {
        id: `u-${Date.now()}`,
        name: body.name,
        email: body.email,
        role: 'engineer',
      };
      return { user, token: DEMO_TOKEN };
    },

    login: async (body) => {
      await delay();
      const user = seededUsers.find((u) => u.email === body.email);
      if (!user || body.password !== DEMO_PASSWORD) {
        const err = new Error('Invalid email or password.');
        err.status = 401;
        err.code = 'INVALID_CREDENTIALS';
        throw err;
      }
      return { user: clone(user), token: DEMO_TOKEN };
    },

    me: async () => {
      await delay();
      // The demo token always maps to the demo engineer.
      return { user: clone(seededUsers[0]) };
    },

    listServices: async () => {
      await delay();
      return { services: services.map(withServiceCounts), summary: computeServiceSummary() };
    },

    createService: async (body) => {
      await delay();
      const svc = {
        id: newServiceId(),
        name: body.name,
        category: body.category || 'api',
        status: body.status || 'operational',
        owningTeam: body.owningTeam || '',
        healthEndpointUrl: body.healthEndpointUrl || '',
        description: body.description || '',
        createdAt: new Date().toISOString(),
      };
      services.unshift(svc);
      return { service: withServiceCounts(svc) };
    },

    updateService: async (id, body) => {
      await delay();
      const svc = serviceById(id);
      if (!svc) {
        const err = new Error('Service not found.');
        err.status = 404;
        err.code = 'NOT_FOUND';
        throw err;
      }
      Object.assign(svc, body);
      return { service: withServiceCounts(svc) };
    },

    deleteService: async (id) => {
      await delay();
      if (activeIncidentCount(id) > 0) {
        const err = new Error('Cannot delete a service that has linked incidents.');
        err.status = 409;
        err.code = 'REFERENTIAL_INTEGRITY';
        throw err;
      }
      services = services.filter((s) => s.id !== id);
      return {};
    },

    listIncidents: async (params = {}) => {
      await delay();
      let list = incidents.map(enrichIncident);

      const q = (params.q || '').trim().toLowerCase();
      if (q) {
        list = list.filter((i) => {
          const hay = [i.title, i.description, i.assignee, ...(i.tags || [])]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          return hay.includes(q);
        });
      }
      if (params.status && params.status !== 'all') {
        list = list.filter((i) => i.status === params.status);
      }
      if (params.severity && params.severity !== 'all') {
        list = list.filter((i) => i.severity === params.severity);
      }
      if (params.serviceId && params.serviceId !== 'all') {
        list = list.filter((i) => i.serviceId === params.serviceId);
      }

      const sort = params.sort || 'newest';
      list.sort((a, b) => {
        if (sort === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt);
        if (sort === 'severity') {
          const order = { critical: 0, high: 1, medium: 2, low: 3 };
          return order[a.severity] - order[b.severity];
        }
        return new Date(b.createdAt) - new Date(a.createdAt);
      });

      const page = Number(params.page) || 1;
      const limit = Number(params.limit) || 10;
      const total = list.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const paged = list.slice((page - 1) * limit, page * limit);

      return {
        incidents: paged,
        pagination: { page, total, totalPages },
        stats: computeStats(incidents.map(enrichIncident)),
      };
    },

    getIncident: async (id) => {
      await delay();
      const inc = incidents.find((i) => i.id === id);
      if (!inc) {
        const err = new Error('Incident not found.');
        err.status = 404;
        err.code = 'NOT_FOUND';
        throw err;
      }
      return { incident: enrichIncident(inc) };
    },

    createIncident: async (body) => {
      await delay();
      const now = new Date().toISOString();
      const inc = {
        id: newIncidentId(),
        title: body.title,
        description: body.description || '',
        severity: body.severity || 'medium',
        status: body.status || 'investigating',
        serviceId: body.serviceId,
        assignee: body.assignee || '',
        tags: parseTags(body.tags),
        timeline: makeTimeline([
          {
            status: body.status || 'investigating',
            message: body.description || 'Incident reported.',
            authorName: 'Demo Engineer',
            createdAt: now,
          },
        ]),
        createdAt: now,
        updatedAt: now,
      };
      incidents.unshift(inc);
      return { incident: enrichIncident(inc) };
    },

    updateIncident: async (id, body) => {
      await delay();
      const inc = incidents.find((i) => i.id === id);
      if (!inc) {
        const err = new Error('Incident not found.');
        err.status = 404;
        err.code = 'NOT_FOUND';
        throw err;
      }
      Object.assign(inc, body);
      if (body.tags) inc.tags = parseTags(body.tags);
      inc.updatedAt = new Date().toISOString();
      return { incident: enrichIncident(inc) };
    },

    addTimelineEntry: async (id, body) => {
      await delay();
      const inc = incidents.find((i) => i.id === id);
      if (!inc) {
        const err = new Error('Incident not found.');
        err.status = 404;
        err.code = 'NOT_FOUND';
        throw err;
      }
      const now = new Date().toISOString();
      inc.timeline = inc.timeline || [];
      inc.timeline.push({
        id: `tl-${inc.timeline.length}-${Math.random().toString(36).slice(2, 8)}`,
        status: body.status || inc.status,
        message: body.message,
        authorName: 'Demo Engineer',
        createdAt: now,
      });
      inc.status = body.status || inc.status;
      if (body.status === 'resolved') inc.resolvedAt = now;
      if (body.rootCause) inc.rootCause = body.rootCause;
      inc.updatedAt = now;
      return { incident: enrichIncident(inc) };
    },

    deleteIncident: async (id) => {
      await delay();
      incidents = incidents.filter((i) => i.id !== id);
      return {};
    },
  };
}
