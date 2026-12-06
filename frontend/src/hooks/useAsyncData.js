import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Loads data and re-loads it whenever `deps` change.
 * While a new request runs, the previous data stays available, so tables do not flash empty.
 */
export function useAsyncData(loader, deps = []) {
  const loaderRef = useRef(loader);
  useEffect(() => {
    loaderRef.current = loader;
  });

  const [reloadCount, setReloadCount] = useState(0);
  const requestKey = `${JSON.stringify(deps)}:${reloadCount}`;
  const [result, setResult] = useState({ key: null, data: null, error: null });

  useEffect(() => {
    let cancelled = false;
    loaderRef
      .current()
      .then((data) => {
        if (!cancelled) setResult({ key: requestKey, data, error: null });
      })
      .catch((error) => {
        if (!cancelled) setResult((previous) => ({ key: requestKey, data: previous.data, error }));
      });
    return () => {
      cancelled = true;
    };
  }, [requestKey]);

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);
  const loading = result.key !== requestKey;

  return { data: result.data, error: loading ? null : result.error, loading, reload };
}