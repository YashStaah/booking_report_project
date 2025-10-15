import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { BarChart3, TrendingUp, RefreshCw, Calendar, Building2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { apiService } from '../../services/api';
import { LoadingSpinner } from '../UI/LoadingSpinner';

interface ComparisonData {
  date?: string;
  channel: string;
  totalBookings: number;
  confirmedBookings: number;
  totalBookings275?: number;
  confirmedBookings275?: number;
  color: string;
}

interface RegionWiseComparisonData {
  region: string;
  totalBookings: number;
  confirmedBookings: number;
  totalBookings275: number;
  confirmedBookings275: number;
  color: string;
}

const BookingComparisonReport: React.FC = () => {
  // Analysis type state
  const [analysisType, setAnalysisType] = useState<'day-wise' | 'month-wise' | 'region-wise'>('day-wise');
  
  // Date range state for day-wise
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  
  // Month/Year state for month-wise
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [selectedMonths, setSelectedMonths] = useState<string[]>(['august', 'september']);
  const [showMonthDropdown, setShowMonthDropdown] = useState<boolean>(false);

  // Ref for dropdown
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowMonthDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Data state
  const [comparisonData, setComparisonData] = useState<any>(null);
  const [regionWiseData, setRegionWiseData] = useState<RegionWiseComparisonData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [regionWiseLoading, setRegionWiseLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [regionWiseError, setRegionWiseError] = useState<string | null>(null);

  // Date utility functions
  const setToToday = useCallback(() => {
    const today = new Date().toISOString().split('T')[0];
    setToDate(today);
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    setFromDate(weekAgo.toISOString().split('T')[0]);
  }, []);

  const setToYesterday = useCallback(() => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];
    setToDate(yesterdayStr);
    
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 8);
    setFromDate(weekAgo.toISOString().split('T')[0]);
  }, []);

  // Convert date from YYYY-MM-DD to DD-MM-YYYY for backend
  const convertDateForBackend = useCallback((dateStr: string): string => {
    const [year, month, day] = dateStr.split('-');
    return `${day}-${month}-${year}`;
  }, []);

  // Fetch day-wise comparison data
  const fetchDayWiseComparison = useCallback(async () => {
    if (!fromDate || !toDate) {
      setError('Please select both from and to dates');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await apiService.post('/api/crs-vs-booking-engine/day-wise', {
        from_date: convertDateForBackend(fromDate),
        to_date: convertDateForBackend(toDate)
      });

      if (response.success && response.data) {
        setComparisonData(response.data);
      } else {
        setError('Failed to fetch day-wise comparison data');
      }
    } catch (error) {
      console.error('Error fetching day-wise comparison:', error);
      setError('Failed to fetch day-wise comparison data');
    } finally {
      setIsLoading(false);
    }
  }, [fromDate, toDate, convertDateForBackend]);

  // Fetch month-wise comparison data
  const fetchMonthWiseComparison = useCallback(async () => {
    if (!selectedYear || selectedMonths.length === 0) {
      setError('Please select year and months');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await apiService.post('/api/crs-vs-booking-engine/month-wise', {
        year: selectedYear,
        months: selectedMonths
      });

      if (response.success && response.data) {
        setComparisonData(response.data);
      } else {
        setError('Failed to fetch month-wise comparison data');
      }
    } catch (error) {
      console.error('Error fetching month-wise comparison:', error);
      setError('Failed to fetch month-wise comparison data');
    } finally {
      setIsLoading(false);
    }
  }, [selectedYear, selectedMonths]);

  // Fetch region-wise comparison data
  const fetchRegionWiseComparison = useCallback(async () => {
    if (!fromDate || !toDate) {
      setRegionWiseError('Please select both from and to dates');
      return;
    }

    setRegionWiseLoading(true);
    setRegionWiseError(null);

    try {
      const response = await apiService.post('/api/crs-vs-booking-engine/region-wise', {
        from_date: convertDateForBackend(fromDate),
        to_date: convertDateForBackend(toDate)
      });

      console.log('📊 Region-wise API Response:', response);

      if (response.success && response.data && response.data.regions) {
        // Transform the response data to match our interface
        // The backend returns: { "APAC": { "134": {...}, "275": {...} }, ... }
        // We need to flatten this to show comparison data per region
        const transformedData: RegionWiseComparisonData[] = Object.entries(response.data.regions).map(([regionName, regionData]: [string, any], index: number) => {
          const colors = ['#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#8dd1e1'];
          const crsData = regionData['134'] || { total_bookings: 0, confirmed_bookings: 0 };
          const beData = regionData['275'] || { total_bookings: 0, confirmed_bookings: 0 };
          
          return {
            region: regionName,
            totalBookings: crsData.total_bookings,
            confirmedBookings: crsData.confirmed_bookings,
            totalBookings275: beData.total_bookings,
            confirmedBookings275: beData.confirmed_bookings,
            color: colors[index % colors.length]
          };
        });
        
        console.log('📊 Transformed region comparison data:', transformedData);
        setRegionWiseData(transformedData);
        setRegionWiseError(null);
      } else {
        console.error('❌ Invalid response structure:', response);
        setRegionWiseError('Invalid response from server');
      }
      
    } catch (error) {
      console.error('❌ Error fetching region-wise comparison:', error);
      setRegionWiseError('Failed to fetch region-wise comparison data');
    } finally {
      setRegionWiseLoading(false);
    }
  }, [fromDate, toDate]);

    // Prepare chart data
  const chartData = useMemo(() => {
    if (!comparisonData) return [];

    if (analysisType === 'day-wise' && comparisonData.daily_data) {
      // For day-wise, create data for each individual date with both channels
      const allDates = Object.keys(comparisonData.daily_data).sort();
      const chartDataArray: ComparisonData[] = [];
      
      allDates.forEach(date => {
        const dayData = comparisonData.daily_data[date];
        const formattedDate = `${date.slice(6, 8)}-${date.slice(4, 6)}-${date.slice(0, 4)}`;
        
        // Create one data point per date with both channels
        chartDataArray.push({
          date: formattedDate,
          channel: 'Central Reservation System (134)',
          totalBookings: dayData['134']?.total_bookings || 0,
          confirmedBookings: dayData['134']?.confirmed_bookings || 0,
          totalBookings275: dayData['275']?.total_bookings || 0,
          confirmedBookings275: dayData['275']?.confirmed_bookings || 0,
          color: '#8884d8'
        });
      });
      
      return chartDataArray;
    } else if (analysisType === 'month-wise' && comparisonData.monthly_data) {
      // For month-wise, create data for each individual month
      const chartDataArray: ComparisonData[] = [];
      
      selectedMonths.forEach(month => {
        const monthData = comparisonData.monthly_data[month];
        if (monthData) {
          // Create one data point per month with both channels
          chartDataArray.push({
            date: month.charAt(0).toUpperCase() + month.slice(1),
            channel: 'Central Reservation System (134)',
            totalBookings: monthData['134']?.total_bookings || 0,
            confirmedBookings: monthData['134']?.confirmed_bookings || 0,
            totalBookings275: monthData['275']?.total_bookings || 0,
            confirmedBookings275: monthData['275']?.confirmed_bookings || 0,
            color: '#8884d8'
        });
        }
      });
      
      return chartDataArray;
    }

    return [];
  }, [comparisonData, analysisType, selectedMonths]);

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">

        {/* Analysis Type Selection */}
        <div className="bg-white rounded-lg shadow-sm p-4 mb-4">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Analysis Type</h2>
          <div className="flex space-x-3">
            <button
              onClick={() => setAnalysisType('day-wise')}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                analysisType === 'day-wise'
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Day Wise
            </button>
            <button
              onClick={() => setAnalysisType('month-wise')}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                analysisType === 'month-wise'
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Month Wise
            </button>
            <button
              onClick={() => setAnalysisType('region-wise')}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                analysisType === 'region-wise'
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Region Wise
            </button>
          </div>
        </div>

        {/* Form Controls */}
        <div className="bg-white rounded-lg shadow-sm p-4 mb-4">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">
            {analysisType === 'day-wise' ? 'Date Range' : analysisType === 'month-wise' ? 'Month/Year' : 'Date Range'}
          </h2>
          {analysisType === 'region-wise' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">From Date</label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-purple-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">To Date</label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-purple-500"
                />
              </div>
            </div>
          ) : analysisType === 'day-wise' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  From Date
                </label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  max={toDate}
                  className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-purple-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  To Date
                </label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  min={fromDate}
                  className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-purple-500"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Year
                </label>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-purple-500"
                >
                  {[2023, 2024, 2025, 2026].map(year => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Months
                </label>
                <div className="relative" ref={dropdownRef}>
                  <button
                    type="button"
                    onClick={() => setShowMonthDropdown(!showMonthDropdown)}
                    className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-purple-500 bg-white text-left flex justify-between items-center"
                  >
                    <span>
                      {selectedMonths.length === 0 
                        ? 'Select months...' 
                        : selectedMonths.map(m => m.charAt(0).toUpperCase() + m.slice(1)).join(', ')
                      }
                    </span>
                    <svg className="w-3 h-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  
                  {showMonthDropdown && (
                    <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-48 overflow-y-auto">
                      {['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'].map(month => (
                        <label key={month} className="flex items-center px-2 py-1 hover:bg-gray-100 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedMonths.includes(month)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedMonths([...selectedMonths, month]);
                              } else {
                                setSelectedMonths(selectedMonths.filter(m => m !== month));
                              }
                            }}
                            className="w-3 h-3 rounded border-gray-300 text-purple-600 focus:ring-purple-500 mr-1.5"
                          />
                          <span className="text-xs text-gray-700">{month.charAt(0).toUpperCase() + month.slice(1)}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="mt-3 flex items-center gap-3">
            <button
              onClick={
                analysisType === 'day-wise' ? fetchDayWiseComparison : 
                analysisType === 'month-wise' ? fetchMonthWiseComparison : 
                fetchRegionWiseComparison
              }
              disabled={isLoading || regionWiseLoading || 
                (analysisType === 'day-wise' && (!fromDate || !toDate)) ||
                (analysisType === 'month-wise' && (!selectedYear || selectedMonths.length === 0)) ||
                (analysisType === 'region-wise' && (!fromDate || !toDate))
              }
              className="bg-purple-600 text-white px-3 py-1.5 rounded-md hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 text-sm"
            >
              {(isLoading || regionWiseLoading) ? <LoadingSpinner size="sm" /> : <RefreshCw className="w-3 h-3" />}
              {(isLoading || regionWiseLoading) ? 'Loading...' : `Fetch ${analysisType === 'day-wise' ? 'Day' : analysisType === 'month-wise' ? 'Month' : 'Region'} Comparison`}
            </button>
            
            {analysisType === 'day-wise' && (!fromDate || !toDate) && (
              <span className="text-red-600 text-sm">
                ⚠️ Please select both from and to dates
              </span>
            )}
            
            {analysisType === 'region-wise' && (!fromDate || !toDate) && (
              <span className="text-red-600 text-sm">
                ⚠️ Please select both from and to dates
              </span>
            )}
            
            {analysisType === 'month-wise' && (!selectedYear || selectedMonths.length === 0) && (
              <span className="text-red-600 text-sm">
                ⚠️ Please select year and month
              </span>
            )}
          </div>
        </div>

        {/* Error Display */}
        {(error || regionWiseError) && (
          <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-6">
            <p className="text-red-800">{error || regionWiseError}</p>
            <button 
              onClick={() => {
                setError(null);
                setRegionWiseError(null);
              }}
              className="mt-2 text-sm text-red-600 hover:text-red-800 underline"
            >
              Clear Error
            </button>
          </div>
        )}

        {/* Results */}
        {analysisType === 'region-wise' && regionWiseData && regionWiseData.length > 0 ? (
          <div className="space-y-6">
            {/* Region-wise Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Total Bookings Comparison by Region</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={regionWiseData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="region" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="totalBookings" fill="#8884d8" name="CRS Total" />
                    <Bar dataKey="totalBookings275" fill="#82ca9d" name="Channel 275 Total" />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Confirmed Bookings Comparison by Region</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={regionWiseData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="region" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="confirmedBookings" fill="#8884d8" name="CRS Confirmed" />
                    <Bar dataKey="confirmedBookings275" fill="#82ca9d" name="Channel 275 Confirmed" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Region-wise Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {regionWiseData.map((region, index) => (
                <div key={index} className="bg-white rounded-lg shadow-sm p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 text-center">
                    {region.region}
                  </h3>
                  <div className="space-y-3">
                    <div className="bg-purple-50 rounded-lg p-3">
                      <h4 className="font-semibold text-purple-900 mb-2">CRS Bookings</h4>
                      <p><span className="font-medium">Total:</span> {region.totalBookings.toLocaleString()}</p>
                      <p><span className="font-medium">Confirmed:</span> {region.confirmedBookings.toLocaleString()}</p>
                    </div>
                    <div className="bg-green-50 rounded-lg p-3">
                      <h4 className="font-semibold text-green-900 mb-2">Channel 275</h4>
                      <p><span className="font-medium">Total:</span> {region.totalBookings275.toLocaleString()}</p>
                      <p><span className="font-medium">Confirmed:</span> {region.confirmedBookings275.toLocaleString()}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : chartData.length > 0 ? (
          <div className="space-y-6">
            {/* Analysis Info */}
            <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
              <h3 className="text-lg font-semibold text-blue-900 mb-2">Analysis Period</h3>
              {analysisType === 'day-wise' ? (
                <p className="text-blue-800">
                  <span className="font-medium">Date Range:</span> {fromDate} to {toDate}
                </p>
              ) : (
                <p className="text-blue-800">
                  <span className="font-medium">Year:</span> {selectedYear} | 
                  <span className="font-medium"> Months:</span> {selectedMonths.map(m => m.charAt(0).toUpperCase() + m.slice(1)).join(', ')}
                </p>
              )}
            </div>
            
            {/* Charts - Show First */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Total Bookings Comparison</h3>
                <ResponsiveContainer width="100%" height={300}>
                  {analysisType === 'day-wise' ? (
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="totalBookings" fill="#8884d8" name="Central Reservation System (134)" />
                      <Bar dataKey="totalBookings275" fill="#ffc658" name="Direct Booking Engine (275)" />
                    </BarChart>
                  ) : (
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="totalBookings" fill="#8884d8" name="Central Reservation System (134)" />
                      <Bar dataKey="totalBookings275" fill="#ffc658" name="Direct Booking Engine (275)" />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>

              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Confirmed Bookings Comparison</h3>
                <ResponsiveContainer width="100%" height={300}>
                  {analysisType === 'day-wise' ? (
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="confirmedBookings" fill="#8884d8" name="Central Reservation System (134)" />
                      <Bar dataKey="confirmedBookings275" fill="#ffc658" name="Direct Booking Engine (275)" />
                    </BarChart>
                  ) : (
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="confirmedBookings" fill="#8884d8" name="Central Reservation System (134)" />
                      <Bar dataKey="confirmedBookings275" fill="#ffc658" name="Direct Booking Engine (275)" />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>
            </div>
            
            {/* Summary Cards */}
            {analysisType === 'day-wise' ? (
              // Day-wise: Show cards for each date with both channels
              <div className="space-y-6">
                {chartData.map((item, index) => (
                  <div key={index} className="bg-white rounded-lg shadow-sm p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4 text-center">
                      Date: {item.date}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Channel 134 Card */}
                      <div className="bg-purple-50 rounded-lg p-4">
                        <div className="flex items-center mb-3">
                          <div className="p-2 rounded-lg bg-purple-100">
                            <Building2 className="w-5 h-5 text-purple-600" />
                          </div>
                          <div className="ml-3">
                            <h4 className="font-semibold text-purple-900">Central Reservation System (134)</h4>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <p><span className="font-medium">Total Bookings:</span> {item.totalBookings.toLocaleString()}</p>
                          <p><span className="font-medium">Confirmed Bookings:</span> {item.confirmedBookings.toLocaleString()}</p>
                        </div>
                      </div>
                      
                      {/* Channel 275 Card */}
                      <div className="bg-blue-50 rounded-lg p-4">
                        <div className="flex items-center mb-3">
                          <div className="p-2 rounded-lg bg-blue-100">
                            <Building2 className="w-5 h-5 text-blue-600" />
                          </div>
                          <div className="ml-3">
                            <h4 className="font-semibold text-blue-900">Direct Booking Engine (275)</h4>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <p><span className="font-medium">Total Bookings:</span> {item.totalBookings275?.toLocaleString() || '0'}</p>
                          <p><span className="font-medium">Confirmed Bookings:</span> {item.confirmedBookings275?.toLocaleString() || '0'}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              // Month-wise: Show cards for each month with both channels
              <div className="space-y-6">
                {chartData.map((item, index) => (
                  <div key={index} className="bg-white rounded-lg shadow-sm p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4 text-center">
                      Month: {item.date}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Channel 134 Card */}
                      <div className="bg-purple-50 rounded-lg p-4">
                        <div className="flex items-center mb-3">
                          <div className="p-2 rounded-lg bg-purple-100">
                            <Building2 className="w-5 h-5 text-purple-600" />
                          </div>
                          <div className="ml-3">
                            <h4 className="font-semibold text-purple-900">Central Reservation System (134)</h4>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <p><span className="font-medium">Total Bookings:</span> {item.totalBookings.toLocaleString()}</p>
                          <p><span className="font-medium">Confirmed Bookings:</span> {item.confirmedBookings.toLocaleString()}</p>
                        </div>
                      </div>
                      
                      {/* Channel 275 Card */}
                      <div className="bg-blue-50 rounded-lg p-4">
                        <div className="flex items-center mb-3">
                          <div className="p-2 rounded-lg bg-blue-100">
                            <Building2 className="w-5 h-5 text-blue-600" />
                          </div>
                          <div className="ml-3">
                            <h4 className="font-semibold text-blue-900">Direct Booking Engine (275)</h4>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <p><span className="font-medium">Total Bookings:</span> {item.totalBookings275?.toLocaleString() || '0'}</p>
                          <p><span className="font-medium">Confirmed Bookings:</span> {item.confirmedBookings275?.toLocaleString() || '0'}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}



          </div>
        ) : (
          <div className="bg-gray-50 border border-gray-200 rounded-md p-8 text-center">
            <p className="text-gray-500 text-lg">
              Click "Fetch Comparison" to load comparison data for the selected period
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export { BookingComparisonReport }; 