import { Link } from 'react-router-dom';
import { Compass, Home, Search } from 'lucide-react';
import { usePageTitle } from '../hooks/usePageTitle.js';

export default function NotFoundPage() {
  usePageTitle('Page not found');

  return (
    <div className="page notfound-page">
      <div className="container notfound-inner">
        <span className="notfound-icon" aria-hidden="true">
          <Compass size={34} strokeWidth={1.6} />
        </span>
        <span className="notfound-code" aria-hidden="true">
          404
        </span>
        <h1>This page wandered off campus.</h1>
        <p>
          The page you're looking for doesn't exist or may have been moved. Let's
          get you back to the good stuff.
        </p>
        <div className="notfound-actions">
          <Link to="/" className="btn btn-primary btn-lg">
            <Home size={17} /> Back to home
          </Link>
          <Link to="/browse" className="btn btn-outline btn-lg">
            <Search size={17} /> Browse listings
          </Link>
        </div>
      </div>
    </div>
  );
}
