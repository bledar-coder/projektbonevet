import { Link, Navigate, useLocation } from 'react-router-dom';
import { Ban } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import LoadingScreen from './LoadingScreen.jsx';
import EmptyState from './EmptyState.jsx';

export function RequireAuth({ children }) {
  const { user, initializing } = useAuth();
  const location = useLocation();

  if (initializing) return <LoadingScreen />;

  if (!user) {
    return (
      <Navigate
        to={`/login?next=${encodeURIComponent(
          location.pathname + location.search
        )}`}
        replace
      />
    );
  }

  return children;
}

export function RequireAdmin({ children }) {
  const { user, initializing, isAdmin } = useAuth();
  const location = useLocation();

  if (initializing) return <LoadingScreen />;

  if (!user) {
    return (
      <Navigate
        to={`/login?next=${encodeURIComponent(
          location.pathname + location.search
        )}`}
        replace
      />
    );
  }

  if (!isAdmin) {
    return (
      <div className="page state-page">
        <div className="container">
          <EmptyState
            icon={Ban}
            tone="danger"
            title="Admins only"
            description="You don't have permission to view the admin dashboard."
            action={
              <Link to="/" className="btn btn-primary">
                Back to home
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  return children;
}
