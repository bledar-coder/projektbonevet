export function CardSkeleton() {
  return (
    <div className="lcard skeleton-card" aria-hidden="true">
      <div className="skeleton skeleton-media" />
      <div className="lcard-body">
        <div className="skeleton skeleton-line w-35" />
        <div className="skeleton skeleton-line w-90" />
        <div className="skeleton skeleton-line w-60" />
        <div className="skeleton skeleton-line w-30 skeleton-price" />
        <div className="skeleton-row">
          <div className="skeleton skeleton-avatar" />
          <div className="skeleton skeleton-line w-40" />
        </div>
      </div>
    </div>
  );
}

export function CardGridSkeleton({ count = 8, label = 'Loading listings…' }) {
  return (
    <div className="listing-grid" role="status" aria-label={label}>
      {Array.from({ length: count }, (_, index) => (
        <CardSkeleton key={index} />
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div className="table-skeleton" aria-hidden="true">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="table-skeleton-row">
          <div className="skeleton skeleton-thumb" />
          <div className="skeleton skeleton-line w-30" />
          <div className="skeleton skeleton-line w-15" />
          <div className="skeleton skeleton-line w-20" />
        </div>
      ))}
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="detail-grid" role="status" aria-label="Loading listing…">
      <div className="skeleton skeleton-detail-media" />
      <div className="detail-skeleton">
        <div className="skeleton skeleton-line w-30" />
        <div className="skeleton skeleton-line w-90 skeleton-title" />
        <div className="skeleton skeleton-line w-40 skeleton-price-lg" />
        <div className="skeleton skeleton-line w-100" />
        <div className="skeleton skeleton-line w-100" />
        <div className="skeleton skeleton-line w-70" />
        <div className="skeleton skeleton-block" />
        <div className="skeleton skeleton-block-sm" />
      </div>
    </div>
  );
}
