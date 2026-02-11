import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useToast } from '../hooks/useToast';
import { useLanguage } from './LanguageContext';
import { apiPost, apiDelete, apiFetch } from '../utils/api';

interface FavoritesContextType {
  favorites: string[];
  addFavorite: (bookId: string, bookTitle?: string) => Promise<void>;
  removeFavorite: (bookId: string, bookTitle?: string) => Promise<void>;
  isFavorite: (bookId: string) => boolean;
  isLoading: boolean;
}

const FavoritesContext = createContext<FavoritesContextType | undefined>(undefined);

export const useFavorites = () => {
  const context = useContext(FavoritesContext);
  if (!context) {
    throw new Error('useFavorites must be used within a FavoritesProvider');
  }
  return context;
};

interface FavoritesProviderProps {
  children: ReactNode;
  user: any;
}

export const FavoritesProvider: React.FC<FavoritesProviderProps> = ({ children, user }) => {
  const [favorites, setFavorites] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const toast = useToast();
  const { t } = useLanguage();

  const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

  const fetchFavorites = async () => {
    if (!user) {
      setFavorites([]);
      return;
    }

    setIsLoading(true);
    try {
      const response = await apiFetch(`${API_BASE_URL}/favorites`);

      if (response.ok) {
        const data = await response.json();
        const favoriteIds = data.favorites.map((fav: any) => fav.book_id.toString());
        setFavorites(favoriteIds);
      } else if (response.status === 401 || response.status === 403) {
        // Expected authentication error - user not authenticated or token invalid
        // This can happen if called before authentication is fully established
        setFavorites([]);
      } else {
        // Other errors
        setFavorites([]);
      }
    } catch (error) {
      // Silent catch for network errors during deferred fetch
      // This is expected in some cases (CORS, offline, etc.)
      setFavorites([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Defer fetching favorites to after initial render
  // Only fetch when user is available (logged in)
  useEffect(() => {
    if (user) {
      // Use setTimeout to push this to a macrotask, after initial render
      const timeoutId = setTimeout(() => {
        fetchFavorites();
      }, 0);
      return () => clearTimeout(timeoutId);
    } else {
      // Clear favorites when user logs out
      setFavorites([]);
    }
  }, [user]);

  const addFavorite = async (bookId: string, bookTitle?: string) => {
    const startTime = Date.now();
    console.log('[FRONTEND ADD] Started, favorites:', favorites);

    // Check if user is authenticated
    if (!user) {
      console.log('User not authenticated, cannot add favorite');
      toast.error(t('toast.loginRequired'));
      throw new Error('Authentication required');
    }

    // Check if already favorited
    if (favorites.includes(bookId)) {
      console.log('Book already in favorites, skipping');
      return;
    }

    // Optimistic update: add to UI immediately and show toast
    setFavorites(prev => [...prev, bookId]);
    toast.success(
      bookTitle
        ? t('toast.favoriteAdded').replace('{title}', bookTitle)
        : t('toast.favoriteAddedGeneric')
    );
    console.log(`[FRONTEND ADD] UI updated [${Date.now() - startTime}ms]`);

    try {
      console.log('[FRONTEND ADD] Starting fetch...');
      const fetchStart = Date.now();
      const response = await apiPost(`${API_BASE_URL}/favorites`, { bookId });

      console.log(`[FRONTEND ADD] Fetch completed, status: ${response.status} [${Date.now() - fetchStart}ms total, ${Date.now() - startTime}ms from start]`);

      if (!response.ok) {
        // Revert optimistic update on failure
        setFavorites(prev => prev.filter(id => id !== bookId));

        // Handle authentication errors silently
        if (response.status === 401 || response.status === 403) {
          console.log('Authentication required to add favorite');
          throw new Error('Authentication required');
        }

        const errorData = await response.json().catch(() => ({}));
        console.error('Failed to add favorite, status:', response.status, 'data:', errorData);
        toast.error(t('toast.favoriteAddError'));
        throw new Error('Failed to add favorite');
      }
    } catch (error) {
      // Revert optimistic update on error
      setFavorites(prev => prev.filter(id => id !== bookId));

      // Suppress auth errors from showing toast
      if (error instanceof Error && error.message !== 'Authentication required') {
        console.error('Failed to add favorite:', error);
        toast.error(t('toast.favoriteAddError'));
      }
      throw error;
    }
  };

  const removeFavorite = async (bookId: string, bookTitle?: string) => {
    const startTime = Date.now();
    console.log('[FRONTEND REMOVE] Started, favorites:', favorites);

    // Check if user is authenticated
    if (!user) {
      console.log('User not authenticated, cannot remove favorite');
      toast.error(t('toast.loginRequired'));
      throw new Error('Authentication required');
    }

    // Optimistic update: remove from UI immediately and show toast
    setFavorites(prev => prev.filter(id => id !== bookId));
    toast.success(
      bookTitle
        ? t('toast.favoriteRemoved').replace('{title}', bookTitle)
        : t('toast.favoriteRemovedGeneric')
    );
    console.log(`[FRONTEND REMOVE] UI updated [${Date.now() - startTime}ms]`);

    try {
      console.log('[FRONTEND REMOVE] Starting fetch...');
      const fetchStart = Date.now();
      const response = await apiDelete(`${API_BASE_URL}/favorites/${bookId}`);

      console.log(`[FRONTEND REMOVE] Fetch completed, status: ${response.status} [${Date.now() - fetchStart}ms total, ${Date.now() - startTime}ms from start]`);

      if (!response.ok) {
        // Revert optimistic update on failure
        setFavorites(prev => [...prev, bookId]);

        // Handle authentication errors silently
        if (response.status === 401 || response.status === 403) {
          console.log('Authentication required to remove favorite');
          throw new Error('Authentication required');
        }

        const errorData = await response.json().catch(() => ({}));
        console.error('Failed to remove favorite, status:', response.status, 'data:', errorData);
        toast.error(t('toast.favoriteRemoveError'));
        throw new Error('Failed to remove favorite');
      }
    } catch (error) {
      // Revert optimistic update on error
      setFavorites(prev => [...prev, bookId]);

      // Suppress auth errors from showing toast
      if (error instanceof Error && error.message !== 'Authentication required') {
        console.error('Failed to remove favorite:', error);
        toast.error(t('toast.favoriteRemoveError'));
      }
      throw error;
    }
  };

  const isFavorite = (bookId: string) => {
    return favorites.includes(bookId);
  };

  return (
    <FavoritesContext.Provider value={{ favorites, addFavorite, removeFavorite, isFavorite, isLoading }}>
      {children}
    </FavoritesContext.Provider>
  );
}