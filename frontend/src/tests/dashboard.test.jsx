import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App.jsx';

// Isolated, deterministic fixtures — no real backend or database is touched.
const serviceFixtures = [
  {
    id: 'svc-1',
    name: 'Auth & Token Gateway',
    category: 'api',
    ownerTeam: 'Platform Security',
    status: 'operational',
    endpointUrl: 'https://auth.example.com/health',
    description: 'JWT issuance service.',
    activeIncidents: 1,
  },
  {
    id: 'svc-2',
    name: 'Billing Ledger',
    category: 'database',
    ownerTeam: 'Payments',
    status: 'degraded',
    endpointUrl: '',
    description: 'Ledger of record.',
    activeIncidents: 0,
  },
];

const incidentFixtures = [
  {
    id: 'inc-1',
    title: 'Elevated 502 error rate on gateway',
    description: 'TLS handshakes timing out on edge nodes.',
    severity: 'critical',
    status: 'investigating',
    service: { id: 'svc-1', name: 'Auth & Token Gateway' },
    assignee: 'Nokesh',
    tags: ['tls', 'edge'],
    rootCause: '',
    createdAt: new Date().toISOString(),
    timeline: [
      {
        id: 'tl-1',
        status: 'investigating',
        message: 'Alert fired on 5xx threshold.',
        authorName: 'Nokesh',
        createdAt: new Date().toISOString(),
      },
    ],
  },
];

const engineerFixture = {
  id: 'usr-1',
  name: 'Nokesh Kothagundla',
  email: 'demo@opspulse.dev',
  role: 'engineer',
};

function jsonResponse(payload, { ok = true, status = 200 } = {}) {
  return {
    ok,
    status,
    headers: new Headers({ 'content-type': 'application/json' }),
    json: async () => payload,
  };
}

function buildIncidentResponse(incidents = incidentFixtures) {
  return jsonResponse({
    success: true,
    data: {
      incidents,
      pagination: { page: 1, limit: 10, total: incidents.length, totalPages: 1 },
      stats: {
        total: incidents.length,
        openCount: incidents.filter((i) => i.status !== 'resolved').length,
        criticalOpenCount: incidents.filter(
          (i) => i.severity === 'critical' && i.status !== 'resolved'
        ).length,
        resolvedCount: incidents.filter((i) => i.status === 'resolved').length,
        avgResolutionMinutes: null,
      },
    },
  });
}

function makeFetchMock(overrides = {}) {
  return vi.fn((url, options = {}) => {
    const method = (options.method || 'GET').toUpperCase();

    if (typeof overrides.impl === 'function') {
      const custom = overrides.impl(url, options);
      if (custom) return custom;
    }

    if (url.includes('/api/services') && method === 'GET') {
      return Promise.resolve(
        jsonResponse({
          success: true,
          data: {
            services: serviceFixtures,
            summary: { total: 2, operational: 1, degraded: 1, outage: 0, maintenance: 0 },
          },
        })
      );
    }

    if (url.includes('/api/incidents') && method === 'GET') {
      return Promise.resolve(buildIncidentResponse(overrides.incidents ?? incidentFixtures));
    }

    if (url.includes('/api/auth/register') && method === 'POST') {
      const body = JSON.parse(options.body);
      return Promise.resolve(
        jsonResponse(
          {
            success: true,
            data: {
              user: { ...engineerFixture, id: 'usr-new', name: body.name, email: body.email },
              token: 'fake-jwt-token',
            },
          },
          { status: 201 }
        )
      );
    }

    if (url.includes('/api/auth/login') && method === 'POST') {
      return Promise.resolve(
        jsonResponse({ success: true, data: { user: engineerFixture, token: 'fake-jwt-token' } })
      );
    }

    if (url.includes('/api/auth/me') && method === 'GET') {
      return Promise.resolve(jsonResponse({ success: true, data: { user: engineerFixture } }));
    }

    if (url.endsWith('/api/incidents') && method === 'POST') {
      const body = JSON.parse(options.body);
      return Promise.resolve(
        jsonResponse(
          {
            success: true,
            data: {
              incident: {
                id: 'inc-new',
                ...body,
                service: serviceFixtures[0],
                createdAt: new Date().toISOString(),
                timeline: [],
              },
            },
          },
          { status: 201 }
        )
      );
    }

    if (/\/api\/incidents\/[^/]+$/.test(url) && method === 'PATCH') {
      const body = JSON.parse(options.body);
      return Promise.resolve(
        jsonResponse({ success: true, data: { incident: { ...incidentFixtures[0], ...body } } })
      );
    }

    if (url.endsWith('/api/services') && method === 'POST') {
      const body = JSON.parse(options.body);
      return Promise.resolve(
        jsonResponse(
          { success: true, data: { service: { id: 'svc-new', ...body, activeIncidents: 0 } } },
          { status: 201 }
        )
      );
    }

    if (/\/api\/services\/[^/]+$/.test(url) && method === 'PATCH') {
      const body = JSON.parse(options.body);
      return Promise.resolve(
        jsonResponse({ success: true, data: { service: { ...serviceFixtures[0], ...body } } })
      );
    }

    return Promise.resolve(
      jsonResponse({ success: false, error: { message: 'Not found' } }, { ok: false, status: 404 })
    );
  });
}

function installFetch(overrides = {}) {
  const mock = makeFetchMock(overrides);
  globalThis.fetch = mock;
  return mock;
}

function deferred() {
  let resolve;
  const promise = new Promise((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

const callsContain = (mock, predicate) =>
  mock.mock.calls.some(([url, options = {}]) => predicate(url, options));

async function signInAsEngineer(user) {
  await user.click(screen.getByRole('button', { name: /^sign in$/i }));
  const dialog = await screen.findByRole('dialog');
  await user.click(within(dialog).getByRole('button', { name: 'Demo Sign-in' }));
  await screen.findByText('Nokesh Kothagundla');
}

describe('OpsPulse frontend behaviour', () => {
  beforeEach(() => {
    localStorage.clear();
    installFetch();
  });

  describe('Authentication', () => {
    it('authenticates a user through the sign-in form', async () => {
      const mock = globalThis.fetch;
      const user = userEvent.setup();
      render(<App />);
      await screen.findByText('Elevated 502 error rate on gateway');

      await user.click(screen.getByRole('button', { name: /^sign in$/i }));
      const dialog = await screen.findByRole('dialog');

      await user.type(within(dialog).getByLabelText('Work email'), 'demo@opspulse.dev');
      await user.type(within(dialog).getByLabelText('Password'), 'DemoPass123!');

      const submit = within(dialog)
        .getAllByRole('button', { name: 'Sign in' })
        .at(-1);
      await user.click(submit);

      expect(await screen.findByText('Nokesh Kothagundla')).toBeInTheDocument();
      expect(
        callsContain(mock, (url, options) => url.includes('/api/auth/login') && options.method === 'POST')
      ).toBe(true);
    });

    it('registers a new account through the registration tab', async () => {
      const mock = globalThis.fetch;
      const user = userEvent.setup();
      render(<App />);
      await screen.findByText('Elevated 502 error rate on gateway');

      await user.click(screen.getByRole('button', { name: /^sign in$/i }));
      const dialog = await screen.findByRole('dialog');

      await user.click(within(dialog).getByRole('button', { name: 'Register' }));
      expect(within(dialog).getByLabelText('Full name')).toBeInTheDocument();

      await user.type(within(dialog).getByLabelText('Full name'), 'New Engineer');
      await user.type(within(dialog).getByLabelText('Work email'), 'new.engineer@opspulse.dev');
      await user.type(within(dialog).getByLabelText('Password'), 'StrongPass123');
      await user.click(within(dialog).getByRole('button', { name: 'Create account' }));

      expect(await screen.findByText('New Engineer')).toBeInTheDocument();
      expect(
        callsContain(
          mock,
          (url, options) => url.includes('/api/auth/register') && options.method === 'POST'
        )
      ).toBe(true);
    });

    it('shows an error message when login fails', async () => {
      installFetch({
        impl: (url, options = {}) => {
          if (url.includes('/api/auth/login') && (options.method || 'GET') === 'POST') {
            return Promise.resolve(
              jsonResponse(
                { success: false, error: { message: 'Invalid email or password', code: 'INVALID_CREDENTIALS' } },
                { ok: false, status: 401 }
              )
            );
          }
          return null;
        },
      });

      const user = userEvent.setup();
      render(<App />);
      await screen.findByText('Elevated 502 error rate on gateway');

      await user.click(screen.getByRole('button', { name: /^sign in$/i }));
      const dialog = await screen.findByRole('dialog');
      await user.type(within(dialog).getByLabelText('Work email'), 'demo@opspulse.dev');
      await user.type(within(dialog).getByLabelText('Password'), 'wrong-password');
      await user.click(within(dialog).getAllByRole('button', { name: 'Sign in' }).at(-1));

      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent('Invalid email or password');
    });
  });

  describe('Incident dashboard', () => {
    it('renders the KPI summary and incident feed and switches tabs', async () => {
      const user = userEvent.setup();
      render(<App />);

      expect(
        await screen.findByRole('heading', { name: 'Incident Operations & Triage' })
      ).toBeInTheDocument();
      expect(await screen.findByText('Elevated 502 error rate on gateway')).toBeInTheDocument();
      expect(screen.getByText('Incidents Feed (1 matching)')).toBeInTheDocument();
      expect(screen.getByText('Nokesh')).toBeInTheDocument();
      expect(screen.getByText('50%')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Service Registry' }));
      expect(
        await screen.findByRole('heading', { name: 'Service Health Registry' })
      ).toBeInTheDocument();
    });

    it('creates a new incident from the report modal', async () => {
      const mock = globalThis.fetch;
      const user = userEvent.setup();
      render(<App />);
      await screen.findByText('Elevated 502 error rate on gateway');
      await signInAsEngineer(user);

      await user.click(screen.getByRole('button', { name: /report incident/i }));
      const dialog = await screen.findByRole('dialog');
      expect(
        within(dialog).getByRole('heading', { name: 'Report New Incident' })
      ).toBeInTheDocument();

      await user.type(within(dialog).getByLabelText('Incident title'), 'Database failover event');
      await user.type(
        within(dialog).getByLabelText('Impact & technical details'),
        'Primary replica lost quorum during a rolling deploy.'
      );
      await user.click(within(dialog).getByRole('button', { name: 'Create incident' }));

      await waitFor(() => {
        expect(
          callsContain(
            mock,
            (url, options) => url.endsWith('/api/incidents') && options.method === 'POST'
          )
        ).toBe(true);
      });
      // The message is rendered both in the visible banner and the aria-live region.
      expect((await screen.findAllByText('New incident logged.')).length).toBeGreaterThan(0);
    });

    it('edits an existing incident through the edit modal', async () => {
      const mock = globalThis.fetch;
      const user = userEvent.setup();
      render(<App />);
      await screen.findByText('Elevated 502 error rate on gateway');
      await signInAsEngineer(user);

      await user.click(
        screen.getByRole('button', { name: 'Edit Elevated 502 error rate on gateway' })
      );
      const dialog = await screen.findByRole('dialog');
      expect(within(dialog).getByRole('heading', { name: 'Edit Incident' })).toBeInTheDocument();

      const titleInput = within(dialog).getByLabelText('Incident title');
      await user.clear(titleInput);
      await user.type(titleInput, 'Gateway latency spike');
      await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));

      await waitFor(() => {
        expect(
          callsContain(
            mock,
            (url, options) =>
              url.endsWith('/api/incidents/inc-1') && options.method === 'PATCH'
          )
        ).toBe(true);
      });
      expect(
        (await screen.findAllByText('Incident updated successfully.')).length
      ).toBeGreaterThan(0);
    });
  });

  describe('Search and filtering', () => {
    it('re-queries when the search text and severity filters change', async () => {
      const mock = globalThis.fetch;
      const user = userEvent.setup();
      render(<App />);
      await screen.findByText('Elevated 502 error rate on gateway');

      await user.type(screen.getByLabelText('Search incidents'), 'gateway');
      await waitFor(() => {
        expect(callsContain(mock, (url) => url.includes('q=gateway'))).toBe(true);
      });

      await user.selectOptions(screen.getByLabelText('Severity'), 'critical');
      await waitFor(() => {
        expect(callsContain(mock, (url) => url.includes('severity=critical'))).toBe(true);
      });
    });

    it('resets filters back to their defaults', async () => {
      const mock = globalThis.fetch;
      const user = userEvent.setup();
      render(<App />);
      await screen.findByText('Elevated 502 error rate on gateway');

      await user.type(screen.getByLabelText('Search incidents'), 'gateway');
      await waitFor(() => {
        expect(callsContain(mock, (url) => url.includes('q=gateway'))).toBe(true);
      });

      const callsBeforeReset = mock.mock.calls.length;
      await user.click(screen.getByRole('button', { name: /reset/i }));

      await waitFor(() => {
        const resetCall = mock.mock.calls
          .slice(callsBeforeReset)
          .find(([url]) => url.includes('/api/incidents?'));
        expect(resetCall).toBeTruthy();
        expect(resetCall[0]).not.toContain('q=');
      });
    });
  });

  describe('Service registry', () => {
    it('renders the registry and lets an engineer register a service', async () => {
      const mock = globalThis.fetch;
      const user = userEvent.setup();
      render(<App />);
      await screen.findByText('Elevated 502 error rate on gateway');
      await signInAsEngineer(user);

      await user.click(screen.getByRole('button', { name: 'Service Registry' }));
      expect(
        await screen.findByRole('heading', { name: 'Monitored Cloud Services' })
      ).toBeInTheDocument();
      expect(screen.getByText('Auth & Token Gateway')).toBeInTheDocument();
      expect(screen.getByText('Billing Ledger')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /add service/i }));
      const dialog = await screen.findByRole('dialog');
      expect(
        within(dialog).getByRole('heading', { name: 'Register Cloud Service' })
      ).toBeInTheDocument();

      await user.type(within(dialog).getByLabelText('Service name'), 'Notification Bus');
      await user.type(within(dialog).getByLabelText('Owning team'), 'Messaging');
      await user.click(within(dialog).getByRole('button', { name: 'Create service' }));

      await waitFor(() => {
        expect(
          callsContain(
            mock,
            (url, options) => url.endsWith('/api/services') && options.method === 'POST'
          )
        ).toBe(true);
      });
      expect((await screen.findAllByText('Service registered.')).length).toBeGreaterThan(0);
    });

    it('updates a service status through the quick selector', async () => {
      const mock = globalThis.fetch;
      const user = userEvent.setup();
      render(<App />);
      await screen.findByText('Elevated 502 error rate on gateway');
      await signInAsEngineer(user);

      await user.click(screen.getByRole('button', { name: 'Service Registry' }));
      const statusSelect = await screen.findByLabelText('Change status for Auth & Token Gateway');
      await user.selectOptions(statusSelect, 'outage');

      await waitFor(() => {
        expect(
          callsContain(
            mock,
            (url, options) => url.endsWith('/api/services/svc-1') && options.method === 'PATCH'
          )
        ).toBe(true);
      });
    });
  });

  describe('Loading and error states', () => {
    it('shows a loading indicator until telemetry resolves', async () => {
      const gate = deferred();
      const base = makeFetchMock();
      globalThis.fetch = vi.fn((url, options = {}) => {
        const method = (options.method || 'GET').toUpperCase();
        if (url.includes('/api/incidents') && method === 'GET') return gate.promise;
        return base(url, options);
      });

      render(<App />);
      expect(screen.getByText('Loading incidents…')).toBeInTheDocument();

      gate.resolve(buildIncidentResponse());

      expect(await screen.findByText('Elevated 502 error rate on gateway')).toBeInTheDocument();
      expect(screen.queryByText('Loading incidents…')).not.toBeInTheDocument();
    });

    it('shows an error banner when the incidents request fails', async () => {
      installFetch({
        impl: (url, options = {}) => {
          if (url.includes('/api/incidents') && (options.method || 'GET') === 'GET') {
            return Promise.resolve(
              jsonResponse(
                { success: false, error: { message: 'Telemetry service unavailable' } },
                { ok: false, status: 503 }
              )
            );
          }
          return null;
        },
        // Note: only the incidents GET is intercepted above; services still resolves.
      });

      render(<App />);

      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent('Telemetry service unavailable');
    });
  });
});
