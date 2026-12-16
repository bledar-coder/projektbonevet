import { useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { api } from '../lib/api.js';
import { safeRedirect } from '../lib/format.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';
import AuthShell from '../components/AuthShell.jsx';
import LoadingScreen from '../components/LoadingScreen.jsx';

export default function RegisterPage() {
  usePageTitle('Create an account');
  const { user, initializing, login } = useAuth();
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const next = safeRedirect(searchParams.get('next'));

  const [values, setValues] = useState({
    name: '',
    email: '',
    password: '',
    confirm: ''
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  if (initializing && !user) return <LoadingScreen />;
  if (user) return <Navigate to={next} replace />;

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[name];
        return copy;
      });
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const nextErrors = {};
    const name = values.name.trim();
    const email = values.email.trim();

    if (name.length < 2 || name.length > 60) {
      nextErrors.name = 'Name must be 2 to 60 characters';
    }

    if (!email) nextErrors.email = 'Enter your email address';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = 'Enter a valid email address';
    }

    if (values.password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters';
    } else if (values.password.length > 72) {
      nextErrors.password = 'Password must be at most 72 characters';
    }

    if (values.confirm !== values.password) {
      nextErrors.confirm = 'Passwords do not match';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);

    try {
      const data = await api('/auth/register', {
        method: 'POST',
        body: { name, email, password: values.password },
        auth: false
      });

      login(data);
      toast.success(`Welcome to CampusMarket, ${data.user.name.split(' ')[0]}!`);
    } catch (err) {
      setFormError(err.message);
      setSubmitting(false);
    }
  };

  const loginLink = next !== '/' ? `/login?next=${encodeURIComponent(next)}` : '/login';

  return (
    <AuthShell
      title="Create your account"
      subtitle="It's free — start buying and selling on campus in seconds."
      panelTitle="Turn your extra stuff into extra cash."
      panelText="List an item in under a minute and reach students on campus who are looking for exactly what you have."
      footer={
        <>
          Already have an account? <Link to={loginLink}>Log in</Link>
        </>
      }
    >
      {formError && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span>{formError}</span>
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="form-field">
          <label htmlFor="register-name">Full name</label>
          <input
            id="register-name"
            name="name"
            type="text"
            className={`input${errors.name ? ' has-error' : ''}`}
            value={values.name}
            onChange={handleChange}
            placeholder="e.g. Alex Morgan"
            autoComplete="name"
            maxLength={60}
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? 'register-name-error' : undefined}
            autoFocus
          />
          {errors.name && (
            <p className="field-error" id="register-name-error">
              {errors.name}
            </p>
          )}
        </div>

        <div className="form-field">
          <label htmlFor="register-email">Email address</label>
          <input
            id="register-email"
            name="email"
            type="email"
            className={`input${errors.email ? ' has-error' : ''}`}
            value={values.email}
            onChange={handleChange}
            placeholder="you@university.edu"
            autoComplete="email"
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? 'register-email-error' : undefined}
          />
          {errors.email && (
            <p className="field-error" id="register-email-error">
              {errors.email}
            </p>
          )}
        </div>

        <div className="form-field">
          <label htmlFor="register-password">Password</label>
          <div className="password-wrap">
            <input
              id="register-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              className={`input${errors.password ? ' has-error' : ''}`}
              value={values.password}
              onChange={handleChange}
              placeholder="At least 8 characters"
              autoComplete="new-password"
              aria-invalid={!!errors.password}
              aria-describedby={
                errors.password ? 'register-password-error' : 'register-password-hint'
              }
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {errors.password ? (
            <p className="field-error" id="register-password-error">
              {errors.password}
            </p>
          ) : (
            <p className="field-hint" id="register-password-hint">
              Use 8 or more characters.
            </p>
          )}
        </div>

        <div className="form-field">
          <label htmlFor="register-confirm">Confirm password</label>
          <input
            id="register-confirm"
            name="confirm"
            type={showPassword ? 'text' : 'password'}
            className={`input${errors.confirm ? ' has-error' : ''}`}
            value={values.confirm}
            onChange={handleChange}
            placeholder="Type your password again"
            autoComplete="new-password"
            aria-invalid={!!errors.confirm}
            aria-describedby={
              errors.confirm ? 'register-confirm-error' : undefined
            }
          />
          {errors.confirm && (
            <p className="field-error" id="register-confirm-error">
              {errors.confirm}
            </p>
          )}
        </div>

        <button
          type="submit"
          className="btn btn-primary btn-lg btn-block"
          disabled={submitting}
        >
          {submitting ? (
            <>
              <span className="spinner spinner-sm" aria-hidden="true" /> Creating
              account…
            </>
          ) : (
            'Create account'
          )}
        </button>
      </form>
    </AuthShell>
  );
}
