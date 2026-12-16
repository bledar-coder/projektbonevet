import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import ListingImage from './ListingImage.jsx';
import Avatar from './Avatar.jsx';
import { ConditionBadge } from './Badges.jsx';
import { categoryMeta } from '../lib/constants.js';
import { formatPrice, timeAgo } from '../lib/format.js';

export default function ListingCard({
  listing,
  onFavorite,
  favoritePending = false,
  actions,
  imageSrc,
  preview = false,
  showSeller = true
}) {
  const meta = categoryMeta(listing.category);
  const CatIcon = meta.icon;
  const to = `/listings/${listing.id}`;
  const canFavorite = !!onFavorite && !preview;

  const mediaContent = (
    <>
      <ListingImage listing={listing} src={imageSrc} iconSize={60} />
      {preview && <span className="lcard-preview-tag">Preview</span>}
      {!preview && listing.sold && <span className="lcard-sold">Sold</span>}
      <span className="lcard-cond">
        <ConditionBadge condition={listing.item_condition} />
      </span>
    </>
  );

  return (
    <article
      className={`lcard${listing.sold && !preview ? ' is-sold' : ''}`}
    >
      <div className="lcard-media">
        {preview ? (
          <div className="lcard-media-link">{mediaContent}</div>
        ) : (
          <Link
            to={to}
            className="lcard-media-link"
            tabIndex={-1}
            aria-hidden="true"
          >
            {mediaContent}
          </Link>
        )}

        {canFavorite && (
          <button
            type="button"
            className={`fav-btn${listing.favorited ? ' is-active' : ''}`}
            onClick={() => onFavorite(listing)}
            disabled={favoritePending}
            aria-pressed={listing.favorited}
            aria-label={
              listing.favorited
                ? `Remove ${listing.title} from favorites`
                : `Save ${listing.title} to favorites`
            }
          >
            <Heart
              size={18}
              fill={listing.favorited ? 'currentColor' : 'none'}
              strokeWidth={2.2}
            />
          </button>
        )}
      </div>

      <div className="lcard-body">
        <div className="lcard-meta">
          <span className="lcard-cat">
            <CatIcon size={13} aria-hidden="true" />
            {listing.category}
          </span>
          {!preview && (
            <span className="lcard-time">{timeAgo(listing.created_at)}</span>
          )}
        </div>

        {preview ? (
          <div className="lcard-title">{listing.title || 'Your item title'}</div>
        ) : (
          <Link to={to} className="lcard-title">
            {listing.title}
          </Link>
        )}

        <div className="lcard-price">{formatPrice(listing.price)}</div>

        {showSeller && (
          <div className="lcard-seller">
            <Avatar name={listing.seller_name} size="xs" />
            <span>{listing.seller_name}</span>
          </div>
        )}
      </div>

      {actions && <div className="lcard-actions">{actions}</div>}
    </article>
  );
}
