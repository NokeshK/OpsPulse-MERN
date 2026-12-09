import { AlertTriangle, CheckCircle2, Clock, Flame } from 'lucide-react';

export function KpiSummary({ stats, serviceSummary }) {
  const operationalCount = serviceSummary?.operational ?? 0;
  const totalServices = serviceSummary?.total ?? 0;
  const healthPct =
    totalServices > 0 ? Math.round((operationalCount / totalServices) * 100) : 100;

  return (
    <section aria-label="Reliability metrics" className="kpi-grid">
      <article className="kpi-card">
        <div className="kpi-label">
          <span>Active Incidents</span>
          <AlertTriangle size={16} color="#ea580c" aria-hidden="true" />
        </div>
        <div className="kpi-value">{stats.openCount ?? 0}</div>
        <div className="kpi-meta">{stats.total ?? 0} total recorded</div>
      </article>

      <article className="kpi-card">
        <div className="kpi-label">
          <span>Critical Open</span>
          <Flame size={16} color="#dc2626" aria-hidden="true" />
        </div>
        <div className="kpi-value">{stats.criticalOpenCount ?? 0}</div>
        <div className="kpi-meta">Requires immediate triage</div>
      </article>

      <article className="kpi-card">
        <div className="kpi-label">
          <span>Service Health</span>
          <CheckCircle2 size={16} color="#15803d" aria-hidden="true" />
        </div>
        <div className="kpi-value">{healthPct}%</div>
        <div className="kpi-meta">
          {operationalCount} of {totalServices} services operational
        </div>
      </article>

      <article className="kpi-card">
        <div className="kpi-label">
          <span>Avg Resolution (MTTR)</span>
          <Clock size={16} color="#2563eb" aria-hidden="true" />
        </div>
        <div className="kpi-value">
          {stats.avgResolutionMinutes ? `${stats.avgResolutionMinutes}m` : '—'}
        </div>
        <div className="kpi-meta">{stats.resolvedCount ?? 0} resolved incidents</div>
      </article>
    </section>
  );
}
