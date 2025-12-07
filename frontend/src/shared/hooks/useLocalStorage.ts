import { useState, useEffect } from 'react';

/**
 * Custom hook for interacting with localStorage.
 *
 * @template T The type of the stored value.
 * @param {string} key The key under which the value is stored in localStorage.
 * @param {T | (() => T)} initialValue The initial value, or a function that returns the initial value.
 * @returns {[T, (value: T | ((prev: T) => T)) => void]} A tuple containing the current value and a setter function.
 */
export function useLocalStorage<T>(key: string, initialValue: T | (() => T)) {
  // Get initial value from localStorage or use the provided initialValue
  const [value, setValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue instanceof Function ? initialValue() : initialValue;
    } catch (error) {
      console.error(`Error reading localStorage key "${key}":`, error);
      return initialValue instanceof Function ? initialValue() : initialValue;
    }
  });

  // Update localStorage when the value changes
  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error(`Error writing to localStorage key "${key}":`, error);
    }
  }, [key, value]);

  return [value, setValue] as const;
}
