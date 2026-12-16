import { Link } from 'react-router-dom';

export default function Logo({ light = false, to = '/' }) {
  return (
    <Link
      to={to}
      className={`logo${light ? ' logo-light' : ''}`}
      aria-label="CampusMarket home"
    >
      <span className="logo-mark" aria-hidden="true">
        <svg viewBox="0 0 40 40" width="34" height="34">
          <rect
            width="40"
            height="40"
            rx="12"
            fill={light ? '#ffffff' : 'currentColor'}
          />
          <path
            d="M11.5 19.5 19 12h7.5v7.5L19 27a2.1 2.1 0 0 1-3 0l-4.5-4.5a2.1 2.1 0 0 1 0-3Z"
            fill={light ? '#0e6b52' : '#ffffff'}
          />
          <circle
            cx="22.6"
            cy="16.4"
            r="1.9"
            fill={light ? '#ffffff' : 'currentColor'}
          />
        </svg>
      </span>
      <span className="logo-word">
        Campus<strong>Market</strong>
      </span>
    </Link>
  );
}
