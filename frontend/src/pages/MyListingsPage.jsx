import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Pencil,
  Plus,
  RefreshCw,
  Store,
  Tag,
  Trash2
} from 'lucide-react';
import { api, fetchAllListings } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { useFavorite } from '../hooks/useFavorite.js';
import ListingCard from '../components/ListingCard.jsx';
import { CardGridSkeleton } from '../components/Skeletons.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'available', label: 'Available' },
  { value: 'sold', label: 'Sold' }
];

export default function MyListingsPage() {
  usePageTitle('My listings');
  const { user } = useAuth();
  const toast = useToast();
  const toggleFavorite = useFavorite();

  const [state, setState] = useState({ loading: true, error: null, items: [] });
  const [tick, setTick] = useState(0);
  const [filter, setFilter] = useState('all');
  const [pendingId, setPendingId] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setState((prev) => ({ ...prev, loading: true, error: null }));

    fetchAllListings({ mine: 1, sort: 'newest' }, controller.signal)
      .then((items) => setState({ loading: false, error: null, items }))
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setState({ loading: false, error: err.message, items: [] });
      });

    return () => controller.abort();
  }, [tick, user?.id]);

  const availableCount = state.items.filter((item) => !item.sold).length;
  const soldCount = state.items.length - availableCount;

  const counts = {
    all: state.items.length,
    available: availableCount,
    sold: soldCount
  };

  const visibleItems =
    filter === 'all'
      ? state.items
      : state.items.filter((item) =>
          filter === 'sold' ? item.sold : !item.sold
        );

  const handleFavorite = async (listing) => {
    const favorited = await toggleFavorite(listing);
    if (favorited === null) return;

    setState((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === listing.id ? { ...item, favorited } : item
      )
    }));
  };

  const handleToggleSold = async (listing) => {
    setPendingId(listing.id);

    try {
      const updated = await api(`/listings/${listing.id}/sold`, {
        method: 'PATCH',
        body: { sold: !listing.sold }
      });

      setState((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.id === listing.id ? { ...item, ...updated } : item
        )
      }));

      toast.success(
        updated.sold
          ? `“${listing.title}” marked as sold`
          : `“${listing.title}” is available again`
      );
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPendingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;

    setDeleteBusy(true);
    try {
      await api(`/listings/${deleting.id}`, { method: 'DELETE' });
      setState((prev) => ({
        ...prev,
        items: prev.items.filter((item) => item.id !== deleting.id)
      }));
      toast.success('Listing deleted');
      setDeleting(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <div className="page my-listings-page">
      <div className="container">
        <div className="page-head page-head-row">
          <div>
            <span className="eyebrow eyebrow-plain">
              <Store size={14} aria-hidden="true" /> Seller dashboard
            </span>
            <h1>My listings</h1>
            <p>Manage what you're selling, mark items as sold or update the details.</p>
          </div>
          <Link to="/sell" className="btn btn-primary page-head-cta">
            <Plus size={17} /> New listing
          </Link>
        </div>

        {!state.loading && !state.error && state.items.length > 0 && (
          <div className="filter-tabs" role="tablist" aria-label="Filter listings">
            {FILTERS.map((option) => (
              <button
                key={option.value}
                type="button"
                role="tab"
                aria-selected={filter === option.value}
                className={`filter-tab${filter === option.value ? ' is-active' : ''}`}
                onClick={() => setFilter(option.value)}
              >
                {option.label}
                <span className="filter-tab-count">{counts[option.value]}</span>
              </button>
            ))}
          </div>
        )}

        {state.loading ? (
          <CardGridSkeleton count={4} label="Loading your listings…" />
        ) : state.error ? (
          <EmptyState
            icon={AlertCircle}
            tone="danger"
            title="Couldn't load your listings"
            description={state.error}
            action={
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setTick((value) => value + 1)}
              >
                <RefreshCw size={16} /> Try again
              </button>
            }
          />
        ) : state.items.length === 0 ? (
          <EmptyState
            icon={Store}
            title="You haven't listed anything yet"
            description="Turn the things you no longer need into cash — listing an item takes less than a minute."
            action={
              <Link to="/sell" className="btn btn-primary">
                <Plus size={16} /> Create your first listing
              </Link>
            }
          />
        ) : visibleItems.length === 0 ? (
          <EmptyState
            icon={Tag}
            title={filter === 'sold' ? 'No sold listings yet' : 'No available listings'}
            description={
              filter === 'sold'
                ? 'When you mark an item as sold, it will show up here.'
                : 'Everything you listed has been sold. Time to list something new!'
            }
            action={
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setFilter('all')}
              >
                Show all listings
              </button>
            }
          />
        ) : (
          <div className="listing-grid">
            {visibleItems.map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                onFavorite={handleFavorite}
                actions={
                  <>
                    <Link
                      to={`/listings/${listing.id}/edit`}
                      className="btn btn-sm btn-outline btn-grow"
                    >
                      <Pencil size={15} /> Edit
                    </Link>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline btn-grow"
                      onClick={() => handleToggleSold(listing)}
                      disabled={pendingId === listing.id}
                    >
                      <Tag size={15} /> {listing.sold ? 'Relist' : 'Mark sold'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-danger-icon"
                      onClick={() => setDeleting(listing)}
                      aria-label={`Delete ${listing.title}`}
                      title="Delete listing"
                    >
                      <Trash2 size={16} />
                    </button>
                  </>
                }
              />
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!deleting}
        danger
        title="Delete this listing?"
        message={
          deleting
            ? `“${deleting.title}” and its photo will be permanently removed, along with any conversations about it. This cannot be undone.`
            : ''
        }
        confirmLabel="Delete listing"
        busy={deleteBusy}
        onConfirm={handleDelete}
        onCancel={() => {
          if (!deleteBusy) setDeleting(null);
        }}
      />
    </div>
  );
}
