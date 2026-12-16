import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Heart, RefreshCw, Search } from 'lucide-react';
import { fetchAllListings } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { useFavorite } from '../hooks/useFavorite.js';
import ListingCard from '../components/ListingCard.jsx';
import { CardGridSkeleton } from '../components/Skeletons.jsx';
import EmptyState from '../components/EmptyState.jsx';

export default function FavoritesPage() {
  usePageTitle('Favorites');
  const { user } = useAuth();
  const toggleFavorite = useFavorite();

  const [state, setState] = useState({ loading: true, error: null, items: [] });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState((prev) => ({ ...prev, loading: true, error: null }));

    fetchAllListings({ favorites: 1, sort: 'newest' }, controller.signal)
      .then((items) => setState({ loading: false, error: null, items }))
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setState({ loading: false, error: err.message, items: [] });
      });

    return () => controller.abort();
  }, [tick, user?.id]);

  const handleFavorite = async (listing) => {
    const favorited = await toggleFavorite(listing);
    if (favorited === null) return;

    if (!favorited) {
      setState((prev) => ({
        ...prev,
        items: prev.items.filter((item) => item.id !== listing.id)
      }));
    }
  };

  return (
    <div className="page favorites-page">
      <div className="container">
        <div className="page-head">
          <span className="eyebrow eyebrow-plain">
            <Heart size={14} aria-hidden="true" /> Saved for later
          </span>
          <h1>Your favorites</h1>
          <p>
            {state.loading
              ? 'Loading the items you saved…'
              : state.items.length === 0
                ? 'Tap the heart on any listing to keep it here for later.'
                : `You have ${state.items.length} saved ${state.items.length === 1 ? 'item' : 'items'}.`}
          </p>
        </div>

        {state.loading ? (
          <CardGridSkeleton count={4} label="Loading favorites…" />
        ) : state.error ? (
          <EmptyState
            icon={AlertCircle}
            tone="danger"
            title="Couldn't load your favorites"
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
            icon={Heart}
            tone="rose"
            title="No favorites yet"
            description="Browse the marketplace and save the listings you love — they'll be waiting for you here."
            action={
              <Link to="/browse" className="btn btn-primary">
                <Search size={16} /> Browse listings
              </Link>
            }
          />
        ) : (
          <div className="listing-grid">
            {state.items.map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                onFavorite={handleFavorite}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
