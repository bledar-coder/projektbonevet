import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  Ban,
  PackageOpen,
  Pencil,
  RefreshCw
} from 'lucide-react';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';
import ListingForm from '../components/ListingForm.jsx';
import EmptyState from '../components/EmptyState.jsx';
import LoadingScreen from '../components/LoadingScreen.jsx';

export default function EditListingPage() {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const [state, setState] = useState({
    loading: true,
    error: null,
    status: 0,
    listing: null
  });
  const [tick, setTick] = useState(0);

  usePageTitle(state.listing ? `Edit: ${state.listing.title}` : 'Edit listing');

  useEffect(() => {
    const controller = new AbortController();
    setState({ loading: true, error: null, status: 0, listing: null });

    api(`/listings/${id}`, { signal: controller.signal })
      .then((listing) =>
        setState({ loading: false, error: null, status: 200, listing })
      )
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setState({
          loading: false,
          error: err.message,
          status: err.status || 0,
          listing: null
        });
      });

    return () => controller.abort();
  }, [id, tick]);

  if (state.loading) return <LoadingScreen label="Loading listing…" />;

  if (state.error || !state.listing) {
    const notFound = state.status === 404;

    return (
      <div className="page state-page">
        <div className="container">
          <EmptyState
            icon={notFound ? PackageOpen : AlertCircle}
            tone={notFound ? 'neutral' : 'danger'}
            title={notFound ? 'Listing not found' : "Couldn't load this listing"}
            description={
              notFound
                ? 'It may have already been deleted.'
                : state.error
            }
            action={
              notFound ? (
                <Link to="/my-listings" className="btn btn-primary">
                  Back to my listings
                </Link>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setTick((value) => value + 1)}
                >
                  <RefreshCw size={16} /> Try again
                </button>
              )
            }
          />
        </div>
      </div>
    );
  }

  const listing = state.listing;
  const canEdit = !!user && (listing.user_id === user.id || isAdmin);

  if (!canEdit) {
    return (
      <div className="page state-page">
        <div className="container">
          <EmptyState
            icon={Ban}
            tone="danger"
            title="You can't edit this listing"
            description="Only the seller who posted this listing can edit it."
            action={
              <Link to={`/listings/${listing.id}`} className="btn btn-primary">
                Back to listing
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="page sell-page">
      <div className="container">
        <div className="page-head">
          <span className="eyebrow eyebrow-plain">
            <Pencil size={14} aria-hidden="true" /> Edit listing
          </span>
          <h1>Update your listing</h1>
          <p>Changes go live as soon as you save them.</p>
        </div>

        <ListingForm key={listing.id} mode="edit" listing={listing} />
      </div>
    </div>
  );
}
