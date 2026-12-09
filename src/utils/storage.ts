/**
 * Safe Storage utility for browser iframe sandbox compatibility.
 * Prevents SecurityError / DOMException when third-party storage is restricted.
 */

const memoryFallback: Record<string, string> = {};

function isLocalStorageAvailable(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return false;
    }
    const testKey = '__ktx_test_storage__';
    window.localStorage.setItem(testKey, testKey);
    window.localStorage.removeItem(testKey);
    return true;
  } catch (e) {
    return false;
  }
}

const hasStorage = isLocalStorageAvailable();

export const safeStorage = {
  getItem<T>(key: string, defaultValue: T): T {
    try {
      const raw = hasStorage
        ? window.localStorage.getItem(key)
        : memoryFallback[key];
      if (!raw || raw === 'undefined' || raw === 'null') {
        return defaultValue;
      }
      return JSON.parse(raw) as T;
    } catch (e) {
      console.warn(`[safeStorage] Failed to read key "${key}", using default.`, e);
      return defaultValue;
    }
  },

  setItem<T>(key: string, value: T): void {
    try {
      const serialized = JSON.stringify(value);
      if (hasStorage) {
        window.localStorage.setItem(key, serialized);
      } else {
        memoryFallback[key] = serialized;
      }
    } catch (e) {
      console.warn(`[safeStorage] Failed to save key "${key}".`, e);
      try {
        memoryFallback[key] = JSON.stringify(value);
      } catch {
        // Ignore fallback serialization error
      }
    }
  },

  removeItem(key: string): void {
    try {
      if (hasStorage) {
        window.localStorage.removeItem(key);
      }
      delete memoryFallback[key];
    } catch (e) {
      delete memoryFallback[key];
    }
  },
};
