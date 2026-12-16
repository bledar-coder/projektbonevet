import { useEffect, useState } from 'react';
import { categoryMeta } from '../lib/constants.js';
import { uploadUrl } from '../lib/api.js';

/**
 * Shows the listing photo, or a category-themed placeholder when there is no
 * photo (or the image fails to load).
 * Pass `src` to override the image URL (used for local upload previews).
 */
export default function ListingImage({ listing, src, iconSize = 56 }) {
  const imageSrc =
    src !== undefined
      ? src
      : listing?.image
        ? uploadUrl(listing.image)
        : null;

  const [failedSrc, setFailedSrc] = useState(null);
  const meta = categoryMeta(listing?.category);
  const Icon = meta.icon;

  useEffect(() => {
    // Allow a changed image URL to try loading again.
    setFailedSrc(null);
  }, [imageSrc]);

  if (imageSrc && failedSrc !== imageSrc) {
    return (
      <img
        className="listing-img"
        src={imageSrc}
        alt={listing?.title ? listing.title : 'Listing photo'}
        loading="lazy"
        onError={() => setFailedSrc(imageSrc)}
      />
    );
  }

  return (
    <div
      className={`listing-img-placeholder cat-${meta.slug}`}
      role="img"
      aria-label={listing?.title ? `No photo for ${listing.title}` : 'No photo'}
    >
      <span className="placeholder-ring" aria-hidden="true" />
      <Icon size={iconSize} strokeWidth={1.4} aria-hidden="true" />
    </div>
  );
}
