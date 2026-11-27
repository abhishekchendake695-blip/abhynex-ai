import { useState, useEffect, useCallback } from 'react';

/**
 * Custom hook for syncing state with localStorage.
 * Handles SSR safety, JSON serialization, and error recovery.
 * 
 * @param key - The localStorage key to use
 * @param initialValue - The initial value (used if key doesn't exist or parsing fails)
 * @returns A tuple of [storedValue, setValue] similar to useState
 * 
 * @example
 * const [theme, setTheme] = useLocalStorage<'light' | 'dark'>('theme', 'light');
 * const [settings, setSettings] = useLocalStorage<UserSettings>('settings', defaultSettings);
 */
export function useLocalStorage<T>(
  key: string,
  initialValue: T
): [T, (value: T | ((prev: T) => T)) => void] {
  // State to store our value
  // Pass lazy initializer function to useState so logic is only executed once
  const [storedValue, setStoredValue] = useState<T>(() => {
    if (typeof window === 'undefined') {
      return initialValue;
    }

    try {
      // Get from localStorage by key
      const item = window.localStorage.getItem(key);
      // Parse stored json or if none return initialValue
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      // If error also return initialValue
      console.warn(`Error reading localStorage key "${key}":`, error);
      return initialValue;
    }
  });

  // Return a wrapped version of useState's setter function that ...
  // ... persists the new value to localStorage.
  const setValue = useCallback(
    (value: T | ((prev: T) => T)) => {
      try {
        // Allow value to be a function so we have same API as useState
        const valueToStore = value instanceof Function ? value(storedValue) : value;
        // Save state
        setStoredValue(valueToStore);
        // Save to localStorage
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(key, JSON.stringify(valueToStore));
        }
      } catch (error) {
        // A more advanced implementation would handle the error case
        console.warn(`Error setting localStorage key "${key}":`, error);
      }
    },
    [key, storedValue]
  );

  // Listen for changes to localStorage from other tabs/windows
  useEffect(() => {
    function handleStorageChange(event: StorageEvent) {
      if (event.key === key && event.newValue !== null) {
        try {
          setStoredValue(JSON.parse(event.newValue));
        } catch (error) {
          console.warn(`Error parsing localStorage change for key "${key}":`, error);
        }
      }
    }

    // Listen for storage changes from other tabs
    window.addEventListener('storage', handleStorageChange);

    // Clean up listener on unmount
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [key]);

  return [storedValue, setValue];
}

/**
 * Hook for managing multiple localStorage keys at once.
 * Useful for settings objects that need to be partially updated.
 * 
 * @param key - The localStorage key
 * @param initialValue - Initial object value
 * @returns [value, setValue, removeValue]
 * 
 * @example
 * const [settings, setSettings, clearSettings] = useLocalStorageObject('settings', {
 *   theme: 'dark',
 *   fontSize: 14,
 * });
 * 
 * // Update just theme
 * setSettings({ theme: 'light' }); // Merges with existing
 */
export function useLocalStorageObject<T extends Record<string, unknown>>(
  key: string,
  initialValue: T
): [
  T,
  (partialValue: Partial<T> | ((prev: T) => Partial<T>)) => void,
  () => void
] {
  const [storedValue, setStoredValue] = useLocalStorage<T>(key, initialValue);

  const setPartialValue = useCallback(
    (partialValue: Partial<T> | ((prev: T) => Partial<T>)) => {
      setStoredValue((prev) => {
        const updates = partialValue instanceof Function ? partialValue(prev) : partialValue;
        return { ...prev, ...updates };
      });
    },
    [setStoredValue]
  );

  const removeValue = useCallback(() => {
    setStoredValue(initialValue);
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(key);
    }
  }, [key, initialValue, setStoredValue]);

  return [storedValue, setPartialValue, removeValue];
}

/**
 * Hook for managing a localStorage key with a custom serializer/deserializer.
 * Useful for complex types like Date, Map, Set, or custom classes.
 * 
 * @param key - The localStorage key
 * @param initialValue - Initial value
 * @param serializer - Custom serialize function (value -> string)
 * @param deserializer - Custom deserialize function (string -> value)
 * @returns [value, setValue]
 * 
 * @example
 * const [dates, setDates] = useLocalStorageWithSerializer<Date[]>(
 *   'dates',
 *   [],
 *   (arr) => JSON.stringify(arr.map(d => d.toISOString())),
 *   (str) => JSON.parse(str).map((d: string) => new Date(d))
 * );
 */
export function useLocalStorageWithSerializer<T>(
  key: string,
  initialValue: T,
  serializer: (value: T) => string,
  deserializer: (value: string) => T
): [T, (value: T | ((prev: T) => T)) => void] {
  const [storedValue, setStoredValue] = useState<T>(() => {
    if (typeof window === 'undefined') {
      return initialValue;
    }

    try {
      const item = window.localStorage.getItem(key);
      return item ? deserializer(item) : initialValue;
    } catch (error) {
      console.warn(`Error reading localStorage key "${key}":`, error);
      return initialValue;
    }
  });

  const setValue = useCallback(
    (value: T | ((prev: T) => T)) => {
      try {
        const valueToStore = value instanceof Function ? value(storedValue) : value;
        setStoredValue(valueToStore);
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(key, serializer(valueToStore));
        }
      } catch (error) {
        console.warn(`Error setting localStorage key "${key}":`, error);
      }
    },
    [key, storedValue, serializer]
  );

  // Listen for changes from other tabs
  useEffect(() => {
    function handleStorageChange(event: StorageEvent) {
      if (event.key === key && event.newValue !== null) {
        try {
          setStoredValue(deserializer(event.newValue));
        } catch (error) {
          console.warn(`Error parsing localStorage change for key "${key}":`, error);
        }
      }
    }

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [key, deserializer]);

  return [storedValue, setValue];
}
