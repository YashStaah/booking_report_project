import React, { useState, useEffect } from 'react';
import { TrendingUp, PieChart, BarChart3, Download, Building2, Globe, CreditCard, Calendar, Filter, Settings } from 'lucide-react';
import { LoadingSpinner } from '../UI/LoadingSpinner';
import { OTASelect } from '../UI/OTASelect';
import { apiService } from '../../services/api';
import { properties } from '../../data/properties';
import { otas } from '../../data/otas';
import { useDataContext } from '../../contexts/DataContext';

const currencies = [
  'USD', 'GBP', 'EUR', 'INR', 'IDR', 'MYR', 'THB', 'AUD', 'NZD', 'AED', 'SGD', 'JPY', 'KRW', 'CNY', 'HKD', 'PHP'
];

const bookingTypes = [
  { id: 'ota', name: 'OTA Bookings' }
];

const dateTypes = [
  { id: 'cd', name: 'Booking Date' },
  { id: 'sd', name: 'Stay Date' }
];

export const ChannelInsights: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'ota'>('ota');
  const [data, setData] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [showTax, setShowTax] = useState(false);

  // Get data context
  const { 
    channelInsightsData, 
    isChannelInsightsPreloaded, 
    setChannelInsightsData, 
    setIsChannelInsightsPreloaded 
  } = useDataContext();

  // Get previous day's date
  const getPreviousDay = () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    return yesterday.toISOString().split('T')[0];
  };

  const [filters, setFilters] = useState({
    type: 'ota' as 'ota' | 'property',
    date_type: 'cd', // Default to Booking Date
    from_date: getPreviousDay(),
    to_date: getPreviousDay(),
    curr: ['USD'], // Force USD only
    channel_ids: otas.map(ota => ota.id), // Default to all OTAs
    property_ids: properties.map(prop => prop.id), // Default to all properties
    property_keys: [] as string[]
  });

  // Debug logging for data - removed for performance

  // Debug properties data
  useEffect(() => {
    console.log('🔍 Properties data:', {
      propertiesCount: properties.length,
      properties: properties.slice(0, 5), // Show first 5 properties
      filters: filters.property_ids
    });
  }, [properties, filters.property_ids]);

  // Auto-load data when component mounts or when pre-loaded data is available
  useEffect(() => {
    if (isChannelInsightsPreloaded && channelInsightsData) {
      // Use pre-loaded data
      console.log('✅ Using pre-loaded Channel Insights data');
      setResults(channelInsightsData.results);
      setError(channelInsightsData.error);
      setLoading(false);
      
      // Update filters to match pre-loaded data
      setFilters(prev => ({
        ...prev,
        type: channelInsightsData.type || 'ota',
        date_type: channelInsightsData.date_type || 'cd',
        from_date: channelInsightsData.from_date || getPreviousDay(),
        to_date: channelInsightsData.to_date || getPreviousDay(),
        curr: ['USD'],
        channel_ids: channelInsightsData.channel_ids || otas.map(ota => ota.id),
        property_ids: channelInsightsData.property_ids || properties.map(prop => prop.id)
      }));
      
      // Process the pre-loaded data
      const preData: any[] = Array.isArray(channelInsightsData.results)
        ? channelInsightsData.results
        : (channelInsightsData.results?.data ?? []);
      if (channelInsightsData.results?.summary) {
        setSummary(channelInsightsData.results.summary);
      }
      if (preData && preData.length > 0) {
        processChannelData(preData);
      }
    } else {
      // Auto-load data on mount
      loadChannelData();
    }
  }, [isChannelInsightsPreloaded, channelInsightsData]);

  // Auto-load data function
  const loadChannelData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const requestData: any = {
        type: filters.type,
        from_date: filters.from_date,
        to_date: filters.to_date
      };
      
      if (filters.date_type) {
        requestData.date_type = filters.date_type;
      }
      
      if (filters.curr.length > 0) {
        requestData.curr = filters.curr;
      }
      
      if (filters.type === 'ota' && filters.channel_ids.length > 0) {
        requestData.channel_ids = filters.channel_ids;
      }
      
      if (filters.type === 'property' && filters.property_ids.length > 0) {
        requestData.property_ids = filters.property_ids;
      }
      
      if (filters.type === 'pos' && filters.pos_ids.length > 0) {
        requestData.pos_ids = filters.pos_ids;
      }
      
      console.log('🚀 Auto-loading data with:', requestData);
      const response = await apiService.getChannelInsight(requestData);
      setResults(response);
      const rows: any[] = Array.isArray(response) ? response : (response?.data ?? []);
      if (response && response.summary) {
        setSummary(response.summary);
      }
      if (rows && rows.length > 0) {
        processChannelData(rows);
      } else {
        setData([]);
      }
      console.log('✅ Auto-load successful:', response);
    } catch (err) {
      console.error('❌ Auto-load failed:', err);
      setError(err instanceof Error ? err.message : 'Failed to load initial data');
    } finally {
      setLoading(false);
    }
  };

  // Process channel data to extract insights
  const processChannelData = (channelData: any[]) => {
    console.log('📊 Processing channel data:', channelData);
    
    // Extract data based on type
    let processedData: any[] = [];
    
    // Always restrict to USD at the card/table level
    processedData = channelData.filter((item: any) => (item.curr || '').toUpperCase() === 'USD');
    
    setData(processedData);
    
    // Calculate summary statistics
    const totalBookings = processedData.reduce((sum: number, item: any) => sum + (item.bkgs || item.bookings || 0), 0);
    const totalNights = processedData.reduce((sum: number, item: any) => sum + (item.n || item.nights || 0), 0);
    const totalAmount = processedData.reduce((sum: number, item: any) => sum + (item.amt || item.amount || 0), 0);
    const totalTax = processedData.reduce((sum: number, item: any) => sum + (item.tax || 0), 0);
    const averageBookingValue = totalBookings > 0 ? totalAmount / totalBookings : 0;
    
    setSummary({
      total_bookings: totalBookings,
      total_nights: totalNights,
      total_amount: totalAmount,
      total_tax: totalTax,
      average_booking_value: averageBookingValue
    });
    
    console.log('📈 Summary calculated:', {
      totalBookings,
      totalNights,
      totalAmount,
      averageBookingValue
    });
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    
    try {
      const requestData: any = {
        type: filters.type,
        from_date: filters.from_date,
        to_date: filters.to_date
      };
      
      if (filters.date_type) {
        requestData.date_type = filters.date_type;
      }
      
      if (filters.curr.length > 0) {
        requestData.curr = filters.curr;
      }
      
      if (filters.type === 'ota' && filters.channel_ids.length > 0) {
        requestData.channel_ids = filters.channel_ids;
      }
      
      if (filters.type === 'property' && filters.property_ids.length > 0) {
        requestData.property_ids = filters.property_ids;
      }
      
      if (filters.type === 'pos' && filters.pos_ids.length > 0) {
        requestData.pos_ids = filters.pos_ids;
      }
      
      if (filters.property_keys.length > 0) {
        requestData.property_keys = filters.property_keys;
      }
      
      console.log('🚀 Submitting request with:', requestData);
      const response = await apiService.getChannelInsight(requestData);
      setResults(response);
      
      // Store in context for pre-loading
      const contextData = {
        results: response,
        error: null,
        type: filters.type,
        date_type: filters.date_type,
        from_date: filters.from_date,
        to_date: filters.to_date,
        curr: filters.curr,
        channel_ids: filters.channel_ids,
        property_ids: filters.property_ids
      };
      
      setChannelInsightsData(contextData);
      setIsChannelInsightsPreloaded(true);
      
      // Process the data
      const rows: any[] = Array.isArray(response) ? response : (response?.data ?? []);
      if (response && response.summary) {
        setSummary(response.summary);
      }
      if (rows && rows.length > 0) {
        processChannelData(rows);
      } else {
        setData([]);
      }
      
      console.log('✅ Request successful:', response);
    } catch (err) {
      console.error('❌ Request failed:', err);
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  // Handle tab change
  const handleTabChange = (tab: 'ota') => {
    setActiveTab(tab);
    setFilters(prev => ({ ...prev, type: tab }));
  };

  // Handle export
  const handleExport = () => {
    if (data.length === 0) return;
    
    const csvContent = [
      ['Currency', 'Type', 'Bookings', 'Nights', 'Amount', 'Tax'],
      ...data.map((item: any) => [
        item.curr || '',
        item.type || '',
        item.bkgs || 0,
        item.n || 0,
        item.amt || 0,
        item.tax || 0
      ])
    ].map(row => row.join(',')).join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `channel-insights-${filters.type}-${filters.from_date}-${filters.to_date}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  // Render data table
  const renderDataTable = () => {
    if (loading) {
      return <LoadingSpinner />;
    }

    if (error) {
      return (
        <div className="bg-red-50 border border-red-200 rounded-xl p-6">
          <div className="flex items-center space-x-3">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center">
                <span className="text-red-600 text-sm font-medium">!</span>
              </div>
            </div>
            <div>
              <h3 className="text-red-800 font-medium">Error Loading Data</h3>
              <p className="text-red-700 text-sm mt-1">{error}</p>
            </div>
          </div>
        </div>
      );
    }

    if (data.length === 0) {
      return (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6">
          <div className="flex items-center space-x-3">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-yellow-100 rounded-full flex items-center justify-center">
                <span className="text-yellow-600 text-sm font-medium">!</span>
              </div>
            </div>
            <div>
              <h3 className="text-yellow-800 font-medium">No Data Available</h3>
              <p className="text-yellow-700 text-sm mt-1">No channel insights data found for the selected criteria.</p>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        {/* Summary Cards */}
        {summary && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Bookings</p>
                  <p className="text-2xl font-bold text-blue-600 mt-2">{summary.total_bookings.toLocaleString()}</p>
                </div>
                <Calendar className="h-8 w-8 text-blue-600" />
              </div>
            </div>
            
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Nights</p>
                  <p className="text-2xl font-bold text-blue-600 mt-2">{summary.total_nights.toLocaleString()}</p>
                </div>
                <Building2 className="h-8 w-8 text-blue-600" />
              </div>
            </div>
            
            <div 
              className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 cursor-pointer hover:shadow-md transition-shadow duration-200"
              onClick={() => setShowTax(!showTax)}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Amount</p>
                  <p className="text-2xl font-bold text-purple-600 mt-2">${summary.total_amount.toLocaleString()}</p>
                  {showTax && summary.total_tax !== undefined && (
                    <div className="mt-2 pt-2 border-t border-gray-100">
                      <p className="text-xs font-medium text-gray-500">Tax</p>
                      <p className="text-lg font-semibold text-gray-700">${summary.total_tax.toLocaleString()}</p>
                    </div>
                  )}
                </div>
                <div className="flex flex-col items-end">
                  <TrendingUp className="h-8 w-8 text-purple-600" />
                  {showTax && (
                    <p className="text-xs text-gray-500 mt-1">Click to hide</p>
                  )}
                  {!showTax && (
                    <p className="text-xs text-gray-500 mt-1">Click to show tax</p>
                  )}
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Avg Booking Value</p>
                  <p className="text-2xl font-bold text-orange-600 mt-2">${summary.average_booking_value.toLocaleString()}</p>
                </div>
                <PieChart className="h-8 w-8 text-orange-600" />
              </div>
            </div>
          </div>
        )}

        {/* OTA Insights table removed */}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-gradient-to-r from-orange-600 to-orange-800 rounded-lg p-4 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold">Channel Insights</h1>
            <p className="text-orange-100 text-xs mt-0.5">Analyze booking performance across different channels and properties</p>
          </div>
          {/* Export button removed from header */}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-gray-900 flex items-center">
            <Filter className="h-4 w-4 mr-2 text-orange-600" />
            Filters
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Tab Navigation removed - only OTA Bookings */}

          {/* Date Range */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Date Type</label>
              <select
                value={filters.date_type}
                onChange={(e) => setFilters(prev => ({ ...prev, date_type: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-200"
              >
                {dateTypes.map(type => (
                  <option key={type.id} value={type.id}>{type.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">From Date</label>
              <input
                type="date"
                value={filters.from_date}
                onChange={(e) => setFilters(prev => ({ ...prev, from_date: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-200"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">To Date</label>
              <input
                type="date"
                value={filters.to_date}
                onChange={(e) => setFilters(prev => ({ ...prev, to_date: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-200"
              />
            </div>
          </div>

          {/* Tab-Specific Filters */}
          {activeTab === 'ota' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Date Type */}
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Date Type</label>
                <select
                  value={filters.date_type}
                  onChange={(e) => setFilters(prev => ({ ...prev, date_type: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-200"
                >
                  {dateTypes.map(type => (
                    <option key={type.id} value={type.id}>{type.name}</option>
                  ))}
                </select>
              </div>

              {/* Currency filter removed */}

              {/* OTA Channels Filter */}
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">OTA Channels</label>
                <OTASelect
                  value={filters.channel_ids}
                  onChange={(values) => setFilters(prev => ({ ...prev, channel_ids: values }))}
                  placeholder="Select OTA channels..."
                />
              </div>
            </div>
          )}

          {activeTab === 'property' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Currencies */}
              <div className="relative">
                <label className="block text-sm font-medium text-gray-700 mb-3">Currencies</label>
                <CurrencySelect
                  value={filters.curr}
                  onChange={(values) => setFilters(prev => ({ ...prev, curr: values }))}
                  placeholder="Select currencies..."
                />
              </div>

              {/* Properties Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Properties ({properties.length} available)
                </label>
                <PropertySelect
                  properties={properties}
                  value={filters.property_ids}
                  onChange={(values) => setFilters(prev => ({ ...prev, property_ids: values }))}
                  placeholder="Select properties..."
                  multiple={true}
                  showSelectAll={true}
                />
              </div>
            </div>
          )}

          {/* Submit Button */}
          <div className="flex justify-end space-x-2">
            {/* Export button removed next to Apply Filters */}
            <button
              type="submit"
              disabled={loading}
              className="bg-gradient-to-r from-orange-600 to-orange-700 text-white px-4 py-2 rounded-md hover:from-orange-700 hover:to-orange-800 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 text-sm"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-3 w-3 border-2 border-white border-t-transparent"></div>
                  <span>Loading...</span>
                </>
              ) : (
                <>
                  <Settings className="h-3 w-3" />
                  <span>Apply Filters</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Data Display */}
      {renderDataTable()}
    </div>
  );
};