import React, { useState, useCallback } from 'react';
import { HorizontalTabs } from './components/Layout/HorizontalTabs';
import { Header } from './components/Layout/Header';
import { DashboardSummary } from './components/Dashboard/DashboardSummary';
import { RecentBookings } from './components/Bookings/RecentBookings';
import { BookingFilters } from './components/Filters/BookingFilters';
import { ChannelInsights } from './components/Insights/ChannelInsights';
import { GlobalBookingSummary } from './components/Bookings/GlobalBookingSummary';
import AverageBookingWindowReport from './components/Analytics/AverageBookingWindowReport';
import { GrowthDirectBookingsReport } from './components/Analytics/GrowthDirectBookingsReport';
import { BookingCancelReport } from './components/Analytics/BookingCancelReport';
import { BookingComparisonReport } from './components/Analytics/BookingComparisonReport';
import { GrowthReport } from './components/Analytics/GrowthReport';
import DevelopmentBookingReport from './components/Analytics/DevelopmentBookingReport';


import { Login } from './Login';
import { DataProvider } from './contexts/DataContext';
import { useTabBasedApi } from './hooks/useTabBasedApi';
import { apiService } from './services/api';

function App() {
  const [activeTab, setActiveTab] = useState(() => {
    // Check URL parameters for tab selection
    const urlParams = new URLSearchParams(window.location.search);
    const tabParam = urlParams.get('tab');
    
    if (tabParam === 'average-booking-window') {
      return 'analytics-report';
    } else if (tabParam === 'growth-direct-bookings') {
      return 'growth-direct-bookings';
    } else if (tabParam && ['dashboard', 'bookings', 'filters', 'insights', 'global-booking-summary', 'analytics-report'].includes(tabParam)) {
      return tabParam;
    }
    
    return 'dashboard';
  });
  const [userEmail, setUserEmail] = useState(() => localStorage.getItem('userEmail') || '');

  // Tab-based API configuration
  const tabConfigs = [
    {
      tabId: 'dashboard',
      apiCall: async () => {
        // Dashboard doesn't need initial API call - it's handled by the component
        return null;
      },
      dependencies: [],
      cacheKey: 'dashboard-tab',
      cacheDuration: 2 * 60 * 1000,
      debounceDelay: 500,
      skipInitialCall: true
    },
    {
      tabId: 'bookings',
      apiCall: async () => {
        // RecentBookings will handle its own API calls
        return null;
      },
      dependencies: [],
      cacheKey: 'bookings-tab',
      cacheDuration: 3 * 60 * 1000,
      debounceDelay: 400,
      skipInitialCall: true
    },
    {
      tabId: 'global-booking-summary',
      apiCall: async () => {
        // GlobalBookingSummary will handle its own API calls
        return null;
      },
      dependencies: [],
      cacheKey: 'global-booking-tab',
      cacheDuration: 5 * 60 * 1000,
      debounceDelay: 500,
      skipInitialCall: true
    },

    {
      tabId: 'analytics-report',
      apiCall: async () => {
        // AverageBookingWindowReport will handle its own API calls
        return null;
      },
      dependencies: [],
      cacheKey: 'analytics-tab',
      cacheDuration: 10 * 60 * 1000,
      debounceDelay: 600,
      skipInitialCall: true
    },
    {
      tabId: 'booking-comparison',
      apiCall: async () => {
        // BookingComparisonReport will handle its own API calls
        return null;
      },
      dependencies: [],
      cacheKey: 'booking-comparison-tab',
      cacheDuration: 10 * 60 * 1000,
      debounceDelay: 600,
      skipInitialCall: true
    },
    {
      tabId: 'growth',
      apiCall: async () => {
        // GrowthReport will handle its own API calls
        return null;
      },
      dependencies: [],
      cacheKey: 'growth-tab',
      cacheDuration: 10 * 60 * 1000,
      debounceDelay: 600,
      skipInitialCall: true
    },
    {
      tabId: 'booking-cancel-info',
      apiCall: async () => {
        // BookingCancelInfo will handle its own API calls
        return null;
      },
      dependencies: [],
      cacheKey: 'booking-cancel-info-tab',
      cacheDuration: 10 * 60 * 1000,
      debounceDelay: 600,
      skipInitialCall: true
    },

    {
      tabId: 'growth-direct-bookings',
      apiCall: async () => {
        // GrowthDirectBookingsReport will handle its own API calls
        return null;
      },
      dependencies: [],
      cacheKey: 'growth-tab',
      cacheDuration: 10 * 60 * 1000,
      debounceDelay: 600,
      skipInitialCall: true
    },
    {
      tabId: 'filters',
      apiCall: async () => {
        // BookingFilters will handle its own API calls
        return null;
      },
      dependencies: [],
      cacheKey: 'filters-tab',
      cacheDuration: 3 * 60 * 1000,
      debounceDelay: 400,
      skipInitialCall: true
    },
    {
      tabId: 'insights',
      apiCall: async () => {
        // ChannelInsights will handle its own API calls
        return null;
      },
      dependencies: [],
      cacheKey: 'insights-tab',
      cacheDuration: 5 * 60 * 1000,
      debounceDelay: 500,
      skipInitialCall: true
    }
  ];

  // Use tab-based API management
  const {
    data: currentTabData,
    loading: currentTabLoading,
    error: currentTabError,
    isCached: currentTabCached,
    refreshTab,
    clearTabCache,
    clearAllCache
  } = useTabBasedApi({
    activeTab,
    tabConfigs
  });

  const handleLogin = useCallback((email: string) => {
    setUserEmail(email);
    localStorage.setItem('userEmail', email);
  }, []);

  const handleLogout = useCallback(() => {
    setUserEmail('');
    localStorage.removeItem('userEmail');
    // Clear all tab caches on logout
    clearAllCache();
  }, [clearAllCache]);

  const handleTabChange = useCallback((newTab: string) => {
    console.log(`🔄 Switching from tab '${activeTab}' to '${newTab}'`);
    console.log(`📊 Previous tab '${activeTab}' API calls will be stopped`);
    console.log(`🎯 New tab '${newTab}' will only make its own API calls`);
    
    // Clear cache for the previous tab if needed
    if (activeTab !== newTab) {
      clearTabCache(activeTab);
      console.log(`🧹 Cleared cache for tab '${activeTab}'`);
    }
    
    setActiveTab(newTab);
    
    // Log what will happen for the new tab
    const newTabConfig = tabConfigs.find(config => config.tabId === newTab);
    if (newTabConfig) {
      console.log(`✅ Tab '${newTab}' configured with:`, {
        cacheDuration: `${newTabConfig.cacheDuration / 1000}s`,
        debounceDelay: `${newTabConfig.debounceDelay}ms`,
        skipInitialCall: newTabConfig.skipInitialCall
      });
    }
  }, [activeTab, clearTabCache, tabConfigs]);





  if (!userEmail) {
    return <Login onLogin={handleLogin} />;
  }

  const getTabContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardSummary />;

      case 'analytics-report':
        return <AverageBookingWindowReport />;
      case 'booking-comparison':
        return <BookingComparisonReport />;
      case 'growth':
        return <DevelopmentBookingReport />;

      case 'booking-cancel-info':
        return <BookingCancelReport />;

      case 'growth-direct-bookings':
        return <GrowthDirectBookingsReport />;
      case 'bookings':
        return <RecentBookings />;
      case 'filters':
        return <BookingFilters />;
      case 'insights':
        return <ChannelInsights />;
      case 'global-booking-summary':
        return <GlobalBookingSummary />;
      default:
        return <DashboardSummary />;
    }
  };

  const getTabTitle = () => {
    switch (activeTab) {
      case 'dashboard':
        return 'Dashboard Overview';

      case 'analytics-report':
        return 'Average Booking Window Analytics Report';
      case 'booking-comparison':
        return 'Booking Comparison CRS vs Booking Engine';
      case 'growth':
        return 'Development Booking Growth Analysis';

      case 'booking-cancel-info':
        return 'Booking Cancel Information';

      case 'growth-direct-bookings':
        return 'Growth Direct Bookings vs CRS Report';
      case 'bookings':
        return 'Recent Bookings';
      case 'filters':
        return 'Booking Filters';
      case 'insights':
        return 'Channel Insights';
      case 'global-booking-summary':
        return 'Global Booking Summary';
      default:
        return 'Dashboard';
    }
  };

  const getTabSubtitle = () => {
    switch (activeTab) {
      case 'dashboard':
        return 'Monitor your property booking performance and key metrics';

      case 'analytics-report':
        return 'Advanced analytics and reporting tools for booking window analysis';
      case 'booking-comparison':
        return 'Compare CRS vs Booking Engine performance and trends';
      case 'growth':
        return 'Development booking analysis with confirmed vs unconfirmed insights';

      case 'booking-cancel-info':
        return 'Detailed analysis and insights into cancelled booking patterns and reasons';

      case 'growth-direct-bookings':
        return 'Compare direct booking engine vs CRS channel performance';
      case 'bookings':
        return 'View and analyze the most recent booking transactions';
      case 'filters':
        return 'Search and filter bookings with advanced criteria';
      case 'insights':
        return 'Analyze channel performance and booking trends';
      case 'global-booking-summary':
        return 'Last 100 bookings filtered by date and type across all properties';
      default:
        return 'Property booking management system';
    }
  };

  return (
    <DataProvider>
      <div className="min-h-screen bg-gray-50">
        <HorizontalTabs activeTab={activeTab} onTabChange={handleTabChange} />
        
        <Header 
          title={getTabTitle()} 
          subtitle={getTabSubtitle()} 
          userEmail={userEmail} 
          onLogout={handleLogout}
          tabStatus={activeTab === 'dashboard' ? undefined : {
            loading: currentTabLoading,
            error: currentTabError,
            isCached: currentTabCached,
            onRefresh: () => refreshTab(activeTab),
            onClearCache: () => clearTabCache(activeTab)
          }}
        />
        
        <main className="p-4">
          {getTabContent()}
        </main>
      </div>
    </DataProvider>
  );
}

export default App;