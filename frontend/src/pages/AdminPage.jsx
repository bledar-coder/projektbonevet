import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  CircleDollarSign,
  Package,
  RefreshCw,
  Shield,
  Tag,
  Trash2,
  Undo2,
  Users
} from 'lucide-react';
import { api } from '../lib/api.js';
import { formatDate, formatPrice, timeAgo } from '../lib/format.js';
import { useToast } from '../context/ToastContext.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';
import Avatar from '../components/Avatar.jsx';
import { ConditionBadge } from '../components/Badges.jsx';
import ListingImage from '../components/ListingImage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { TableSkeleton } from '../components/Skeletons.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';

export default function AdminPage() {
  usePageTitle('Admin dashboard');
  const toast = useToast();

  const [state, setState] = useState({
    loading: true,
    error: null,
    users: [],
    listings: []
  });
  const [tick, setTick] = useState(0);
  const [tab, setTab] = useState('listings');
  const [pendingSoldId, setPendingSoldId] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setState((prev) => ({ ...prev, loading: true, error: null }));

    Promise.all([
      api('/admin/users', { signal: controller.signal }),
      api('/admin/listings', { signal: controller.signal })
    ])
      .then(([users, listings]) =>
        setState({ loading: false, error: null, users, listings })
      )
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setState((prev) => ({ ...prev, loading: false, error: err.message }));
      });

    return () => controller.abort();
  }, [tick]);

  const availableCount = state.listings.filter((listing) => !listing.sold).length;
  const soldCount = state.listings.length - availableCount;
  const hasData = state.users.length > 0 || state.listings.length > 0;
  const showLoading = state.loading && !hasData;

  const reload = () => setTick((value) => value + 1);

  const handleToggleSold = async (listing) => {
    setPendingSoldId(listing.id);

    try {
      const updated = await api(`/listings/${listing.id}/sold`, {
        method: 'PATCH',
        body: { sold: !listing.sold }
      });

      setState((prev) => ({
        ...prev,
        listings: prev.listings.map((item) =>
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
      setPendingSoldId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;

    setDeleteBusy(true);
    try {
      await api(`/listings/${deleting.id}`, { method: 'DELETE' });
      setState((prev) => ({
        ...prev,
        listings: prev.listings.filter((item) => item.id !== deleting.id)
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
    <div className="page admin-page">
      <div className="container">
        <div className="page-head page-head-row">
          <div>
            <span className="eyebrow eyebrow-plain">
              <Shield size={14} aria-hidden="true" /> Admin
            </span>
            <h1>Admin dashboard</h1>
            <p>An overview of everyone and everything on CampusMarket.</p>
          </div>
          <button
            type="button"
            className="btn btn-outline page-head-cta"
            onClick={reload}
            disabled={state.loading}
          >
            <RefreshCw size={16} className={state.loading ? 'spin' : ''} />
            Refresh
          </button>
        </div>

        <div className="stat-grid">
          <div className="stat-card">
            <span className="stat-icon stat-green" aria-hidden="true">
              <Users size={20} />
            </span>
            <div>
              <strong>{showLoading ? '—' : state.users.length}</strong>
              <span>Registered users</span>
            </div>
          </div>
          <div className="stat-card">
            <span className="stat-icon stat-blue" aria-hidden="true">
              <Package size={20} />
            </span>
            <div>
              <strong>{showLoading ? '—' : state.listings.length}</strong>
              <span>Total listings</span>
            </div>
          </div>
          <div className="stat-card">
            <span className="stat-icon stat-amber" aria-hidden="true">
              <Tag size={20} />
            </span>
            <div>
              <strong>{showLoading ? '—' : availableCount}</strong>
              <span>Available listings</span>
            </div>
          </div>
          <div className="stat-card">
            <span className="stat-icon stat-rose" aria-hidden="true">
              <CircleDollarSign size={20} />
            </span>
            <div>
              <strong>{showLoading ? '—' : soldCount}</strong>
              <span>Sold listings</span>
            </div>
          </div>
        </div>

        {state.error && !hasData ? (
          <EmptyState
            icon={AlertCircle}
            tone="danger"
            title="Couldn't load the dashboard"
            description={state.error}
            action={
              <button type="button" className="btn btn-primary" onClick={reload}>
                <RefreshCw size={16} /> Try again
              </button>
            }
          />
        ) : showLoading ? (
          <div className="admin-panel">
            <TableSkeleton rows={6} />
          </div>
        ) : (
          <div className="admin-panel">
            <div className="filter-tabs" role="tablist" aria-label="Admin data">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'listings'}
                className={`filter-tab${tab === 'listings' ? ' is-active' : ''}`}
                onClick={() => setTab('listings')}
              >
                Listings
                <span className="filter-tab-count">{state.listings.length}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'users'}
                className={`filter-tab${tab === 'users' ? ' is-active' : ''}`}
                onClick={() => setTab('users')}
              >
                Users
                <span className="filter-tab-count">{state.users.length}</span>
              </button>
            </div>

            {state.error && (
              <div className="alert alert-error" role="alert">
                <AlertCircle size={18} aria-hidden="true" />
                <span>{state.error}</span>
              </div>
            )}

            {tab === 'listings' ? (
              state.listings.length === 0 ? (
                <EmptyState
                  icon={Package}
                  title="No listings yet"
                  description="Listings created by users will appear here."
                />
              ) : (
                <div className="table-wrap">
                  <table className="data-table data-table-listings">
                    <thead>
                      <tr>
                        <th>Listing</th>
                        <th>Seller</th>
                        <th>Price</th>
                        <th>Condition</th>
                        <th>Status</th>
                        <th className="th-actions">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {state.listings.map((listing) => (
                        <tr key={listing.id}>
                          <td>
                            <div className="table-item">
                              <span className="table-thumb">
                                <ListingImage listing={listing} iconSize={18} />
                              </span>
                              <div className="table-item-text">
                                <Link
                                  to={`/listings/${listing.id}`}
                                  className="table-title"
                                >
                                  {listing.title}
                                </Link>
                                <span className="table-sub">
                                  {listing.category} · {timeAgo(listing.created_at)}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className="table-seller">
                              <Avatar name={listing.seller_name} size="xs" />
                              {listing.seller_name}
                            </span>
                          </td>
                          <td className="table-price">
                            {formatPrice(listing.price)}
                          </td>
                          <td>
                            <ConditionBadge condition={listing.item_condition} />
                          </td>
                          <td>
                            <span
                              className={`status-pill ${
                                listing.sold ? 'status-sold' : 'status-live'
                              }`}
                            >
                              {listing.sold ? 'Sold' : 'Available'}
                            </span>
                          </td>
                          <td>
                            <div className="table-actions">
                              <button
                                type="button"
                                className="icon-btn"
                                onClick={() => handleToggleSold(listing)}
                                disabled={pendingSoldId === listing.id}
                                title={
                                  listing.sold
                                    ? 'Mark as available'
                                    : 'Mark as sold'
                                }
                                aria-label={
                                  listing.sold
                                    ? `Mark ${listing.title} as available`
                                    : `Mark ${listing.title} as sold`
                                }
                              >
                                {listing.sold ? (
                                  <Undo2 size={16} />
                                ) : (
                                  <Check size={16} />
                                )}
                              </button>
                              <button
                                type="button"
                                className="icon-btn icon-btn-danger"
                                onClick={() => setDeleting(listing)}
                                title="Delete listing"
                                aria-label={`Delete ${listing.title}`}
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            ) : state.users.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No users yet"
                description="Registered users will appear here."
              />
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Joined</th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.users.map((account) => (
                      <tr key={account.id}>
                        <td>
                          <span className="table-seller">
                            <Avatar name={account.name} size="sm" />
                            {account.name}
                          </span>
                        </td>
                        <td className="table-email">{account.email}</td>
                        <td>
                          <span
                            className={`status-pill ${
                              account.is_admin ? 'status-admin' : 'status-user'
                            }`}
                          >
                            {account.is_admin ? 'Admin' : 'User'}
                          </span>
                        </td>
                        <td className="table-date">
                          {formatDate(account.created_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!deleting}
        danger
        title="Delete this listing?"
        message={
          deleting
            ? `“${deleting.title}” by ${deleting.seller_name} will be permanently removed, along with its photo and conversations. This cannot be undone.`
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
