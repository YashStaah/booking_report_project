import { useState, useEffect, useRef, useCallback } from 'react';

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  error?: string;
}

interface UseApiWithCacheOptions {
  cacheKey: string;
  cacheDuration?: number; // in milliseconds, default 5 minutes
  debounceDelay?: number; // in milliseconds, default 300ms
  retryAttempts?: number; // default 3
  retryDelay?: number; // in milliseconds, default 1000ms
  skipInitialCall?: boolean; // default false
}

export function useApiWithCache<T>(
  apiCall: () => Promise<T>,
  dependencies: any[],
  options: UseApiWithCacheOptions
) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  
  const cacheRef = useRef<Map<string, CacheEntry<T>>>(new Map());
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>();
  const abortControllerRef = useRef<AbortController | null>(null);

  const {
    cacheKey,
    cacheDuration = 5 * 60 * 1000, // 5 minutes
    debounceDelay = 300,
    retryAttempts = 3,
    retryDelay = 1000,
    skipInitialCall = false
  } = options;

  // Check if cached data is still valid
  const getCachedData = useCallback((): T | null => {
    const cached = cacheRef.current.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < cacheDuration) {
      return cached.data;
    }
    return null;
  }, [cacheKey, cacheDuration]);

  // Cache the data
  const cacheData = useCallback((data: T) => {
    cacheRef.current.set(cacheKey, {
      data,
      timestamp: Date.now()
    });
  }, [cacheKey]);

  // Cache the error
  const cacheError = useCallback((error: string) => {
    cacheRef.current.set(cacheKey, {
      data: null as T,
      timestamp: Date.now(),
      error
    });
  }, [cacheKey]);

  // Make API call with retry logic
  const executeApiCall = useCallback(async (): Promise<T> => {
    // Cancel previous request if it's still pending
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Create new abort controller
    abortControllerRef.current = new AbortController();

    try {
      const result = await apiCall();
      return result;
    } catch (err) {
      // Check if it's a 500 error or network error
      const isServerError = err instanceof Error && (
        err.message.includes('500') || 
        err.message.includes('Internal Server Error') ||
        err.message.includes('API Error: 500')
      );

      if (isServerError && retryCount < retryAttempts) {
        // Wait before retrying
        await new Promise(resolve => setTimeout(resolve, retryDelay));
        setRetryCount(prev => prev + 1);
        return executeApiCall();
      }
      
      throw err;
    }
  }, [apiCall, retryCount, retryAttempts, retryDelay]);

  // Debounced fetch function
  const debouncedFetch = useCallback(() => {
    // Clear existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Set new timeout
    timeoutRef.current = setTimeout(async () => {
      try {
        setLoading(true);
        setError(null);

        // Check cache first
        const cachedData = getCachedData();
        if (cachedData) {
          setData(cachedData);
          setLoading(false);
          return;
        }

        const result = await executeApiCall();
        setData(result);
        cacheData(result);
        setRetryCount(0); // Reset retry count on success
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to fetch data';
        setError(errorMessage);
        cacheError(errorMessage);
        console.error('API call failed:', err);
      } finally {
        setLoading(false);
      }
    }, debounceDelay);
  }, [getCachedData, executeApiCall, cacheData, cacheError, debounceDelay]);

  // Effect to trigger API call when dependencies change
  useEffect(() => {
    if (skipInitialCall) return;
    
    debouncedFetch();

    // Cleanup function
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, dependencies);

  // Manual refresh function
  const refresh = useCallback(() => {
    // Clear cache for this key
    cacheRef.current.delete(cacheKey);
    setRetryCount(0);
    debouncedFetch();
  }, [cacheKey, debouncedFetch]);

  // Clear cache function
  const clearCache = useCallback(() => {
    cacheRef.current.delete(cacheKey);
  }, [cacheKey]);

  // Clear all cache
  const clearAllCache = useCallback(() => {
    cacheRef.current.clear();
  }, []);

  return {
    data,
    loading,
    error,
    retryCount,
    refresh,
    clearCache,
    clearAllCache,
    isCached: getCachedData() !== null
  };
} 