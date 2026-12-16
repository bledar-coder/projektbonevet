import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  ChevronRight,
  Clock,
  Heart,
  MessageCircle,
  PackageOpen,
  Pencil,
  RefreshCw,
  ShieldCheck,
  Tag,
  Trash2
} from 'lucide-react';
import { api } from '../lib/api.js';
import { categoryMeta } from '../lib/constants.js';
import { formatPrice, timeAgo } from '../lib/format.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { useFavorite } from '../hooks/useFavorite.js';
import ListingImage from '../components/ListingImage.jsx';
import ListingCard from '../components/ListingCard.jsx';
import Avatar from '../components/Avatar.jsx';
import { ConditionBadge } from '../components/Badges.jsx';
import { DetailSkeleton } from '../components/Skeletons.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';

export default function ListingDetailPage() {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const toggleFavorite = useFavorite();

  const [state, setState] = useState({
    loading: true,
    error: null,
    status: 0,
    listing: null
  });
  const [tick, setTick] = useState(0);
  const [related, setRelated] = useState([]);
  const [busy, setBusy] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  usePageTitle(state.listing?.title || 'Listing');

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
  }, [id, user?.id, tick]);

  const listing = state.listing;

  // "More like this" — other available items in the same category.
  useEffect(() => {
    if (!listing) {
      setRelated([]);
      return undefined;
    }

    const controller = new AbortController();
    api(
      `/listings?category=${encodeURIComponent(listing.category)}&sort=newest&page=1`,
      { signal: controller.signal }
    )
      .then((data) => {
        setRelated(data.items.filter((item) => item.id !== listing.id).slice(0, 4));
      })
      .catch(() => {
        if (!controller.signal.aborted) setRelated([]);
      });

    return () => controller.abort();
  }, [listing?.id, listing?.category]);

  if (state.loading) {
    return (
      <div className="page detail-page">
        <div className="container">
          <DetailSkeleton />
        </div>
      </div>
    );
  }

  if (state.error || !listing) {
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
                ? 'It may have been removed by the seller or is no longer available.'
                : state.error
            }
            action={
              notFound ? (
                <Link to="/browse" className="btn btn-primary">
                  Browse other listings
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

  const meta = categoryMeta(listing.category);
  const CatIcon = meta.icon;
  const isOwner = !!user && user.id === listing.user_id;
  const canManage = !!user && (isOwner || isAdmin);
  const firstName = listing.seller_name.split(' ')[0];

  const handleFavorite = async () => {
    const favorited = await toggleFavorite(listing);
    if (favorited === null) return;
    setState((prev) => ({
      ...prev,
      listing: { ...prev.listing, favorited }
    }));
  };

  const handleMessage = () => {
    const target = `/messages?listing=${listing.id}&other=${listing.user_id}`;

    if (!user) {
      toast.info('Log in to message the seller');
      navigate('/login?next=' + encodeURIComponent(target));
      return;
    }

    navigate(target);
  };

  const handleToggleSold = async () => {
    setBusy('sold');
    try {
      const updated = await api(`/listings/${listing.id}/sold`, {
        method: 'PATCH',
        body: { sold: !listing.sold }
      });
      setState((prev) => ({ ...prev, listing: updated }));
      toast.success(
        updated.sold ? 'Marked as sold' : 'Listing is available again'
      );
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(null);
    }
  };

  const handleDelete = async () => {
    setBusy('delete');
    try {
      await api(`/listings/${listing.id}`, { method: 'DELETE' });
      toast.success('Listing deleted');
      navigate(isOwner ? '/my-listings' : '/admin');
    } catch (err) {
      toast.error(err.message);
      setBusy(null);
    }
  };

  const handleRelatedFavorite = async (item) => {
    const favorited = await toggleFavorite(item);
    if (favorited === null) return;

    setRelated((prev) =>
      prev.map((entry) =>
        entry.id === item.id ? { ...entry, favorited } : entry
      )
    );
  };

  return (
    <div className="page detail-page">
      <div className="container">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link to="/browse">Browse</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <Link to={`/browse?category=${encodeURIComponent(listing.category)}`}>
            {listing.category}
          </Link>
          <ChevronRight size={14} aria-hidden="true" />
          <span aria-current="page">{listing.title}</span>
        </nav>

        <div className="detail-grid">
          <div className="detail-media">
            <ListingImage listing={listing} iconSize={104} />

            {listing.sold && <span className="detail-sold-ribbon">Sold</span>}

            {user && !isOwner && (
              <button
                type="button"
                className={`detail-fav-btn${listing.favorited ? ' is-active' : ''}`}
                onClick={handleFavorite}
                aria-pressed={listing.favorited}
              >
                <Heart
                  size={18}
                  fill={listing.favorited ? 'currentColor' : 'none'}
                />
                {listing.favorited ? 'Saved' : 'Save'}
              </button>
            )}
          </div>

          <div className="detail-info">
            <div className="detail-tags">
              <span className={`cat-pill cat-${meta.slug}`}>
                <CatIcon size={14} aria-hidden="true" /> {listing.category}
              </span>
              <ConditionBadge condition={listing.item_condition} />
              <span className="detail-posted">
                <Clock size={14} aria-hidden="true" /> Posted{' '}
                {timeAgo(listing.created_at)}
              </span>
            </div>

            <h1 className="detail-title">{listing.title}</h1>
            <div className="detail-price">{formatPrice(listing.price)}</div>

            {listing.sold && (
              <div className="notice notice-warning" role="status">
                <Tag size={17} aria-hidden="true" />
                <span>
                  This item has been marked as sold and is no longer open for
                  offers.
                </span>
              </div>
            )}

            <section className="detail-section">
              <h2>Description</h2>
              <p className="detail-desc">{listing.description}</p>
            </section>

            <section className="seller-card" aria-label="Seller">
              <Avatar name={listing.seller_name} size="lg" />
              <div className="seller-meta">
                <span className="seller-label">Seller</span>
                <strong>{listing.seller_name}</strong>
              </div>
              {isOwner && <span className="seller-you">This is you</span>}
            </section>

            <div className="detail-actions">
              {!isOwner && (
                <button
                  type="button"
                  className="btn btn-primary btn-lg btn-grow"
                  onClick={handleMessage}
                  disabled={listing.sold}
                >
                  <MessageCircle size={18} />
                  {listing.sold ? 'Item sold' : 'Message seller'}
                </button>
              )}

              {canManage && (
                <>
                  <Link
                    to={`/listings/${listing.id}/edit`}
                    className="btn btn-outline btn-lg"
                  >
                    <Pencil size={17} /> Edit
                  </Link>
                  <button
                    type="button"
                    className="btn btn-outline btn-lg"
                    onClick={handleToggleSold}
                    disabled={busy === 'sold'}
                  >
                    <Tag size={17} />
                    {listing.sold ? 'Relist' : 'Mark sold'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger-ghost btn-lg"
                    onClick={() => setConfirmOpen(true)}
                  >
                    <Trash2 size={17} /> Delete
                  </button>
                </>
              )}
            </div>

            {!user && (
              <p className="detail-hint">
                <Link to={`/login?next=${encodeURIComponent(`/listings/${listing.id}`)}`}>
                  Log in
                </Link>{' '}
                to message {firstName} and save this item to your favorites.
              </p>
            )}

            <div className="safety-note">
              <ShieldCheck size={19} aria-hidden="true" />
              <p>
                <strong>Safe meetups:</strong> meet in a busy public spot on
                campus, inspect the item before paying and keep the
                conversation in CampusMarket.
              </p>
            </div>
          </div>
        </div>

        {related.length > 0 && (
          <section className="related-section">
            <div className="section-head">
              <div>
                <span className="eyebrow eyebrow-plain">You might also like</span>
                <h2>More in {listing.category}</h2>
              </div>
              <Link
                to={`/browse?category=${encodeURIComponent(listing.category)}`}
                className="link-arrow"
              >
                See all <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>

            <div className="listing-grid">
              {related.map((item) => (
                <ListingCard
                  key={item.id}
                  listing={item}
                  onFavorite={handleRelatedFavorite}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        danger
        title="Delete this listing?"
        message={`“${listing.title}” and its photo will be permanently removed, along with any conversations about it. This cannot be undone.`}
        confirmLabel="Delete listing"
        busy={busy === 'delete'}
        onConfirm={handleDelete}
        onCancel={() => {
          if (busy !== 'delete') setConfirmOpen(false);
        }}
      />
    </div>
  );
}
