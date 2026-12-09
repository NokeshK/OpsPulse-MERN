import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Service } from '../models/Service.js';
import { Incident } from '../models/Incident.js';

/**
 * Populate initial services, incidents, and a demo engineer account when the
 * database has no services yet so reviewers can test workflows immediately.
 */
export async function seedDatabaseIfEmpty() {
  const existingServices = await Service.countDocuments();
  if (existingServices > 0) {
    return;
  }

  let demoUser = await User.findOne({ email: 'demo@opspulse.dev' });
  if (!demoUser) {
    const passwordHash = await bcrypt.hash('DemoPass123!', 10);
    demoUser = await User.create({
      name: 'Nokesh Kothagundla',
      email: 'demo@opspulse.dev',
      passwordHash,
      role: 'engineer',
    });
  }

  const services = await Service.insertMany([
    {
      name: 'Auth & Token Gateway',
      slug: 'auth-token-gateway',
      category: 'api',
      ownerTeam: 'Platform Security',
      status: 'operational',
      endpointUrl: 'https://auth.internal.opspulse.dev/health',
      description: 'OAuth2, JWT issuance, and session validation edge service.',
    },
    {
      name: 'Kubernetes Ingress Mesh',
      slug: 'kubernetes-ingress-mesh',
      category: 'infrastructure',
      ownerTeam: 'Cloud SRE',
      status: 'degraded',
      endpointUrl: 'https://ingress.internal.opspulse.dev/readyz',
      description: 'Multi-zone Envoy ingress controllers and TLS termination.',
    },
    {
      name: 'Billing Ledger Worker',
      slug: 'billing-ledger-worker',
      category: 'worker',
      ownerTeam: 'FinOps Core',
      status: 'operational',
      endpointUrl: 'https://worker.internal.opspulse.dev/metrics',
      description: 'Asynchronous usage metering and invoice reconciliation queue.',
    },
    {
      name: 'Primary MongoDB Cluster',
      slug: 'primary-mongodb-cluster',
      category: 'database',
      ownerTeam: 'Data Infrastructure',
      status: 'operational',
      endpointUrl: 'https://db-monitor.internal.opspulse.dev',
      description: 'Three-node replica set backing core transactional workloads.',
    },
    {
      name: 'Cloud Console Web',
      slug: 'cloud-console-web',
      category: 'frontend',
      ownerTeam: 'Developer Experience',
      status: 'maintenance',
      endpointUrl: 'https://console.opspulse.dev',
      description: 'Customer-facing dashboard for cluster and deployment telemetry.',
    },
  ]);

  const now = Date.now();
  const hoursAgo = (h) => new Date(now - h * 60 * 60 * 1000);

  await Incident.insertMany([
    {
      title: 'Elevated 502 error rate on US-East Envoy ingress nodes',
      description:
        'Approximately 3.8% of TLS handshakes are timing out during upstream pod autoscaling events in availability zone us-east-1b.',
      severity: 'critical',
      status: 'investigating',
      service: services[1]._id,
      reporter: demoUser._id,
      assignee: 'Nokesh Kothagundla',
      tags: ['ingress', 'tls', 'us-east'],
      createdAt: hoursAgo(2),
      updatedAt: hoursAgo(1),
      timeline: [
        {
          status: 'investigating',
          message: 'Alert triggered by synthetic probe failure threshold (>2% 5xx).',
          authorName: 'Nokesh Kothagundla',
          createdAt: hoursAgo(2),
        },
        {
          status: 'investigating',
          message: 'Correlated spikes with HPA scale-out; inspecting Envoy connection draining timeouts.',
          authorName: 'Nokesh Kothagundla',
          createdAt: hoursAgo(1),
        },
      ],
    },
    {
      title: 'Intermittent JWKS cache miss increasing p99 auth latency',
      description:
        'Redis key eviction policy caused cold JWKS fetches on two auth replicas, raising p99 verify latency from 18ms to 210ms.',
      severity: 'high',
      status: 'monitoring',
      service: services[0]._id,
      reporter: demoUser._id,
      assignee: 'Aarav Patel',
      tags: ['auth', 'latency', 'cache'],
      createdAt: hoursAgo(9),
      updatedAt: hoursAgo(3),
      timeline: [
        {
          status: 'investigating',
          message: 'P99 latency alert fired on Auth & Token Gateway.',
          authorName: 'Aarav Patel',
          createdAt: hoursAgo(9),
        },
        {
          status: 'identified',
          message: 'Identified aggressive Redis volatile-lru eviction on JWKS keys.',
          authorName: 'Aarav Patel',
          createdAt: hoursAgo(6),
        },
        {
          status: 'monitoring',
          message: 'Pinned JWKS TTL policy and increased cache memory quota; monitoring p99.',
          authorName: 'Aarav Patel',
          createdAt: hoursAgo(3),
        },
      ],
    },
    {
      title: 'Scheduled CDN cache purge & CSP header rollout',
      description:
        'Planned maintenance window to deploy updated Content-Security-Policy headers and invalidate static bundle manifests.',
      severity: 'low',
      status: 'identified',
      service: services[4]._id,
      reporter: demoUser._id,
      assignee: 'Meera Nair',
      tags: ['maintenance', 'cdn'],
      createdAt: hoursAgo(5),
      updatedAt: hoursAgo(4),
      timeline: [
        {
          status: 'identified',
          message: 'Maintenance window started; canary edge PoPs updated.',
          authorName: 'Meera Nair',
          createdAt: hoursAgo(5),
        },
      ],
    },
    {
      title: 'Delayed invoice webhook retries after dead-letter queue spike',
      description:
        'Downstream tax calculation API returned 429s for 14 minutes, backing up 1,200 billing webhook jobs.',
      severity: 'medium',
      status: 'resolved',
      service: services[2]._id,
      reporter: demoUser._id,
      assignee: 'Nokesh Kothagundla',
      tags: ['queue', 'webhooks', 'billing'],
      rootCause:
        'Burst retry loop lacked exponential jitter, amplifying upstream rate limits.',
      createdAt: hoursAgo(28),
      resolvedAt: hoursAgo(26.5),
      updatedAt: hoursAgo(26.5),
      timeline: [
        {
          status: 'investigating',
          message: 'Queue depth exceeded 1,000 pending jobs.',
          authorName: 'Nokesh Kothagundla',
          createdAt: hoursAgo(28),
        },
        {
          status: 'resolved',
          message: 'Deployed jittered exponential backoff and drained dead-letter queue cleanly.',
          authorName: 'Nokesh Kothagundla',
          createdAt: hoursAgo(26.5),
        },
      ],
    },
    {
      title: 'Replica lag spike during nightly index compaction',
      description:
        'Secondary replica lag peaked at 9.4 seconds during background index build on analytics collection.',
      severity: 'medium',
      status: 'resolved',
      service: services[3]._id,
      reporter: demoUser._id,
      assignee: 'Priya Menon',
      tags: ['mongodb', 'replication'],
      rootCause:
        'Unthrottled batch backfill contended for disk IOPS with oplog replication.',
      createdAt: hoursAgo(50),
      resolvedAt: hoursAgo(49),
      updatedAt: hoursAgo(49),
      timeline: [
        {
          status: 'investigating',
          message: 'Replication lag alert crossed 5s threshold.',
          authorName: 'Priya Menon',
          createdAt: hoursAgo(50),
        },
        {
          status: 'resolved',
          message: 'Throttled backfill batch size to 250 docs/sec; lag returned under 100ms.',
          authorName: 'Priya Menon',
          createdAt: hoursAgo(49),
        },
      ],
    },
  ]);
}
