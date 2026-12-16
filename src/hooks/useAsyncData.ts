import { useCallback, useEffect, useRef, useState } from "react";

// eslint-disable-next-line no-unused-vars -- names document the fetcher contract
type Fetcher<T> = (signal: AbortSignal, refresh: boolean) => Promise<T>;

export function useAsyncData<T>(fetcher: Fetcher<T>) {
  const [data, setData] = useState<T>();
  const [isLoading, setLoading] = useState(true);
  const [hasError, setError] = useState(false);
  const pending = useRef<AbortController | null>(null);

  const load = useCallback(
    async (refresh: boolean) => {
      pending.current?.abort();
      const controller = new AbortController();
      pending.current = controller;
      setLoading(true);
      setError(false);
      try {
        const result = await fetcher(controller.signal, refresh);
        if (!controller.signal.aborted) setData(result);
      } catch {
        if (!controller.signal.aborted) setError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    },
    [fetcher],
  );

  useEffect(() => {
    setData(undefined);
    void load(false);
    return () => pending.current?.abort();
  }, [load]);

  return { data, isLoading, hasError, reload: () => void load(true) };
}
