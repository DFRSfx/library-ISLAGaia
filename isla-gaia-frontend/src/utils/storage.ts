/**
 * Safe storage utility with fallback for environments where localStorage is disabled
 *
 * This utility handles cases where:
 * - Browser has cache/cookies disabled
 * - Private browsing mode with restrictions
 * - Storage quota exceeded
 *
 * Fallback priority: localStorage > sessionStorage > in-memory store
 */

type StorageType = 'local' | 'session' | 'memory';

interface IStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  clear(): void;
}

class MemoryStorage implements IStorage {
  private store = new Map<string, string>();

  getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
  }
}

/**
 * Creates a safe storage instance that handles disabled localStorage
 */
export const createSafeStorage = (): { storage: IStorage; available: StorageType } => {
  // Try localStorage first
  try {
    const test = '__storage_test__';
    localStorage.setItem(test, test);
    localStorage.removeItem(test);
    return { storage: localStorage, available: 'local' };
  } catch (e) {
    // localStorage is disabled or quota exceeded
  }

  // Fall back to sessionStorage (also often available)
  try {
    const test = '__storage_test__';
    sessionStorage.setItem(test, test);
    sessionStorage.removeItem(test);
    return { storage: sessionStorage, available: 'session' };
  } catch (e) {
    // sessionStorage is also disabled
  }

  // Last resort: in-memory storage (won't persist on refresh)
  console.warn(
    'localStorage and sessionStorage are not available. Using in-memory storage. Data will be lost on page refresh.'
  );
  return { storage: new MemoryStorage(), available: 'memory' };
};

/**
 * Get the storage mode (for debugging or UI warnings)
 */
let storageMode: StorageType | null = null;

export const getStorageMode = (): StorageType => {
  if (!storageMode) {
    storageMode = createSafeStorage().available;
  }
  return storageMode;
};

/**
 * Check if storage is fully persistent (localStorage available)
 */
export const hasFullStorage = (): boolean => {
  return getStorageMode() === 'local';
};

/**
 * Check if storage is limited (sessionStorage or memory only)
 */
export const hasLimitedStorage = (): boolean => {
  const mode = getStorageMode();
  return mode === 'session' || mode === 'memory';
};

// Create the default storage instance
const { storage: defaultStorage } = createSafeStorage();

/**
 * Safe setItem wrapper
 */
export const setStorageItem = (key: string, value: string): void => {
  try {
    defaultStorage.setItem(key, value);
  } catch (error) {
    console.warn(`Failed to save to storage (key: ${key}):`, error);
  }
};

/**
 * Safe getItem wrapper
 */
export const getStorageItem = (key: string): string | null => {
  try {
    return defaultStorage.getItem(key);
  } catch (error) {
    console.warn(`Failed to read from storage (key: ${key}):`, error);
    return null;
  }
};

/**
 * Safe removeItem wrapper
 */
export const removeStorageItem = (key: string): void => {
  try {
    defaultStorage.removeItem(key);
  } catch (error) {
    console.warn(`Failed to remove from storage (key: ${key}):`, error);
  }
};

/**
 * Safe clear wrapper
 */
export const clearStorage = (): void => {
  try {
    defaultStorage.clear();
  } catch (error) {
    console.warn('Failed to clear storage:', error);
  }
};

/**
 * JSON helper - safely store and retrieve objects
 */
export const setStorageJSON = (key: string, value: any): void => {
  try {
    setStorageItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn(`Failed to save JSON to storage (key: ${key}):`, error);
  }
};

export const getStorageJSON = <T = any>(key: string): T | null => {
  try {
    const item = getStorageItem(key);
    return item ? JSON.parse(item) : null;
  } catch (error) {
    console.warn(`Failed to parse JSON from storage (key: ${key}):`, error);
    return null;
  }
};
