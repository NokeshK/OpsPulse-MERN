import { Activity, LogIn, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export function Header({ activeTab, onSelectTab, onOpenAuth }) {
  const { user, logout } = useAuth();

  return (
    <header className="site-header">
      <a href="#main-heading" className="skip-link visually-hidden">
        Skip to main content
      </a>
      <div className="header-inner">
        <a
          href="#incidents"
          className="brand"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('incidents');
          }}
        >
          <span className="brand-mark" aria-hidden="true">
            <Activity size={20} />
          </span>
          <span>
            <span className="brand-title">OpsPulse</span>
            <span className="brand-subtitle">Incident &amp; Service Health Tracker</span>
          </span>
        </a>

        <nav className="primary-nav" aria-label="Primary">
          <ul className="nav-links">
            <li>
              <button
                type="button"
                className="nav-btn"
                aria-current={activeTab === 'incidents' ? 'page' : undefined}
                onClick={() => onSelectTab('incidents')}
              >
                Incidents
              </button>
            </li>
            <li>
              <button
                type="button"
                className="nav-btn"
                aria-current={activeTab === 'services' ? 'page' : undefined}
                onClick={() => onSelectTab('services')}
              >
                Service Registry
              </button>
            </li>
          </ul>
        </nav>

        <div className="auth-controls">
          {user ? (
            <>
              <span className="user-pill">
                <ShieldCheck size={15} aria-hidden="true" />
                <span>{user.name}</span>
                <span className="role-chip">{user.role}</span>
              </span>
              <button
                type="button"
                className="btn btn-sm btn-ghost-dark"
                onClick={logout}
              >
                <LogOut size={15} aria-hidden="true" />
                Sign out
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={onOpenAuth}
            >
              <LogIn size={15} aria-hidden="true" />
              Sign in
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
