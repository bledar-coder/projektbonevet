import { useEffect } from 'react';

const BASE = 'CampusMarket';

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · ${BASE}` : `${BASE} — Student Marketplace`;
  }, [title]);
}
