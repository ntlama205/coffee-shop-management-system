// Calls `callback` every `delay` milliseconds, but only while the browser tab is visible.
// Used for auto-refreshing order lists and order tracking.

import { useEffect, useRef } from 'react';

export function useInterval(callback, delay) {
  const saved = useRef(callback);
  saved.current = callback;

  useEffect(() => {
    if (!delay) return undefined;
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') saved.current();
    }, delay);
    return () => clearInterval(id);
  }, [delay]);
}
