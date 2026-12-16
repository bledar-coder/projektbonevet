export default function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  tone = 'neutral'
}) {
  return (
    <div className={`empty-state empty-${tone}`}>
      {Icon && (
        <div className="empty-icon" aria-hidden="true">
          <Icon size={30} strokeWidth={1.7} />
        </div>
      )}
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action && <div className="empty-action">{action}</div>}
    </div>
  );
}
