import { useState, useEffect, useCallback, useRef } from 'react';

interface TabApiConfig {
  tabId: string;
  apiCall: () => Promise<any>;
  dependencies: any[];
  cacheKey: string;
  cacheDuration?: number;
  debounceDelay?: number;
  retryAttempts?: number;
  retryDelay?: number;
  skipInitialCall?: boolean;
}

interface UseTabBasedApiOptions {
  activeTab: string;
  tabConfigs: TabApiConfig[];
}

export function useTabBasedApi(options: UseTabBasedApiOptions) {
  const { activeTab, tabConfigs } = options;
  const [tabData, setTabData] = useState<Record<string, any>>({});
  const [tabLoading, setTabLoading] = useState<Record<string, boolean>>({});
  const [tabErrors, setTabErrors] = useState<Record<string, string | null>>({});
  const [tabRetryCounts, setTabRetryCounts] = useState<Record<string, number>>({});
  const [tabCacheStatus, setTabCacheStatus] = useState<Record<string, boolean>>({});
  
  const cacheRef = useRef<Map<string, { data: any; timestamp: number }>>(new Map());
  const timeoutRefs = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const abortControllers = useRef<Record<string, AbortController>>({});

  // Get the current tab configuration
  const getCurrentTabConfig = useCallback(() => {
    return tabConfigs.find(config => config.tabId === activeTab);
  }, [activeTab, tabConfigs]);

  // Check if cached data is still valid
  const getCachedData = useCallback((cacheKey: string, cacheDuration: number) => {
    const cached = cacheRef.current.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < cacheDuration) {
      return cached.data;
    }
    return null;
  }, []);

  // Cache the data
  const cacheData = useCallback((cacheKey: string, data: any) => {
    cacheRef.current.set(cacheKey, {
      data,
      timestamp: Date.now()
    });
  }, []);

  // Make API call with retry logic
  const executeApiCall = useCallback(async (config: TabApiConfig): Promise<any> => {
    const { tabId, apiCall, retryAttempts = 3, retryDelay = 1000 } = config;
    
    // Cancel previous request if it's still pending
    if (abortControllers.current[tabId]) {
      abortControllers.current[tabId].abort();
    }

    // Create new abort controller
    abortControllers.current[tabId] = new AbortController();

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

      const currentRetryCount = tabRetryCounts[tabId] || 0;
      if (isServerError && currentRetryCount < retryAttempts) {
        // Wait before retrying
        await new Promise(resolve => setTimeout(resolve, retryDelay));
        setTabRetryCounts(prev => ({ ...prev, [tabId]: currentRetryCount + 1 }));
        return executeApiCall(config);
      }
      
      throw err;
    }
  }, [tabRetryCounts]);

  // Debounced fetch function for a specific tab
  const debouncedFetch = useCallback((config: TabApiConfig) => {
    const { tabId, cacheKey, cacheDuration = 5 * 60 * 1000, debounceDelay = 300 } = config;
    
    // Clear existing timeout
    if (timeoutRefs.current[tabId]) {
      clearTimeout(timeoutRefs.current[tabId]);
    }

    // Set new timeout
    timeoutRefs.current[tabId] = setTimeout(async () => {
      try {
        setTabLoading(prev => ({ ...prev, [tabId]: true }));
        setTabErrors(prev => ({ ...prev, [tabId]: null }));

        // Check cache first
        const cachedData = getCachedData(cacheKey, cacheDuration);
        if (cachedData) {
          setTabData(prev => ({ ...prev, [tabId]: cachedData }));
          setTabCacheStatus(prev => ({ ...prev, [tabId]: true }));
          setTabLoading(prev => ({ ...prev, [tabId]: false }));
          return;
        }

        const result = await executeApiCall(config);
        setTabData(prev => ({ ...prev, [tabId]: result }));
        cacheData(cacheKey, result);
        setTabRetryCounts(prev => ({ ...prev, [tabId]: 0 })); // Reset retry count on success
        setTabCacheStatus(prev => ({ ...prev, [tabId]: false }));
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to fetch data';
        setTabErrors(prev => ({ ...prev, [tabId]: errorMessage }));
        setTabCacheStatus(prev => ({ ...prev, [tabId]: false }));
        console.error(`API call failed for tab ${tabId}:`, err);
      } finally {
        setTabLoading(prev => ({ ...prev, [tabId]: false }));
      }
    }, debounceDelay);
  }, [getCachedData, executeApiCall, cacheData]);

  // Effect to trigger API call when active tab changes
  useEffect(() => {
    const currentConfig = getCurrentTabConfig();
    if (!currentConfig) return;

    // Only fetch data for the active tab
    debouncedFetch(currentConfig);

    // Cleanup function
    return () => {
      if (timeoutRefs.current[currentConfig.tabId]) {
        clearTimeout(timeoutRefs.current[currentConfig.tabId]);
      }
      if (abortControllers.current[currentConfig.tabId]) {
        abortControllers.current[currentConfig.tabId].abort();
      }
    };
  }, [activeTab, debouncedFetch, getCurrentTabConfig]);

  // Manual refresh function for a specific tab
  const refreshTab = useCallback((tabId: string) => {
    const config = tabConfigs.find(c => c.tabId === tabId);
    if (!config) return;

    // Clear cache for this tab
    cacheRef.current.delete(config.cacheKey);
    setTabRetryCounts(prev => ({ ...prev, [tabId]: 0 }));
    setTabCacheStatus(prev => ({ ...prev, [tabId]: false }));
    
    debouncedFetch(config);
  }, [tabConfigs, debouncedFetch]);

  // Clear cache for a specific tab
  const clearTabCache = useCallback((tabId: string) => {
    const config = tabConfigs.find(c => c.tabId === tabId);
    if (config) {
      cacheRef.current.delete(config.cacheKey);
      setTabCacheStatus(prev => ({ ...prev, [tabId]: false }));
    }
  }, [tabConfigs]);

  // Clear all cache
  const clearAllCache = useCallback(() => {
    cacheRef.current.clear();
    setTabCacheStatus({});
  }, []);

  // Get current tab data
  const getCurrentTabData = useCallback(() => {
    return {
      data: tabData[activeTab] || null,
      loading: tabLoading[activeTab] || false,
      error: tabErrors[activeTab] || null,
      retryCount: tabRetryCounts[activeTab] || 0,
      isCached: tabCacheStatus[activeTab] || false,
      refresh: () => refreshTab(activeTab),
      clearCache: () => clearTabCache(activeTab)
    };
  }, [activeTab, tabData, tabLoading, tabErrors, tabRetryCounts, tabCacheStatus, refreshTab, clearTabCache]);

  return {
    // Current tab data
    ...getCurrentTabData(),
    
    // All tabs data
    tabData,
    tabLoading,
    tabErrors,
    tabRetryCounts,
    tabCacheStatus,
    
    // Utility functions
    refreshTab,
    clearTabCache,
    clearAllCache,
    
    // Check if a specific tab is loading
    isTabLoading: (tabId: string) => tabLoading[tabId] || false,
    
    // Check if a specific tab has cached data
    isTabCached: (tabId: string) => tabCacheStatus[tabId] || false,
    
    // Get data for a specific tab
    getTabData: (tabId: string) => tabData[tabId] || null
  };
} 