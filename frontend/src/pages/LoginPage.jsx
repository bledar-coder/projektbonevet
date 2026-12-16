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

export default function LoginPage() {
  usePageTitle('Log in');
  const { user, initializing, login } = useAuth();
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const next = safeRedirect(searchParams.get('next'));

  const [values, setValues] = useState({ email: '', password: '' });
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
    const email = values.email.trim();

    if (!email) nextErrors.email = 'Enter your email address';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = 'Enter a valid email address';
    }

    if (!values.password) nextErrors.password = 'Enter your password';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);

    try {
      const data = await api('/auth/login', {
        method: 'POST',
        body: { email, password: values.password },
        auth: false
      });

      login(data);
      toast.success(`Welcome back, ${data.user.name.split(' ')[0]}!`);
    } catch (err) {
      setFormError(err.message);
      setSubmitting(false);
    }
  };

  const registerLink =
    next !== '/' ? `/register?next=${encodeURIComponent(next)}` : '/register';

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to manage your listings, favorites and messages."
      panelTitle="Your campus deals, all in one place."
      panelText="Join students buying and selling textbooks, tech, furniture and more — safely and for free."
      footer={
        <>
          New to CampusMarket? <Link to={registerLink}>Create an account</Link>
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
          <label htmlFor="login-email">Email address</label>
          <input
            id="login-email"
            name="email"
            type="email"
            className={`input${errors.email ? ' has-error' : ''}`}
            value={values.email}
            onChange={handleChange}
            placeholder="you@university.edu"
            autoComplete="email"
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? 'login-email-error' : undefined}
            autoFocus
          />
          {errors.email && (
            <p className="field-error" id="login-email-error">
              {errors.email}
            </p>
          )}
        </div>

        <div className="form-field">
          <label htmlFor="login-password">Password</label>
          <div className="password-wrap">
            <input
              id="login-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              className={`input${errors.password ? ' has-error' : ''}`}
              value={values.password}
              onChange={handleChange}
              placeholder="Enter your password"
              autoComplete="current-password"
              aria-invalid={!!errors.password}
              aria-describedby={
                errors.password ? 'login-password-error' : undefined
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
          {errors.password && (
            <p className="field-error" id="login-password-error">
              {errors.password}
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
              <span className="spinner spinner-sm" aria-hidden="true" /> Logging
              in…
            </>
          ) : (
            'Log in'
          )}
        </button>
      </form>
    </AuthShell>
  );
}
