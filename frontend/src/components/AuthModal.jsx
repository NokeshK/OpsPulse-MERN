import { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { ModalDialog } from './ModalDialog.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function AuthModal({ open, onClose, onSuccess }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const nameId = useId();
  const emailId = useId();
  const passwordId = useId();
  const passwordHintId = useId();

  const resetForm = () => {
    setError('');
    setPassword('');
    setShowPassword(false);
  };

  const handleDemoFill = async () => {
    setError('');
    setSubmitting(true);
    try {
      const user = await login({
        email: 'demo@opspulse.dev',
        password: 'DemoPass123!',
      });
      resetForm();
      onSuccess(`Signed in as ${user.name}`);
      onClose();
    } catch (err) {
      setError(err.message || 'Demo sign-in failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user =
        mode === 'login'
          ? await login({ email, password })
          : await register({ name, email, password, role: 'engineer' });

      resetForm();
      onSuccess(
        mode === 'login'
          ? `Signed in as ${user.name}`
          : `Account created for ${user.name}`
      );
      onClose();
    } catch (err) {
      const detailText = err.details?.map((d) => d.message).join('. ');
      setError(detailText || err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={mode === 'login' ? 'Sign in to OpsPulse' : 'Create Engineer Account'}
      size="sm"
    >
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
        <button
          type="button"
          className={`btn btn-sm ${mode === 'login' ? 'btn-primary' : ''}`}
          onClick={() => {
            setMode('login');
            setError('');
          }}
        >
          Sign in
        </button>
        <button
          type="button"
          className={`btn btn-sm ${mode === 'register' ? 'btn-primary' : ''}`}
          onClick={() => {
            setMode('register');
            setError('');
          }}
        >
          Register
        </button>
      </div>

      {error && (
        <div className="alert-banner error" role="alert">
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {mode === 'register' && (
          <div className="field">
            <label htmlFor={nameId}>Full name</label>
            <input
              id={nameId}
              name="name"
              type="text"
              required
              minLength={2}
              maxLength={80}
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
        )}

        <div className="field">
          <label htmlFor={emailId}>Work email</label>
          <span className="hint">Example: demo@opspulse.dev</span>
          <input
            id={emailId}
            name="email"
            type="email"
            required
            autoComplete={mode === 'login' ? 'username' : 'email'}
            autoCapitalize="none"
            spellCheck={false}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="field">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label htmlFor={passwordId}>Password</label>
            <button
              type="button"
              className="btn btn-sm"
              aria-pressed={showPassword}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword((prev) => !prev)}
            >
              {showPassword ? <EyeOff size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />}
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
          {mode === 'register' && (
            <span id={passwordHintId} className="hint">
              At least 8 characters with uppercase, lowercase, and a number.
            </span>
          )}
          <input
            id={passwordId}
            name="password"
            type={showPassword ? 'text' : 'password'}
            required
            minLength={mode === 'register' ? 8 : 1}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            aria-describedby={mode === 'register' ? passwordHintId : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <div className="dialog-footer" style={{ justifyContent: 'space-between' }}>
          <button
            type="button"
            className="btn btn-sm"
            disabled={submitting}
            onClick={handleDemoFill}
          >
            Demo Sign-in
          </button>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting
                ? 'Submitting…'
                : mode === 'login'
                ? 'Sign in'
                : 'Create account'}
            </button>
          </div>
        </div>
      </form>
    </ModalDialog>
  );
}
