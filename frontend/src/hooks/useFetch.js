// Loads data from the API and tracks loading / error state.
//
//   const { data, loading, error, reload } = useFetch((signal) => menuService.getAll(signal), []);
//
// The request is cancelled if the component disappears or the dependencies change.

import { useCallback, useEffect, useRef, useState } from 'react';

export function useFetch(loader, dependencies = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [version, setVersion] = useState(0);
  const hasData = useRef(false);

  // `quiet` reloads (auto-refresh) keep showing the current data instead of a spinner.
  const reload = useCallback(({ quiet = false } = {}) => {
    if (!quiet || !hasData.current) setLoading(true);
    setVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    loader(controller.signal)
      .then((result) => {
        hasData.current = true;
        setData(result);
        setError(null);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...dependencies, version]);

  return { data, setData, loading, error, reload };
}
