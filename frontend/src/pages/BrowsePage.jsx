import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  PackageOpen,
  Plus,
  RefreshCw,
  Search,
  X
} from 'lucide-react';
import { CATEGORIES, CATEGORY_META, PAGE_SIZE, SORT_OPTIONS } from '../lib/constants.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { useDebouncedValue } from '../hooks/useDebouncedValue.js';
import { useListings } from '../hooks/useListings.js';
import { useFavorite } from '../hooks/useFavorite.js';
import ListingCard from '../components/ListingCard.jsx';
import Pagination from '../components/Pagination.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { CardGridSkeleton } from '../components/Skeletons.jsx';

export default function BrowsePage() {
  usePageTitle('Browse listings');
  const [searchParams, setSearchParams] = useSearchParams();
  const toggleFavorite = useFavorite();
  const resultsRef = useRef(null);

  const q = searchParams.get('q') || '';
  const category = CATEGORIES.includes(searchParams.get('category'))
    ? searchParams.get('category')
    : '';
  const sortParam = searchParams.get('sort');
  const sort = SORT_OPTIONS.some((option) => option.value === sortParam)
    ? sortParam
    : 'newest';
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);

  const [search, setSearch] = useState(q);
  const debouncedSearch = useDebouncedValue(search, 400);

  // Keep the input in sync when the URL changes externally (back/forward, footer links).
  useEffect(() => {
    setSearch((prev) => (prev.trim() === q ? prev : q));
  }, [q]);

  // Push the debounced search term into the URL.
  useEffect(() => {
    const term = debouncedSearch.trim();
    if (term === q) return;

    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (term) next.set('q', term);
        else next.delete('q');
        next.delete('page');
        return next;
      },
      { replace: true }
    );
  }, [debouncedSearch, q, setSearchParams]);

  const { loading, error, data, reload, updateData } = useListings({
    q,
    category,
    sort,
    page
  });

  const updateParam = (key, value) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set(key, value);
      else next.delete(key);
      if (key !== 'page') next.delete('page');
      return next;
    });
  };

  const clearFilters = () => {
    setSearch('');
    setSearchParams({});
  };

  const handleFavorite = async (listing) => {
    const favorited = await toggleFavorite(listing);
    if (favorited === null) return;

    updateData((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.map((item) =>
              item.id === listing.id ? { ...item, favorited } : item
            )
          }
        : prev
    );
  };

  const handlePageChange = (nextPage) => {
    updateParam('page', nextPage > 1 ? String(nextPage) : '');
    requestAnimationFrame(() => {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const hasFilters = !!(q || category || sort !== 'newest' || page > 1);
  const currentPage = data?.page || page;
  const total = data?.total || 0;
  const items = data?.items || [];
  const from = total === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const to = Math.min(total, from + items.length - 1);

  return (
    <div className="page browse-page">
      <div className="container">
        <div className="page-head page-head-row">
          <div>
            <span className="eyebrow eyebrow-plain">Marketplace</span>
            <h1>Browse listings</h1>
            <p>Find great deals from students on campus.</p>
          </div>
          <Link to="/sell" className="btn btn-primary page-head-cta">
            <Plus size={17} /> Sell an item
          </Link>
        </div>

        <div className="browse-toolbar">
          <div className="search-field">
            <Search size={19} className="search-field-icon" aria-hidden="true" />
            <label htmlFor="browse-search" className="sr-only">
              Search listings
            </label>
            <input
              id="browse-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by title or description…"
              autoComplete="off"
            />
            {search && (
              <button
                type="button"
                className="search-clear"
                onClick={() => setSearch('')}
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <div className="sort-field">
            <label htmlFor="browse-sort">Sort by</label>
            <select
              id="browse-sort"
              value={sort}
              onChange={(event) =>
                updateParam('sort', event.target.value === 'newest' ? '' : event.target.value)
              }
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="category-chips" role="group" aria-label="Filter by category">
          <button
            type="button"
            className={`cat-chip${!category ? ' is-active' : ''}`}
            onClick={() => updateParam('category', '')}
            aria-pressed={!category}
          >
            All items
          </button>

          {CATEGORIES.map((name) => {
            const meta = CATEGORY_META[name];
            const Icon = meta.icon;
            const active = category === name;

            return (
              <button
                key={name}
                type="button"
                className={`cat-chip${active ? ' is-active' : ''}`}
                onClick={() => updateParam('category', active ? '' : name)}
                aria-pressed={active}
              >
                <Icon size={15} aria-hidden="true" />
                {name}
              </button>
            );
          })}
        </div>

        <div className="results-bar" ref={resultsRef} aria-live="polite">
          {loading ? (
            <span className="results-text">Loading listings…</span>
          ) : error ? (
            <span className="results-text">Couldn't load listings</span>
          ) : (
            <span className="results-text">
              {total === 0 ? (
                'No listings found'
              ) : (
                <>
                  Showing <strong>{from}</strong>–<strong>{to}</strong> of{' '}
                  <strong>{total}</strong> {total === 1 ? 'listing' : 'listings'}
                  {q && (
                    <>
                      {' '}for <strong>“{q}”</strong>
                    </>
                  )}
                  {category && (
                    <>
                      {' '}in <strong>{category}</strong>
                    </>
                  )}
                </>
              )}
            </span>
          )}

          {hasFilters && !loading && (
            <button type="button" className="link-btn clear-filters" onClick={clearFilters}>
              Clear all filters
            </button>
          )}
        </div>

        {loading ? (
          <div className="browse-results">
            <CardGridSkeleton count={8} />
          </div>
        ) : error ? (
          <EmptyState
            icon={AlertCircle}
            tone="danger"
            title="Couldn't load listings"
            description={error}
            action={
              <button type="button" className="btn btn-primary" onClick={reload}>
                <RefreshCw size={16} /> Try again
              </button>
            }
          />
        ) : items.length === 0 ? (
          <EmptyState
            icon={PackageOpen}
            title="No listings match your search"
            description={
              q || category
                ? 'Try a different keyword or category — or be the first to list something like it.'
                : 'Nothing has been listed yet. Be the first to sell something on campus!'
            }
            action={
              <>
                {hasFilters && (
                  <button type="button" className="btn btn-outline" onClick={clearFilters}>
                    Clear filters
                  </button>
                )}
                <Link to="/sell" className="btn btn-primary">
                  <Plus size={16} /> Sell an item
                </Link>
              </>
            }
          />
        ) : (
          <>
            <div className="browse-results">
              <div className="listing-grid">
                {items.map((listing) => (
                  <ListingCard
                    key={listing.id}
                    listing={listing}
                    onFavorite={handleFavorite}
                  />
                ))}
              </div>
            </div>

            <Pagination
              page={currentPage}
              pages={data?.pages || 1}
              onChange={handlePageChange}
            />
          </>
        )}
      </div>
    </div>
  );
}
