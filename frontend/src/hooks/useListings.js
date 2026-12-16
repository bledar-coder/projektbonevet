import { useEffect, useState } from 'react';
import { api, buildQuery } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * Loads GET /api/listings for the given filters.
 * Refetches when filters change, when the user logs in/out, or when reload() is called.
 */
export function useListings(params = {}) {
  const { user } = useAuth();
  const [state, setState] = useState({ loading: true, error: null, data: null });
  const [tick, setTick] = useState(0);
  const query = buildQuery(params);

  useEffect(() => {
    const controller = new AbortController();

    setState((prev) => ({ ...prev, loading: true, error: null }));

    api('/listings' + query, { signal: controller.signal })
      .then((data) => {
        setState({ loading: false, error: null, data });
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setState({ loading: false, error: err.message, data: null });
      });

    return () => controller.abort();
  }, [query, user?.id, tick]);

  return {
    ...state,
    reload: () => setTick((value) => value + 1),
    updateData: (updater) =>
      setState((prev) => ({
        ...prev,
        data:
          typeof updater === 'function'
            ? updater(prev.data)
            : updater
      }))
  };
}
