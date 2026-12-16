import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

/**
 * Returns an async toggleFavorite(listing) function.
 * Resolves to the new favorited state (true/false) or null when nothing changed.
 */
export function useFavorite() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  return useCallback(
    async (listing) => {
      if (!user) {
        toast.info('Log in to save listings to your favorites');
        navigate(
          '/login?next=' +
            encodeURIComponent(location.pathname + location.search)
        );
        return null;
      }

      try {
        const { favorited } = await api(`/listings/${listing.id}/favorite`, {
          method: 'POST'
        });

        toast.success(
          favorited ? 'Saved to your favorites' : 'Removed from your favorites'
        );

        return favorited;
      } catch (err) {
        toast.error(err.message);
        return null;
      }
    },
    [user, toast, navigate, location.pathname, location.search]
  );
}
