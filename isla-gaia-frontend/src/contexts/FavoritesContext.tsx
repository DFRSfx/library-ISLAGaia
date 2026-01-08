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
    setIsLoading(true);
    try {
      const response = await apiFetch(`${API_BASE_URL}/favorites`);

      if (response.ok) {
        const data = await response.json();
        const favoriteIds = data.favorites.map((fav: any) => fav.book_id.toString());
        setFavorites(favoriteIds);
      } else {
        setFavorites([]);
      }
    } catch (error) {
      setFavorites([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch user's favorites when user logs in
  useEffect(() => {
    if (user) {
      fetchFavorites();
    } else {
      // Clear favorites when user logs out
      setFavorites([]);
    }
  }, [user]);

  const addFavorite = async (bookId: string, bookTitle?: string) => {
    const startTime = Date.now();
    console.log('[FRONTEND ADD] Started, favorites:', favorites);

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
        const errorData = await response.json().catch(() => ({}));
        console.error('Failed to add favorite, status:', response.status, 'data:', errorData);
        toast.error(t('toast.favoriteAddError'));
        throw new Error('Failed to add favorite');
      }
    } catch (error) {
      // Revert optimistic update on error
      setFavorites(prev => prev.filter(id => id !== bookId));
      console.error('Failed to add favorite:', error);
      toast.error(t('toast.favoriteAddError'));
      throw error;
    }
  };

  const removeFavorite = async (bookId: string, bookTitle?: string) => {
    const startTime = Date.now();
    console.log('[FRONTEND REMOVE] Started, favorites:', favorites);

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
        const errorData = await response.json().catch(() => ({}));
        console.error('Failed to remove favorite, status:', response.status, 'data:', errorData);
        toast.error(t('toast.favoriteRemoveError'));
        throw new Error('Failed to remove favorite');
      }
    } catch (error) {
      // Revert optimistic update on error
      setFavorites(prev => [...prev, bookId]);
      console.error('Failed to remove favorite:', error);
      toast.error(t('toast.favoriteRemoveError'));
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