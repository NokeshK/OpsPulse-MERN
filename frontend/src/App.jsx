import { useCallback, useEffect, useState } from 'react';
import { Plus, RefreshCw } from 'lucide-react';
import { api } from './api/client.js';
import { getErrorMessage } from './utils/getErrorMessage.js';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { Header } from './components/Header.jsx';
import { KpiSummary } from './components/KpiSummary.jsx';
import { IncidentFilters } from './components/IncidentFilters.jsx';
import { IncidentTable } from './components/IncidentTable.jsx';
import { ServiceStatusPanel } from './components/ServiceStatusPanel.jsx';
import { IncidentFormModal } from './components/IncidentFormModal.jsx';
import { IncidentDetailModal } from './components/IncidentDetailModal.jsx';
import { ServiceFormModal } from './components/ServiceFormModal.jsx';
import { ConfirmDialog } from './components/ConfirmDialog.jsx';
import { AuthModal } from './components/AuthModal.jsx';

const INITIAL_FILTERS = {
  q: '',
  status: 'all',
  severity: 'all',
  serviceId: 'all',
  sort: 'newest',
  page: 1,
  limit: 10,
};

function Dashboard() {
  const { user, isEngineer } = useAuth();
  const [activeTab, setActiveTab] = useState('incidents');

  const [services, setServices] = useState([]);
  const [serviceSummary, setServiceSummary] = useState({});
  const [incidents, setIncidents] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [stats, setStats] = useState({});
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [loading, setLoading] = useState(true);

  const [banner, setBanner] = useState(null);
  const [liveMessage, setLiveMessage] = useState('');

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [incidentModalState, setIncidentModalState] = useState({ open: false, item: null });
  const [inspectIncident, setInspectIncident] = useState(null);
  const [serviceModalState, setServiceModalState] = useState({ open: false, item: null });
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const notify = useCallback((type, text) => {
    setBanner({ type, text });
    setLiveMessage(text);
  }, []);

  const fetchData = useCallback(async (currentFilters) => {
    setLoading(true);
    try {
      const [svcData, incData] = await Promise.all([
        api.listServices(),
        api.listIncidents(currentFilters),
      ]);
      setServices(svcData.services || []);
      setServiceSummary(svcData.summary || {});
      setIncidents(incData.incidents || []);
      setPagination(incData.pagination || { page: 1, total: 0, totalPages: 1 });
      setStats(incData.stats || {});
    } catch (err) {
      setBanner({
        type: 'error',
        text: getErrorMessage(err, 'Failed to load operational telemetry.'),
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData(filters);
  }, [fetchData, filters]);

  const handleSaveIncident = async (payload, incidentId) => {
    if (incidentId) {
      await api.updateIncident(incidentId, payload);
      notify('success', 'Incident updated successfully.');
    } else {
      await api.createIncident(payload);
      notify('success', 'New incident logged.');
    }
    await fetchData(filters);
  };

  const handlePostTimeline = async (incidentId, payload) => {
    const data = await api.addTimelineEntry(incidentId, payload);
    setInspectIncident(data.incident);
    notify('success', 'Incident timeline updated.');
    await fetchData(filters);
  };

  const handleSaveService = async (payload, serviceId) => {
    if (serviceId) {
      await api.updateService(serviceId, payload);
      notify('success', 'Service updated.');
    } else {
      await api.createService(payload);
      notify('success', 'Service registered.');
    }
    await fetchData(filters);
  };

  const handleQuickServiceStatus = async (serviceId, nextStatus) => {
    try {
      await api.updateService(serviceId, { status: nextStatus });
      notify('success', `Service status updated to ${nextStatus}.`);
      await fetchData(filters);
    } catch (err) {
      notify('error', getErrorMessage(err, 'Failed to update service status'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      if (confirmDelete.kind === 'incident') {
        await api.deleteIncident(confirmDelete.id);
        notify('success', 'Incident deleted.');
      } else {
        await api.deleteService(confirmDelete.id);
        notify('success', 'Service removed.');
      }
      setConfirmDelete(null);
      await fetchData(filters);
    } catch (err) {
      notify('error', getErrorMessage(err, 'Delete operation failed'));
      setConfirmDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div aria-live="polite" className="visually-hidden">
        {liveMessage}
      </div>

      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      <main className="main-container">
        <div className="page-header">
          <div>
            <h1 id="main-heading" tabIndex={-1}>
              {activeTab === 'incidents'
                ? 'Incident Operations & Triage'
                : 'Service Health Registry'}
            </h1>
            <p className="page-subtitle">
              Track active cloud incidents, coordinate resolution timelines, and monitor service availability.
            </p>
          </div>

          <div className="header-actions">
            <button
              type="button"
              className="btn"
              onClick={() => fetchData(filters)}
            >
              <RefreshCw size={15} aria-hidden="true" />
              Refresh
            </button>
            {isEngineer ? (
              <button
                type="button"
                className="btn btn-primary"
                disabled={services.length === 0}
                onClick={() => setIncidentModalState({ open: true, item: null })}
              >
                <Plus size={16} aria-hidden="true" />
                Report Incident
              </button>
            ) : (
              !user && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setAuthModalOpen(true)}
                >
                  Sign in to manage
                </button>
              )
            )}
          </div>
        </div>

        {banner && (
          <div
            className={`alert-banner ${banner.type}`}
            role={banner.type === 'error' ? 'alert' : 'status'}
          >
            <span>{banner.text}</span>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setBanner(null)}
            >
              Dismiss
            </button>
          </div>
        )}

        <KpiSummary stats={stats} serviceSummary={serviceSummary} />

        {activeTab === 'incidents' ? (
          <section className="panel" aria-labelledby="incidents-section-heading">
            <div className="panel-header">
              <h2 id="incidents-section-heading">Incident Feed</h2>
            </div>

            <IncidentFilters
              filters={filters}
              services={services}
              onChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
              onReset={() => setFilters(INITIAL_FILTERS)}
            />

            <IncidentTable
              incidents={incidents}
              pagination={pagination}
              loading={loading}
              canEdit={isEngineer}
              onInspect={(inc) => setInspectIncident(inc)}
              onEdit={(inc) => setIncidentModalState({ open: true, item: inc })}
              onDelete={(inc) =>
                setConfirmDelete({
                  kind: 'incident',
                  id: inc.id,
                  title: 'Delete incident?',
                  message: `Are you sure you want to permanently remove "${inc.title}"?`,
                })
              }
              onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
            />
          </section>
        ) : (
          <ServiceStatusPanel
            services={services}
            loading={loading}
            canEdit={isEngineer}
            onAddService={() => setServiceModalState({ open: true, item: null })}
            onEditService={(svc) => setServiceModalState({ open: true, item: svc })}
            onDeleteService={(svc) =>
              setConfirmDelete({
                kind: 'service',
                id: svc.id,
                title: 'Delete service?',
                message: `Remove "${svc.name}" from the service registry? Services with linked incidents cannot be deleted.`,
              })
            }
            onQuickStatusChange={handleQuickServiceStatus}
          />
        )}
      </main>

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(msg) => notify('success', msg)}
      />

      <IncidentFormModal
        open={incidentModalState.open}
        incident={incidentModalState.item}
        services={services}
        onClose={() => setIncidentModalState({ open: false, item: null })}
        onSave={handleSaveIncident}
      />

      <IncidentDetailModal
        open={Boolean(inspectIncident)}
        incident={inspectIncident}
        canEdit={isEngineer}
        onClose={() => setInspectIncident(null)}
        onPostUpdate={handlePostTimeline}
      />

      <ServiceFormModal
        open={serviceModalState.open}
        service={serviceModalState.item}
        onClose={() => setServiceModalState({ open: false, item: null })}
        onSave={handleSaveService}
      />

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title={confirmDelete?.title || 'Confirm deletion'}
        message={confirmDelete?.message || ''}
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Dashboard />
    </AuthProvider>
  );
}
