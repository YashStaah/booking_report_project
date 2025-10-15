import React, { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, Calendar, Download, Clock, Building2, Globe, MapPin } from 'lucide-react';
import { LoadingSpinner } from '../UI/LoadingSpinner';
import { Pagination } from '../UI/Pagination';
import { apiService } from '../../services/api';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell } from 'recharts';

export const GrowthDirectBookingsReport: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'property' | 'country' | 'region' | 'summary'>('overview');
  
  // Filter states
  const [fromDate, setFromDate] = useState('2025-08-01');
  const [toDate, setToDate] = useState('2025-08-31');
  const [channelSelection, setChannelSelection] = useState<'275' | '134'>('275');
  
  // New: Month/Year selection for month-wise queries
  const [queryType, setQueryType] = useState<'date_range' | 'month_year'>('date_range');
  const [selectedMonth, setSelectedMonth] = useState('08');
  const [selectedYear, setSelectedYear] = useState('2025');
  
  // Data states - Separate data for each tab
  const [overviewData, setOverviewData] = useState<any>(null);
  const [propertyData, setPropertyData] = useState<any>(null);
  const [countryData, setCountryData] = useState<any>(null);
  const [regionData, setRegionData] = useState<any>(null);
  const [summaryData, setSummaryData] = useState<any>(null);
  
  // Pagination states
  const [propertyCurrentPage, setPropertyCurrentPage] = useState(1);
  const [propertyRecordsPerPage, setPropertyRecordsPerPage] = useState(10);
  const [countryCurrentPage, setCountryCurrentPage] = useState(1);
  const [countryRecordsPerPage, setCountryRecordsPerPage] = useState(10);
  const [regionCurrentPage, setRegionCurrentPage] = useState(1);
  const [regionRecordsPerPage, setRegionRecordsPerPage] = useState(10);

  // Handle tab change
  const handleTabChange = (tab: 'overview' | 'property' | 'country' | 'region' | 'summary') => {
    setActiveTab(tab);
    // Load data for the selected tab if not already loaded
    if (tab === 'overview' && !overviewData) {
      fetchGrowthOverview();
    } else if (tab === 'property' && !propertyData) {
      fetchGrowthByProperty();
    } else if (tab === 'country' && !countryData) {
      fetchGrowthByCountry();
    } else if (tab === 'region' && !regionData) {
      fetchGrowthByRegion();
    } else if (tab === 'summary' && !summaryData) {
      fetchGrowthSummary();
    }
  };

  // Fetch growth overview data
  const fetchGrowthOverview = async () => {
    setLoading(true);
    setError(null);
    try {
      console.log('🔍 Fetching growth overview data...');
      console.log('🔍 API service:', apiService);
      
      let requestData;
      if (queryType === 'month_year') {
        // Use month/year parameters
        requestData = {
          month: selectedMonth,
          year: selectedYear,
          channel_id: channelSelection
        };
        console.log('🔍 Request params (month/year):', requestData);
      } else {
        // Use date range parameters
        requestData = {
          from_date: fromDate,
          to_date: toDate,
          channel_id: channelSelection
        };
        console.log('🔍 Request params (date range):', requestData);
      }
      
      console.log('🔍 Current base URL:', window.location.hostname);
      
      const response = await apiService.getGrowthOverview(requestData);
      console.log('✅ Growth overview response:', response);
      
      if (response && response.success) {
        setOverviewData(response);
      } else {
        console.warn('⚠️ Response received but success is false:', response);
        setError('API returned unsuccessful response');
      }
    } catch (err) {
      console.error('❌ Error fetching growth overview:', err);
      console.error('❌ Error details:', {
        message: err instanceof Error ? err.message : 'Unknown error',
        stack: err instanceof Error ? err.stack : 'No stack trace',
        name: err instanceof Error ? err.name : 'Unknown error type'
      });
      setError(err instanceof Error ? err.message : 'Failed to fetch growth data');
    } finally {
      setLoading(false);
    }
  };

  // Fetch growth by property data
  const fetchGrowthByProperty = async () => {
    setLoading(true);
    setError(null);
    try {
      console.log('🔍 Fetching growth by property data...');
      
      let requestData;
      if (queryType === 'month_year') {
        // Use month/year parameters
        requestData = {
          month: selectedMonth,
          year: selectedYear,
          channel_id: channelSelection
        };
      } else {
        // Use date range parameters
        requestData = {
          from_date: fromDate,
          to_date: toDate,
          channel_id: channelSelection
        };
      }
      
      const response = await apiService.getGrowthByProperty(requestData);
      console.log('✅ Growth by property response:', response);
      setPropertyData(response);
    } catch (err) {
      console.error('❌ Error fetching growth by property:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch property data');
    } finally {
      setLoading(false);
    }
  };

  // Fetch growth by country data
  const fetchGrowthByCountry = async () => {
    setLoading(true);
    setError(null);
    try {
      console.log('🔍 Fetching growth by country data...');
      
      let requestData;
      if (queryType === 'month_year') {
        // Use month/year parameters
        requestData = {
          month: selectedMonth,
          year: selectedYear,
          channel_id: channelSelection
        };
      } else {
        // Use date range parameters
        requestData = {
          from_date: fromDate,
          to_date: toDate,
          channel_id: channelSelection
        };
      }
      
      const response = await apiService.getGrowthByCountry(requestData);
      console.log('✅ Growth by country response:', response);
      setCountryData(response);
    } catch (err) {
      console.error('❌ Error fetching growth by country:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch country data');
    } finally {
      setLoading(false);
    }
  };

  // Fetch growth by region data
  const fetchGrowthByRegion = async () => {
    setLoading(true);
    setError(null);
    try {
      console.log('🔍 Fetching growth by region data...');
      
      let requestData;
      if (queryType === 'month_year') {
        // Use month/year parameters
        requestData = {
          month: selectedMonth,
          year: selectedYear,
          channel_id: channelSelection
        };
      } else {
        // Use date range parameters
        requestData = {
          from_date: fromDate,
          to_date: toDate,
          channel_id: channelSelection
        };
      }
      
      const response = await apiService.getGrowthByRegion(requestData);
      console.log('✅ Growth by region response:', response);
      setRegionData(response);
    } catch (err) {
      console.error('❌ Error fetching growth by region:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch region data');
    } finally {
      setLoading(false);
    }
  };

  // Fetch growth summary data
  const fetchGrowthSummary = async () => {
    setLoading(true);
    setError(null);
    try {
      console.log('🔍 Fetching growth summary data...');
      
      let requestData;
      if (queryType === 'month_year') {
        // Use month/year parameters
        requestData = {
          month: selectedMonth,
          year: selectedYear,
          channel_id: channelSelection
        };
      } else {
        // Use date range parameters
        requestData = {
          from_date: fromDate,
          to_date: toDate,
          channel_id: channelSelection
        };
      }
      
      const response = await apiService.getGrowthSummary(requestData);
      console.log('✅ Growth summary response:', response);
      setSummaryData(response);
    } catch (err) {
      console.error('❌ Error fetching growth summary:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch summary data');
    } finally {
      setLoading(false);
    }
  };

  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('🚀 Form submitted, fetching overview data...');
    // Clear all data when new date range is selected
    setOverviewData(null);
    setPropertyData(null);
    setCountryData(null);
    setRegionData(null);
    setSummaryData(null);
    // Fetch data for current tab
    if (activeTab === 'overview') {
      fetchGrowthOverview();
    } else if (activeTab === 'property') {
      fetchGrowthByProperty();
    } else if (activeTab === 'country') {
      fetchGrowthByCountry();
    } else if (activeTab === 'region') {
      fetchGrowthByRegion();
    } else if (activeTab === 'summary') {
      fetchGrowthSummary();
    }
  };

  // Handle channel selection
  const handleChannelSelection = (selection: '275' | '134') => {
    setChannelSelection(selection);
  };

  // Load initial data when component mounts
  useEffect(() => {
    console.log('🚀 Component mounted, API service available:', !!apiService);
    // Don't load data automatically - wait for user to select parameters
  }, []);

  // Get current data based on active tab
  const getCurrentData = () => {
    switch (activeTab) {
      case 'overview':
        return overviewData;
      case 'property':
        return propertyData;
      case 'country':
        return countryData;
      case 'region':
        return regionData;
      case 'summary':
        return summaryData;
      default:
        return null;
    }
  };

  const currentData = getCurrentData();

  // Debug logging
  console.log('🔍 Current tab:', activeTab);
  console.log('🔍 Current data:', currentData);
  console.log('🔍 Loading state:', loading);
  console.log('🔍 Error state:', error);
  console.log('🔍 Overview data:', overviewData);
  console.log('🔍 Property data:', propertyData);
  console.log('🔍 Country data:', countryData);
  console.log('🔍 Region data:', regionData);
  console.log('🔍 Summary data:', summaryData);

  const renderGrowthOverviewTab = () => (
    <div className="space-y-6">
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <LoadingSpinner size="lg" />
        </div>
      ) : currentData && currentData.booking_engine ? (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                    <TrendingUp className="h-5 w-5 text-blue-600" />
                  </div>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Direct Bookings (Channel 275)</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {currentData.booking_engine?.growth_metrics?.current_period?.total_bookings || 0}
                  </p>
                  <p className="text-sm text-gray-500">
                    Growth: {currentData.booking_engine?.growth_metrics?.growth_metrics?.booking_growth_percent || 0}%
                  </p>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                    <BarChart3 className="h-6 w-6 text-green-600" />
                  </div>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">CRS Bookings (Channel 134)</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {currentData.crs?.growth_metrics?.current_period?.total_bookings || 0}
                  </p>
                  <p className="text-sm text-gray-500">
                    Growth: {currentData.crs?.growth_metrics?.growth_metrics?.booking_growth_percent || 0}%
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Growth Chart */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="mb-6">
              <h3 className="text-xl font-bold text-gray-900 mb-2 flex items-center">
                <Calendar className="h-6 w-6 mr-3 text-blue-600" />
                Daily Booking Comparison
              </h3>
              <p className="text-sm text-gray-600">Period: {fromDate} to {toDate}</p>
            </div>
            {currentData.daily_comparison && currentData.daily_comparison.length > 0 ? (
              <ResponsiveContainer width="100%" height={500}>
                <BarChart 
                  data={currentData.daily_comparison}
                  margin={{ top: 20, right: 30, left: 80, bottom: 50 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="date" 
                    tick={{ fontSize: 12 }}
                    interval={Math.ceil(currentData.daily_comparison.length / 10)}
                  />
                  <YAxis 
                    label={{ 
                      value: 'Bookings', 
                      angle: -90, 
                      position: 'insideLeft',
                      offset: 0,
                      style: { textAnchor: 'middle' }
                    }}
                    tick={{ fontSize: 12 }}
                    tickMargin={10}
                  />
                  <Tooltip 
                    formatter={(value, name) => {
                      if (name === 'Direct Bookings (275)') {
                        return [`${value} bookings`, 'Direct Bookings (275)'];
                      } else if (name === 'CRS Bookings (134)') {
                        return [`${value} bookings`, 'CRS Bookings (134)'];
                      }
                      return [`${value} bookings`, name];
                    }}
                    contentStyle={{ 
                      backgroundColor: 'white', 
                      border: '1px solid #ccc',
                      borderRadius: '8px',
                      padding: '8px'
                    }}
                  />
                  <Legend 
                    verticalAlign="top" 
                    height={36}
                    wrapperStyle={{ paddingBottom: '10px' }}
                  />
                  <Bar 
                    dataKey="booking_engine.bookings" 
                    fill="#3B82F6" 
                    name="Direct Bookings (275)"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar 
                    dataKey="crs.bookings" 
                    fill="#10B981" 
                    name="CRS Bookings (134)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[500px] text-gray-500">
                <div className="text-center">
                  <TrendingUp className="h-8 w-8 mx-auto mb-2" />
                  <p>No daily comparison data available</p>
                </div>
              </div>
            )}
          </div>

          {/* Raw Data */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Raw Data</h3>
            <pre className="bg-gray-50 p-4 rounded-lg overflow-x-auto text-sm">
              {JSON.stringify(currentData, null, 2)}
            </pre>
          </div>
        </>
      ) : (
        <div className="text-center py-12">
          <TrendingUp className="h-12 w-12 mx-auto text-gray-400 mb-4" />
          <p className="text-gray-500">No data available. Please check your date range and try again.</p>
          <div className="mt-4 text-sm text-gray-400">
            <p>Debug Info:</p>
            <p>Current Tab: {activeTab}</p>
            <p>Has Data: {currentData ? 'Yes' : 'No'}</p>
            <p>Loading: {loading ? 'Yes' : 'No'}</p>
            <p>Error: {error || 'None'}</p>
          </div>
        </div>
      )}
    </div>
  );

  const renderGrowthPropertyTab = () => (
    <div className="space-y-6">
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <LoadingSpinner size="lg" />
        </div>
      ) : currentData && currentData.properties ? (
        <>
          {/* Properties Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Growth Comparison by Property</h3>
            
            {/* Helpful Note */}
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
              <div className="flex items-center">
                <svg className="h-5 w-5 text-blue-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-sm text-blue-800">
                  <strong>Note:</strong> Items with missing property data are grouped under "Other Properties" for better analysis.
                </p>
              </div>
            </div>
            
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Property ID
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Property Name
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Booking Engine (275)
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      CRS (134)
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Total
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Difference
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {currentData.properties
                    .slice((propertyCurrentPage - 1) * propertyRecordsPerPage, propertyCurrentPage * propertyRecordsPerPage)
                    .map((property: any, index: number) => (
                    <tr key={property.property_id} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        <span className={`${
                          property.property_id === 'Other' 
                            ? 'bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full text-xs font-medium' 
                            : ''
                        }`}>
                          {property.property_id}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        <span className={`${
                          property.property_name === 'Other Properties' 
                            ? 'bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full text-xs font-medium' 
                            : ''
                        }`}>
                          {property.property_name}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {property.booking_engine.total_bookings}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {property.crs.total_bookings}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {property.total_bookings}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {property.booking_difference}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            
            <Pagination
              currentPage={propertyCurrentPage}
              totalPages={Math.ceil(currentData.properties.length / propertyRecordsPerPage)}
              onPageChange={setPropertyCurrentPage}
              recordsPerPage={propertyRecordsPerPage}
              totalRecords={currentData.properties.length}
              onRecordsPerPageChange={setPropertyRecordsPerPage}
              startIndex={(propertyCurrentPage - 1) * propertyRecordsPerPage + 1}
              endIndex={Math.min(propertyCurrentPage * propertyRecordsPerPage, currentData.properties.length)}
            />
          </div>
        </>
      ) : (
        <div className="text-center py-12">
          <Building2 className="h-12 w-12 mx-auto text-gray-400 mb-4" />
          <p className="text-gray-500">No property data available</p>
        </div>
      )}
    </div>
  );

  const renderGrowthCountryTab = () => (
    <div className="space-y-6">
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <LoadingSpinner size="lg" />
        </div>
      ) : currentData && currentData.countries ? (
        <>
          {/* Countries Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Growth Comparison by Country</h3>
            
            {/* Helpful Note */}
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
              <div className="flex items-center">
                <svg className="h-5 w-5 text-blue-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-sm text-blue-800">
                  <strong>Note:</strong> Items with missing country data are grouped under "Other Countries" for better analysis.
                </p>
              </div>
            </div>
            
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Country Code
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Country Name
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Booking Engine (275)
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      CRS (134)
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Total
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Difference
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {currentData.countries
                    .slice((countryCurrentPage - 1) * countryRecordsPerPage, countryCurrentPage * countryRecordsPerPage)
                    .map((country: any, index: number) => (
                    <tr key={country.country} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        <span className={`${
                          country.country === 'Other' 
                            ? 'bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full text-xs font-medium' 
                            : ''
                        }`}>
                          {country.country}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        <span className={`${
                          country.country_name === 'Other Countries' 
                            ? 'bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full text-xs font-medium' 
                            : ''
                        }`}>
                          {country.country_name}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {country.booking_engine.total_bookings}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {country.crs.total_bookings}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {country.total_bookings}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {country.booking_difference}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            
            <Pagination
              currentPage={countryCurrentPage}
              totalPages={Math.ceil(currentData.countries.length / countryRecordsPerPage)}
              onPageChange={setCountryCurrentPage}
              recordsPerPage={countryRecordsPerPage}
              totalRecords={currentData.countries.length}
              onRecordsPerPageChange={setCountryRecordsPerPage}
              startIndex={(countryCurrentPage - 1) * countryRecordsPerPage + 1}
              endIndex={Math.min(countryCurrentPage * countryRecordsPerPage, currentData.countries.length)}
            />
          </div>
        </>
      ) : (
        <div className="text-center py-12">
          <Globe className="h-12 w-12 mx-auto text-gray-400 mb-4" />
          <p className="text-gray-500">No country data available</p>
        </div>
      )}
    </div>
  );

  const renderGrowthRegionTab = () => (
    <div className="space-y-6">
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <LoadingSpinner size="lg" />
        </div>
      ) : currentData && currentData.regions ? (
        <>
          {/* Regions Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Growth Comparison by Region</h3>
            

            
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Region
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Booking Engine (275)
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      CRS (134)
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Total
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Difference
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {currentData.regions
                    .slice((regionCurrentPage - 1) * regionRecordsPerPage, regionCurrentPage * regionRecordsPerPage)
                    .map((region: any, index: number) => {
                      // Transform "Unknown" regions to "Other" to match backend logic
                      const displayRegion = region.region === 'Unknown' ? 'Other' : region.region;
                      
                      return (
                    <tr key={region.region} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        <span className={`${
                              displayRegion === 'Other' 
                            ? 'bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full text-xs font-medium' 
                            : ''
                        }`}>
                              {displayRegion}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {region.booking_engine.total_bookings}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {region.crs.total_bookings}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {region.total_bookings}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {region.booking_difference}
                      </td>
                    </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
            
            <Pagination
              currentPage={regionCurrentPage}
              totalPages={Math.ceil(currentData.regions.length / regionRecordsPerPage)}
              onPageChange={setRegionCurrentPage}
              recordsPerPage={regionRecordsPerPage}
              totalRecords={currentData.regions.length}
              onRecordsPerPageChange={setRegionRecordsPerPage}
              startIndex={(regionCurrentPage - 1) * regionRecordsPerPage + 1}
              endIndex={Math.min(regionCurrentPage * regionRecordsPerPage, currentData.regions.length)}
            />
          </div>
        </>
      ) : (
        <div className="text-center py-12">
          <MapPin className="h-12 w-12 mx-auto text-gray-400 mb-4" />
          <p className="text-gray-500">No region data available</p>
        </div>
      )}
    </div>
  );

  const renderGrowthSummaryTab = () => (
    <div className="space-y-6">
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <LoadingSpinner size="lg" />
        </div>
      ) : currentData && currentData.current_period ? (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                    <TrendingUp className="h-5 w-5 text-blue-600" />
                  </div>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Bookings</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {currentData.current_period.total_bookings}
                  </p>
                  <p className="text-sm text-gray-500">
                    Current Period
                  </p>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                    <BarChart3 className="h-6 w-6 text-green-600" />
                  </div>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Direct Bookings</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {currentData.current_period.booking_engine.bookings}
                  </p>
                  <p className="text-sm text-gray-500">
                    {currentData.current_period.booking_engine.market_share}% market share
                  </p>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                    <Clock className="h-5 w-5 text-purple-600" />
                  </div>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">CRS Bookings</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {currentData.current_period.crs.bookings}
                  </p>
                  <p className="text-sm text-gray-500">
                    {currentData.current_period.crs.market_share}% market share
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Growth Comparison Chart */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Growth Comparison</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-semibold text-gray-900 mb-2">Direct Bookings (Channel 275)</h4>
                <p className="text-2xl font-bold text-blue-600">
                  {currentData.current_period.booking_engine.growth_percent}%
                </p>
                <p className="text-sm text-gray-600">Growth vs previous period</p>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-semibold text-gray-900 mb-2">CRS Bookings (Channel 134)</h4>
                <p className="text-2xl font-bold text-purple-600">
                  {currentData.current_period.crs.growth_percent}%
                </p>
                <p className="text-sm text-gray-600">Growth vs previous period</p>
              </div>
            </div>
          </div>

          {/* Raw Data */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Raw Data</h3>
            <pre className="bg-gray-50 p-4 rounded-lg overflow-x-auto text-sm">
              {JSON.stringify(currentData, null, 2)}
            </pre>
          </div>
        </>
      ) : (
        <div className="text-center py-12">
          <TrendingUp className="h-12 w-12 mx-auto text-gray-400 mb-4" />
          <p className="text-gray-500">No summary data available</p>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="bg-gradient-to-r from-purple-600 to-purple-800 rounded-xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold mb-2 flex items-center">
              <TrendingUp className="h-6 w-6 mr-3" />
              Growth Direct Bookings vs CRS Report
            </h2>
            <p className="text-purple-100 text-sm">
              Compare direct booking engine performance with CRS channel performance
            </p>
          </div>
        </div>
      </div>

      {/* Filters Section */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Query Type Selection */}
          <div className="flex items-center space-x-4 mb-4">
            <label className="text-sm font-medium text-gray-700">Query Type:</label>
            <div className="flex space-x-2">
              <label className="flex items-center">
                <input
                  type="radio"
                  value="date_range"
                  checked={queryType === 'date_range'}
                  onChange={(e) => setQueryType(e.target.value as 'date_range' | 'month_year')}
                  className="mr-2"
                />
                Date Range
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  value="month_year"
                  checked={queryType === 'month_year'}
                  onChange={(e) => setQueryType(e.target.value as 'date_range' | 'month_year')}
                  className="mr-2"
                />
                Month/Year
              </label>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {queryType === 'date_range' ? (
              <>
            <div>
              <label htmlFor="fromDate" className="block text-sm font-medium text-gray-700 mb-2">
                From Date
              </label>
              <input
                type="date"
                id="fromDate"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-purple-500 focus:border-purple-500"
              />
            </div>
            
            <div>
              <label htmlFor="toDate" className="block text-sm font-medium text-gray-700 mb-2">
                To Date
              </label>
              <input
                type="date"
                id="toDate"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-purple-500 focus:border-purple-500"
              />
            </div>
              </>
            ) : (
              <>
                <div>
                  <label htmlFor="selectedMonth" className="block text-sm font-medium text-gray-700 mb-2">
                    Month
                  </label>
                  <select
                    id="selectedMonth"
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-purple-500 focus:border-purple-500"
                  >
                    <option value="01">January</option>
                    <option value="02">February</option>
                    <option value="03">March</option>
                    <option value="04">April</option>
                    <option value="05">May</option>
                    <option value="06">June</option>
                    <option value="07">July</option>
                    <option value="08">August</option>
                    <option value="09">September</option>
                    <option value="10">October</option>
                    <option value="11">November</option>
                    <option value="12">December</option>
                  </select>
                </div>
                
                <div>
                  <label htmlFor="selectedYear" className="block text-sm font-medium text-gray-700 mb-2">
                    Year
                  </label>
                  <select
                    id="selectedYear"
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-purple-500 focus:border-purple-500"
                  >
                    <option value="2023">2023</option>
                    <option value="2024">2024</option>
                    <option value="2025">2025</option>
                    <option value="2026">2026</option>
                  </select>
                </div>
              </>
            )}
            
            <div>
              <label htmlFor="channelSelection" className="block text-sm font-medium text-gray-700 mb-2">
                Channel Type
              </label>
              <select
                id="channelSelection"
                value={channelSelection}
                onChange={(e) => handleChannelSelection(e.target.value as '275' | '134')}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-purple-500 focus:border-purple-500"
              >
                <option value="275">Booking Engine (275)</option>
                <option value="134">CRS (134)</option>
              </select>
            </div>
          </div>
          
          <div className="flex justify-end space-x-3">
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-purple-600 border border-transparent rounded-md hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500"
            >
              <TrendingUp className="h-4 w-4 inline mr-2" />
              Generate Growth Report
            </button>
          </div>
        </form>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Error</h3>
              <div className="mt-2 text-sm text-red-700">{error}</div>
            </div>
          </div>
        </div>
      )}

      {/* Tab Navigation */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8 px-6">
            <button
              onClick={() => handleTabChange('overview')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'overview'
                  ? 'border-purple-500 text-purple-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <TrendingUp className="h-5 w-5 inline mr-2" />
              Overview
            </button>
            <button
              onClick={() => handleTabChange('property')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'property'
                  ? 'border-purple-500 text-purple-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <Building2 className="h-5 w-5 inline mr-2" />
              By Property
            </button>
            <button
              onClick={() => handleTabChange('country')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'country'
                  ? 'border-purple-500 text-purple-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <Globe className="h-5 w-5 inline mr-2" />
              By Country
            </button>
            <button
              onClick={() => handleTabChange('region')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'region'
                  ? 'border-purple-500 text-purple-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <MapPin className="h-5 w-5 inline mr-2" />
              By Region
            </button>
            <button
              onClick={() => handleTabChange('summary')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'summary'
                  ? 'border-purple-500 text-purple-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <BarChart3 className="h-5 w-5 inline mr-2" />
              Summary
            </button>
          </nav>
        </div>
        
        <div className="p-6">
          {activeTab === 'overview' && renderGrowthOverviewTab()}
          {activeTab === 'property' && renderGrowthPropertyTab()}
          {activeTab === 'country' && renderGrowthCountryTab()}
          {activeTab === 'region' && renderGrowthRegionTab()}
          {activeTab === 'summary' && renderGrowthSummaryTab()}
        </div>
      </div>
    </div>
  );
}; 