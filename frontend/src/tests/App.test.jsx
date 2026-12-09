import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App.jsx';

const mockServices = [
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
];

const mockIncidents = [
  {
    id: 'inc-1',
    title: 'Elevated 502 error rate on gateway',
    description: 'TLS handshakes timing out on edge nodes.',
    severity: 'critical',
    status: 'investigating',
    service: { id: 'svc-1', name: 'Auth & Token Gateway' },
    assignee: 'Nokesh',
    tags: ['tls', 'edge'],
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

function mockFetchImplementation(url, options = {}) {
  const method = options.method || 'GET';

  if (url.includes('/api/services') && method === 'GET') {
    return Promise.resolve({
      ok: true,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({
        success: true,
        data: {
          services: mockServices,
          summary: { total: 1, operational: 1, degraded: 0, outage: 0, maintenance: 0 },
        },
      }),
    });
  }

  if (url.includes('/api/incidents') && method === 'GET') {
    return Promise.resolve({
      ok: true,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({
        success: true,
        data: {
          incidents: mockIncidents,
          pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
          stats: {
            total: 1,
            openCount: 1,
            criticalOpenCount: 1,
            resolvedCount: 0,
            avgResolutionMinutes: null,
          },
        },
      }),
    });
  }

  if (url.includes('/api/auth/login') && method === 'POST') {
    return Promise.resolve({
      ok: true,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({
        success: true,
        data: {
          user: { id: 'usr-1', name: 'Nokesh Kothagundla', email: 'demo@opspulse.dev', role: 'engineer' },
          token: 'fake-jwt-token',
        },
      }),
    });
  }

  if (url.includes('/api/incidents') && method === 'POST') {
    const body = JSON.parse(options.body);
    return Promise.resolve({
      ok: true,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({
        success: true,
        data: {
          incident: {
            id: 'inc-2',
            ...body,
            service: mockServices[0],
            createdAt: new Date().toISOString(),
            timeline: [],
          },
        },
      }),
    });
  }

  return Promise.resolve({
    ok: false,
    status: 404,
    headers: new Headers({ 'content-type': 'application/json' }),
    json: async () => ({ success: false, error: { message: 'Not found' } }),
  });
}

describe('OpsPulse Dashboard UI', () => {
  beforeEach(() => {
    localStorage.clear();
    globalThis.fetch = vi.fn(mockFetchImplementation);
  });

  it('renders KPI summary, incident feed, and switches to Service Registry tab', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText('Elevated 502 error rate on gateway')).toBeInTheDocument();
    expect(screen.getByText('100%')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Service Registry' }));
    expect(await screen.findByText('Monitored Cloud Services')).toBeInTheDocument();
    expect(screen.getByText('Auth & Token Gateway')).toBeInTheDocument();
  });

  it('allows signing in with Demo Sign-in and opening the Report Incident modal', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText('Elevated 502 error rate on gateway');

    await user.click(screen.getByRole('button', { name: /sign in$/i }));
    await user.click(screen.getByRole('button', { name: 'Demo Sign-in' }));

    await waitFor(() => {
      expect(screen.getByText('Nokesh Kothagundla')).toBeInTheDocument();
    });

    const reportBtn = screen.getByRole('button', { name: /report incident/i });
    await user.click(reportBtn);

    expect(screen.getByRole('heading', { name: 'Report New Incident' })).toBeInTheDocument();
  });
});
