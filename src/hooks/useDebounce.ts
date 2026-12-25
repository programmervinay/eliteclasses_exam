import { useState, useEffect } from 'react';

/**
 * Debounce a rapidly changing value (e.g., search query inputs)
 * to prevent unnecessary filtering, re-renders, or API calls on every keystroke.
 */
export function useDebounce<T>(value: T, delayMs = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);

    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debouncedValue;
}
