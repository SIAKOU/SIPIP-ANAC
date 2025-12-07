import { useState, useEffect } from 'react';

/**
 * Custom hook to detect if a CSS media query matches.
 * Useful for responsive design to conditionally render or apply logic based on screen size.
 *
 * @param {string} query The media query string (e.g., '(min-width: 768px)').
 * @returns {boolean} True if the media query matches, false otherwise.
 */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) {
      // Server-side rendering or environment without matchMedia support
      return;
    }

    const mediaQueryList = window.matchMedia(query);

    const listener = (event: MediaQueryListEvent) => {
      setMatches(event.matches);
    };

    // Initial check
    setMatches(mediaQueryList.matches);

    // Add event listener for changes
    mediaQueryList.addEventListener('change', listener);

    // Clean up the event listener on component unmount
    return () => {
      mediaQueryList.removeEventListener('change', listener);
    };
  }, [query]);

  return matches;
}
