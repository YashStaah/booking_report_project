import React from 'react';
import { Bell, User, RefreshCw, AlertCircle, Database } from 'lucide-react';

interface TabStatus {
  loading: boolean;
  error: string | null;
  isCached: boolean;
  onRefresh: () => void;
  onClearCache: () => void;
}

interface HeaderProps {
  title: string;
  subtitle?: string;
  userEmail?: string;
  onLogout?: () => void;
  tabStatus?: TabStatus;
}

export const Header: React.FC<HeaderProps> = ({ title, subtitle, userEmail, onLogout, tabStatus }) => {
  // Check if this is an analytics tab (hide refresh/clear cache buttons for cleaner interface)
  const isAnalyticsTab = title.includes('Analytics') || title.includes('Growth Direct') || title.includes('Direct Booking');
  // Check if this is the dashboard tab (hide title and subtitle for cleaner interface)
  const isDashboardTab = title === 'Dashboard Overview';
  // Hide header content for Average Booking Window tab as requested
  const isAverageBookingWindowTab = title.includes('Average Booking Window');
  // Hide header content for Global Booking Summary tab as requested
  const isGlobalBookingSummaryTab = title.includes('Global Booking Summary');
  // Hide header content for Channel Insights tab as requested
  const isChannelInsightsTab = title.includes('Channel Insights');
  // Hide header for Recent Bookings tab as requested
  const isRecentBookingsTab = title.includes('Recent Bookings');
  // Hide header for Booking Filters tab as requested
  const isBookingFiltersTab = title.includes('Booking Filters');
  // Hide header for Booking Comparison tab as requested
  const isBookingComparisonTab = title.includes('Booking Comparison');
  // Hide header for Growth tab as requested
  const isGrowthTab = title.includes('Development Booking Growth Analysis');
  // Hide header for Booking Cancel tab as requested
  const isBookingCancelTab = title.includes('Booking Cancel Information');
  
  return (
    <div className="bg-white border-b border-gray-200 px-4 py-2">
      <div className="flex items-center justify-between">
        <div>
          {!(isDashboardTab || isAverageBookingWindowTab || isGlobalBookingSummaryTab || isChannelInsightsTab || isRecentBookingsTab || isBookingFiltersTab || isBookingComparisonTab || isGrowthTab || isBookingCancelTab) && (
            <>
              <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
              {subtitle && (
                <p className="text-sm text-gray-600 mt-1">{subtitle}</p>
              )}
            </>
          )}
          
          {/* Tab Status Indicators - Hide for analytics tabs */}
          {tabStatus && !isAnalyticsTab && !isGlobalBookingSummaryTab && !isChannelInsightsTab && !isRecentBookingsTab && !isBookingFiltersTab && !isBookingComparisonTab && !isGrowthTab && !isBookingCancelTab && (
            <div className="flex items-center space-x-4 mt-2">
              {tabStatus.loading && (
                <div className="flex items-center text-blue-600 text-sm">
                  <RefreshCw className="h-4 w-4 animate-spin mr-1" />
                  <span>Loading...</span>
                </div>
              )}
              
              {tabStatus.error && (
                <div className="flex items-center text-red-600 text-sm">
                  <AlertCircle className="h-4 w-4 mr-1" />
                  <span>Error: {tabStatus.error}</span>
                </div>
              )}
              
              {tabStatus.isCached && !tabStatus.loading && (
                <div className="flex items-center text-green-600 text-sm">
                  <Database className="h-4 w-4 mr-1" />
                  <span>Cached data</span>
                </div>
              )}
              
              <div className="flex items-center space-x-2">
                <button
                  onClick={tabStatus.onRefresh}
                  disabled={tabStatus.loading}
                  className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-1"
                  title="Refresh data"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>Refresh</span>
                </button>
                
                <button
                  onClick={tabStatus.onClearCache}
                  className="px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded hover:bg-gray-200 flex items-center space-x-1"
                  title="Clear cache"
                >
                  <Database className="h-3 w-3" />
                  <span>Clear Cache</span>
                </button>
              </div>
            </div>
          )}
        </div>
        
        {!(isDashboardTab || isAverageBookingWindowTab || isGlobalBookingSummaryTab || isChannelInsightsTab || isRecentBookingsTab || isBookingFiltersTab || isBookingComparisonTab || isGrowthTab || isBookingCancelTab) && (
          <div className="flex items-center space-x-4">
            <button className="relative p-2 text-gray-400 hover:text-gray-600 transition-colors">
              <Bell className="h-5 w-5" />
              <span className="absolute top-0 right-0 h-2 w-2 bg-red-500 rounded-full"></span>
            </button>
            
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                <User className="h-4 w-4 text-gray-600" />
              </div>
              {userEmail && (
                <span className="text-sm font-medium text-gray-700">{userEmail}</span>
              )}
              {onLogout && (
                <button
                  onClick={onLogout}
                  className="ml-2 px-2 py-1 text-xs bg-gray-200 rounded hover:bg-gray-300 text-gray-700"
                  title="Logout"
                >
                  Logout
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};