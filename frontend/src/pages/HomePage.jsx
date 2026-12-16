import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Camera,
  Handshake,
  MessageCircle,
  PackageOpen,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Tag
} from 'lucide-react';
import { api } from '../lib/api.js';
import { CATEGORIES, categoryMeta } from '../lib/constants.js';
import { formatPrice } from '../lib/format.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { useFavorite } from '../hooks/useFavorite.js';
import ListingCard from '../components/ListingCard.jsx';
import ListingImage from '../components/ListingImage.jsx';
import Avatar from '../components/Avatar.jsx';
import { ConditionBadge } from '../components/Badges.jsx';
import { CardGridSkeleton } from '../components/Skeletons.jsx';
import EmptyState from '../components/EmptyState.jsx';

const DEMO_FEATURE = {
  category: 'Textbooks',
  item_condition: 'Like new',
  title: 'Calculus Textbook, 3rd Edition',
  price: 24,
  seller_name: 'Sara Seller'
};

const STEPS = [
  {
    icon: Camera,
    tone: 'green',
    title: 'List it in minutes',
    text: 'Snap a photo, add a short description, set your price and hit publish.'
  },
  {
    icon: MessageCircle,
    tone: 'amber',
    title: 'Chat with buyers',
    text: 'Answer questions and agree on a fair price right inside Messages.'
  },
  {
    icon: Handshake,
    tone: 'blue',
    title: 'Meet & make the swap',
    text: 'Pick a busy spot on campus, inspect the item together and pay in person.'
  }
];

export default function HomePage() {
  usePageTitle('');
  const navigate = useNavigate();
  const toggleFavorite = useFavorite();

  const [state, setState] = useState({ loading: true, error: null, data: null });
  const [tick, setTick] = useState(0);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setState((prev) => ({ ...prev, loading: true, error: null }));

    api('/listings?page=1&sort=newest', { signal: controller.signal })
      .then((data) => setState({ loading: false, error: null, data }))
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setState({ loading: false, error: err.message, data: null });
      });

    return () => controller.abort();
  }, [tick]);

  const handleFavorite = async (listing) => {
    const favorited = await toggleFavorite(listing);
    if (favorited === null) return;

    setState((prev) => ({
      ...prev,
      data: prev.data
        ? {
            ...prev.data,
            items: prev.data.items.map((item) =>
              item.id === listing.id ? { ...item, favorited } : item
            )
          }
        : prev.data
    }));
  };

  const handleSearch = (event) => {
    event.preventDefault();
    const term = query.trim();
    navigate(term ? `/browse?q=${encodeURIComponent(term)}` : '/browse');
  };

  const items = state.data?.items || [];
  const featured = items[0] || null;
  const secondary = items[1] || null;
  const fresh = items.slice(0, 8);
  const total = state.data?.total;

  return (
    <div className="home-page">
      {/* ---------- Hero ---------- */}
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">
              <Sparkles size={14} aria-hidden="true" /> The marketplace made for students
            </span>

            <h1>
              Buy, sell &amp; trade
              <br />
              <span className="hero-highlight">
                on campus.
                <svg
                  className="hero-squiggle"
                  viewBox="0 0 220 14"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M3 10.5C40 3 78 3 110 8s75 4 107-3"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>

            <p className="hero-lead">
              Give your old textbooks, gadgets and dorm gear a second life — and
              grab a bargain from someone just down the hall.
            </p>

            <form className="hero-search" onSubmit={handleSearch} role="search">
              <label htmlFor="hero-search-input" className="sr-only">
                Search listings
              </label>
              <Search size={20} className="hero-search-icon" aria-hidden="true" />
              <input
                id="hero-search-input"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search textbooks, laptops, lamps…"
                autoComplete="off"
              />
              <button type="submit" className="btn btn-primary">
                Search
              </button>
            </form>

            <div className="hero-quick">
              <span>Popular:</span>
              {['Textbooks', 'Electronics', 'Furniture'].map((category) => (
                <Link
                  key={category}
                  to={`/browse?category=${encodeURIComponent(category)}`}
                >
                  {category}
                </Link>
              ))}
            </div>

            <div className="hero-stats">
              <div>
                <strong>{state.loading ? '…' : total ?? 0}</strong>
                <span>Items for sale</span>
              </div>
              <div>
                <strong>{CATEGORIES.length}</strong>
                <span>Categories</span>
              </div>
              <div>
                <strong>€0</strong>
                <span>Listing fees</span>
              </div>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-blob hero-blob-1" aria-hidden="true" />
            <div className="hero-blob hero-blob-2" aria-hidden="true" />
            <div className="hero-dots" aria-hidden="true" />

            <div className="hero-card">
              {featured ? (
                <Link to={`/listings/${featured.id}`} className="hero-feature">
                  <div className="hero-feature-media">
                    <ListingImage listing={featured} iconSize={72} />
                    <span className="hero-feature-cond">
                      <ConditionBadge condition={featured.item_condition} />
                    </span>
                  </div>
                  <div className="hero-feature-body">
                    <span className="hero-feature-cat">{featured.category}</span>
                    <strong>{featured.title}</strong>
                    <div className="hero-feature-row">
                      <span className="hero-feature-price">
                        {formatPrice(featured.price)}
                      </span>
                      <span className="hero-feature-seller">
                        <Avatar name={featured.seller_name} size="xs" />
                        {featured.seller_name}
                      </span>
                    </div>
                  </div>
                </Link>
              ) : (
                <div className="hero-feature">
                  <div className="hero-feature-media">
                    <ListingImage listing={DEMO_FEATURE} iconSize={72} />
                    <span className="hero-feature-cond">
                      <ConditionBadge condition={DEMO_FEATURE.item_condition} />
                    </span>
                  </div>
                  <div className="hero-feature-body">
                    <span className="hero-feature-cat">{DEMO_FEATURE.category}</span>
                    <strong>{DEMO_FEATURE.title}</strong>
                    <div className="hero-feature-row">
                      <span className="hero-feature-price">
                        {formatPrice(DEMO_FEATURE.price)}
                      </span>
                      <span className="hero-feature-seller">
                        <Avatar name={DEMO_FEATURE.seller_name} size="xs" />
                        {DEMO_FEATURE.seller_name}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="hero-float hero-float-1">
              <span className="hero-float-icon float-green" aria-hidden="true">
                <MessageCircle size={18} />
              </span>
              <div>
                <strong>New message</strong>
                <span>“Is this still available?”</span>
              </div>
            </div>

            <div className="hero-float hero-float-2">
              <span className="hero-float-icon float-amber" aria-hidden="true">
                <Tag size={18} />
              </span>
              <div>
                <strong>{secondary ? 'Just listed' : 'Easy listing'}</strong>
                <span>{secondary ? secondary.title : 'Publish in under a minute'}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Categories ---------- */}
      <section className="section categories-section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow eyebrow-plain">Browse by category</span>
              <h2>Whatever you need this semester</h2>
            </div>
          </div>

          <div className="category-grid">
            {CATEGORIES.map((category) => {
              const meta = categoryMeta(category);
              const Icon = meta.icon;

              return (
                <Link
                  key={category}
                  to={`/browse?category=${encodeURIComponent(category)}`}
                  className="category-card"
                >
                  <span className={`category-icon cat-${meta.slug}`}>
                    <Icon size={24} strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <div className="category-card-text">
                    <strong>{category}</strong>
                    <span>{meta.blurb}</span>
                  </div>
                  <span className="category-arrow" aria-hidden="true">
                    <ArrowRight size={17} />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------- Fresh listings ---------- */}
      <section className="section fresh-section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow eyebrow-plain">Just posted</span>
              <h2>Fresh on campus</h2>
            </div>
            <Link to="/browse" className="link-arrow">
              View all listings <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          {state.loading ? (
            <CardGridSkeleton count={8} />
          ) : state.error ? (
            <EmptyState
              icon={AlertCircle}
              tone="danger"
              title="Couldn't load listings"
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
          ) : fresh.length === 0 ? (
            <EmptyState
              icon={PackageOpen}
              title="No listings yet"
              description="Be the first to post something — your old textbooks could be someone's best find this week."
              action={
                <Link to="/sell" className="btn btn-primary">
                  <Plus size={16} /> List the first item
                </Link>
              }
            />
          ) : (
            <div className="listing-grid">
              {fresh.map((listing) => (
                <ListingCard
                  key={listing.id}
                  listing={listing}
                  onFavorite={handleFavorite}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ---------- How it works ---------- */}
      <section className="section how-section">
        <div className="container">
          <div className="section-head section-head-center">
            <div>
              <span className="eyebrow eyebrow-plain">How it works</span>
              <h2>From clutter to cash in three easy steps</h2>
            </div>
          </div>

          <div className="steps-grid">
            {STEPS.map((step, index) => {
              const Icon = step.icon;

              return (
                <article key={step.title} className="step-card">
                  <span className="step-number" aria-hidden="true">
                    0{index + 1}
                  </span>
                  <span className={`step-icon step-${step.tone}`} aria-hidden="true">
                    <Icon size={24} strokeWidth={1.8} />
                  </span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="section cta-section">
        <div className="container">
          <div className="cta-band">
            <div className="cta-blob cta-blob-1" aria-hidden="true" />
            <div className="cta-blob cta-blob-2" aria-hidden="true" />
            <div className="cta-copy">
              <h2>Got stuff you no longer need?</h2>
              <p>
                Turn your old books and gear into cash. It takes less than two
                minutes to list an item and reach students on campus.
              </p>
            </div>
            <div className="cta-actions">
              <Link to="/sell" className="btn btn-white btn-lg">
                <Plus size={18} /> Start selling
              </Link>
              <Link to="/browse" className="btn btn-outline-light btn-lg">
                Browse listings
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
