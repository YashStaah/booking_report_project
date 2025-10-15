import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { BarChart3, TrendingUp, RefreshCw, Calendar, Building2, ChevronDown } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { apiService } from '../../services/api';
import { LoadingSpinner } from '../UI/LoadingSpinner';

interface BookingAnalyticsData {
  channel_id: string;
  from_date: string;
  to_date: string;
  total_booking_windows: number;
  total_bookings: number;
  average_booking_window: number;
  booking_details: Array<{
    date: string;
    total_bookings: number;
    confirmed_bookings: number;
    avg_booking_window: number;
    sum_avg_windows: number;
  }>;
}

interface MonthWiseData {
  _id: string;
  confirmed_bookings: number;
  last_updated: string;
  total_bookings: number;
  avg_window: number;
  sum_avg_windows: number;
  final_calculation: number;
}

interface RegionWiseData {
  region: string;
  total_bookings: number;
  confirmed_bookings: number;
  avg_window: number;
  sum_avg_windows: number;
}

interface RegionWiseResponse {
  success: boolean;
  data: {
    regions: RegionWiseData[];
    total_regions: number;
  };
}


const AverageBookingWindowReport: React.FC = () => {
  // Analysis type state
  const [analysisType, setAnalysisType] = useState<'date-wise' | 'month-wise' | 'region-wise'>('date-wise');
  
  // Date range state
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  
  // Month/Year state for month-wise analysis
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [selectedMonths, setSelectedMonths] = useState<string[]>(['august']);
  const [isMonthDropdownOpen, setIsMonthDropdownOpen] = useState(false);
  const monthDropdownRef = useRef<HTMLDivElement>(null);


  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (monthDropdownRef.current && !monthDropdownRef.current.contains(event.target as Node)) {
        setIsMonthDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Analytics data state
  const [analyticsData275, setAnalyticsData275] = useState<BookingAnalyticsData | null>(null);
  const [analyticsDataOther, setAnalyticsDataOther] = useState<BookingAnalyticsData | null>(null);
  const [isLoadingAnalytics, setIsLoadingAnalytics] = useState(false);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);
  
  // Month-wise data state - now stores data for each month separately
  const [monthWiseData, setMonthWiseData] = useState<{
    [month: string]: {
      channel275: MonthWiseData | null;
      channelOther: MonthWiseData | null;
    };
  }>({});

  // Region-wise data state
  const [regionWiseData, setRegionWiseData] = useState<RegionWiseData[]>([]);
  const [isLoadingRegionWise, setIsLoadingRegionWise] = useState(false);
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

  // Fetch analytics data
  const fetchAnalytics = useCallback(async () => {
    if (!fromDate || !toDate) {
      setAnalyticsError('Please select both from and to dates');
      return;
    }

    setIsLoadingAnalytics(true);
    setAnalyticsError(null);

    try {
      // Fetch data for Channel 275
      const response275 = await apiService.post('/api/average-booking-window', {
        channel_id: '275',
        from_date: convertDateForBackend(fromDate),
        to_date: convertDateForBackend(toDate)
      });

      // Fetch data for Other Channels
      const responseOther = await apiService.post('/api/average-booking-window', {
        channel_id: 'other',
        from_date: convertDateForBackend(fromDate),
        to_date: convertDateForBackend(toDate)
      });

      if (response275.success && responseOther.success) {
        setAnalyticsData275(response275.data);
        setAnalyticsDataOther(responseOther.data);
      } else {
        setAnalyticsError('Failed to fetch analytics data for one or both channels');
      }
    } catch (error) {
      console.error('Error fetching analytics:', error);
      setAnalyticsError('Failed to fetch analytics data');
    } finally {
      setIsLoadingAnalytics(false);
    }
  }, [fromDate, toDate, convertDateForBackend]);

  // Fetch month-wise analytics data
  const fetchMonthWiseAnalytics = useCallback(async () => {
    if (!selectedYear || selectedMonths.length === 0) {
      setAnalyticsError('Please select year and months');
      return;
    }

    setIsLoadingAnalytics(true);
    setAnalyticsError(null);

    try {
      // Make single API call with all selected months
      const response = await apiService.post('/api/month-wise-comparison', {
        year: selectedYear,
        months: selectedMonths
      });

      if (response.success && response.data && response.data.monthly_data) {
        console.log('✅ Backend response received:', response.data);
        
        // Process the backend response to match our frontend data structure
        const newMonthWiseData: {
          [month: string]: {
            channel275: MonthWiseData | null;
            channelOther: MonthWiseData | null;
          };
        } = {};

        // Process each month from the backend response
        Object.keys(response.data.monthly_data).forEach(month => {
          const monthData = response.data.monthly_data[month];
          console.log(`📅 Processing month: ${month}`, monthData);
          
          // Extract data for Channel 275 and Other Channels
          const data275 = monthData['275'];
          const dataOther = monthData['other'];
          
          console.log(`🔍 Channel 275 data:`, data275);
          console.log(`🔍 Other Channels data:`, dataOther);
          
          if (data275 && dataOther) {
            newMonthWiseData[month] = {
              channel275: {
                _id: `275_${month}`,
                total_bookings: data275.total_bookings,
                confirmed_bookings: data275.confirmed_bookings,
                avg_window: data275.avg_window,
                sum_avg_windows: data275.sum_avg_windows,
                final_calculation: data275.avg_window,
                last_updated: new Date().toISOString()
              },
              channelOther: {
                _id: `other_${month}`,
                total_bookings: dataOther.total_bookings,
                confirmed_bookings: dataOther.confirmed_bookings,
                avg_window: dataOther.avg_window,
                sum_avg_windows: dataOther.sum_avg_windows,
                final_calculation: dataOther.avg_window,
                last_updated: new Date().toISOString()
              }
            };
            console.log(`✅ Added data for ${month}:`, newMonthWiseData[month]);
          } else {
            console.log(`❌ Missing data for ${month}: 275=${!!data275}, other=${!!dataOther}`);
          }
        });

        console.log('📊 Final month-wise data:', newMonthWiseData);
        setMonthWiseData(newMonthWiseData);
        setAnalyticsError(null);
      } else {
        setAnalyticsError('Failed to fetch month-wise analytics data');
      }
    } catch (error) {
      console.error('Error fetching month-wise analytics:', error);
      setAnalyticsError('Failed to fetch month-wise analytics data');
    } finally {
      setIsLoadingAnalytics(false);
    }
  }, [selectedYear, selectedMonths]);

  // Fetch region-wise analytics data
  const fetchRegionWiseAnalytics = useCallback(async () => {
    if (!fromDate || !toDate) {
      setRegionWiseError('Please select both from and to dates');
      return;
    }

    setIsLoadingRegionWise(true);
    setRegionWiseError(null);

    try {
      const response = await apiService.post('/api/average-booking-window/region-wise', {
        from_date: convertDateForBackend(fromDate),
        to_date: convertDateForBackend(toDate)
      });

      console.log('📊 Region-wise API Response:', response);

      if (response.success && response.data && response.data.regions) {
        // The backend returns: { "regions": [{ "region": "APAC", "total_bookings": 100, "channels": {...} }] }
        // We can use the data directly as it's already in the correct format
        const transformedData: RegionWiseData[] = response.data.regions.map((regionData: any) => ({
          region: regionData.region,
          total_bookings: regionData.total_bookings,
          confirmed_bookings: regionData.confirmed_bookings,
          avg_window: regionData.avg_window,
          sum_avg_windows: regionData.sum_avg_windows
        }));
        
        console.log('📊 Transformed region data:', transformedData);
        setRegionWiseData(transformedData);
        setRegionWiseError(null);
      } else {
        console.error('❌ Invalid response structure:', response);
        setRegionWiseError('Invalid response from server');
      }
    } catch (error) {
      console.error('Error fetching region-wise analytics:', error);
      setRegionWiseError('Failed to fetch region-wise analytics data');
    } finally {
      setIsLoadingRegionWise(false);
    }
  }, [fromDate, toDate, convertDateForBackend]);

  // Debug: Log month-wise data changes
  useEffect(() => {
    if (analysisType === 'month-wise' && monthWiseData) {
      console.log('🔍 Month-wise data updated:', monthWiseData);
      console.log('🔍 Available months:', Object.keys(monthWiseData));
    }
  }, [monthWiseData, analysisType]);

  // Generate chart data for comparison
  const comparisonChartData = useMemo(() => {
    if (analysisType === 'region-wise') {
      if (!regionWiseData || regionWiseData.length === 0) {
        return [];
      }

      return regionWiseData.map(region => ({
        region: region.region,
        totalBookings: region.total_bookings,
        confirmedBookings: region.confirmed_bookings,
        avgWindow: region.avg_window,
        sumAvgWindows: region.sum_avg_windows
      }));
    } else if (analysisType === 'date-wise') {
      if (!analyticsData275 || !analyticsDataOther) {
        return [];
      }

      // Create data for each individual date with both channels grouped
      const allDates = new Set<string>();
      
      // Collect all unique dates from both channels and clean them
      if (analyticsData275.booking_details) {
        analyticsData275.booking_details.forEach(detail => {
          // Extract only the date part (remove any channel prefix)
          const cleanDate = detail.date.replace(/^(275_|other_)/, '');
          allDates.add(cleanDate);
        });
      }
      if (analyticsDataOther.booking_details) {
        analyticsDataOther.booking_details.forEach(detail => {
          // Extract only the date part (remove any channel prefix)
          const cleanDate = detail.date.replace(/^(275_|other_)/, '');
          allDates.add(cleanDate);
        });
      }

      const sortedDates = Array.from(allDates).sort();
      const chartData: any[] = [];

      sortedDates.forEach(cleanDate => {
        // Find data for Channel 275 for this date
        const data275 = analyticsData275.booking_details?.find(detail => detail.date.includes(cleanDate));
        // Find data for Other Channels for this date
        const dataOther = analyticsDataOther.booking_details?.find(detail => detail.date.includes(cleanDate));

        // Create one data point per date with both channels' data
        chartData.push({
          date: cleanDate, // Use clean date without channel prefix
          centralReservationSystem: dataOther?.total_bookings || 0,
          directBookingEngine: data275?.total_bookings || 0,
          avgWindowCentral: dataOther?.avg_booking_window || 0,
          avgWindowDirect: data275?.avg_booking_window || 0,
          confirmedCentral: dataOther?.confirmed_bookings || 0,
          confirmedDirect: data275?.confirmed_bookings || 0,
          color: '#8884d8'
        });
      });
      
      return chartData;
    } else {
      if (!monthWiseData || Object.keys(monthWiseData).length === 0) {
        return [];
      }

      const chartData: any[] = [];
      
      // Create data for each month separately
      Object.keys(monthWiseData).forEach(month => {
        const monthData = monthWiseData[month];
        if (monthData.channel275 && monthData.channelOther) {
          chartData.push({
            month: month.charAt(0).toUpperCase() + month.slice(1),
            channel275: monthData.channel275.avg_window,
            channelOther: monthData.channelOther.avg_window,
            totalBookings275: monthData.channel275.total_bookings,
            totalBookingsOther: monthData.channelOther.total_bookings,
            confirmedBookings275: monthData.channel275.confirmed_bookings,
            confirmedBookingsOther: monthData.channelOther.confirmed_bookings
          });
        }
      });
      
      return chartData;
    }
  }, [analysisType, analyticsData275, analyticsDataOther, monthWiseData, regionWiseData]);



  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">

        {/* Navigation Tabs */}
        <div className="bg-white rounded-lg shadow-sm mb-4">
          <div className="border-b border-gray-200">
            <nav className="flex space-x-6 px-4">
              <div className="py-2 px-1 border-b-2 border-blue-500 text-blue-600 font-medium text-xs flex items-center gap-1.5">
                <BarChart3 className="w-3 h-3" />
                Analytics Overview
              </div>
            </nav>
          </div>
        </div>



        {/* Analytics Overview */}
        <div className="space-y-6">
          {/* Analysis Type Selection */}
          <div className="bg-white rounded-lg shadow-sm p-4">
            <h2 className="text-lg font-semibold text-gray-900 mb-3">Analysis Type</h2>
            <div className="flex space-x-3">
              <button
                onClick={() => setAnalysisType('date-wise')}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  analysisType === 'date-wise'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Date Wise
              </button>
              <button
                onClick={() => setAnalysisType('month-wise')}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  analysisType === 'month-wise'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Month Wise
              </button>
              <button
                onClick={() => setAnalysisType('region-wise')}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  analysisType === 'region-wise'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Region Wise
              </button>
            </div>
          </div>

          {/* Form Controls */}
          <div className="bg-white rounded-lg shadow-sm p-4">
            <h2 className="text-lg font-semibold text-gray-900 mb-3">
              {analysisType === 'date-wise' ? 'Date Range' : analysisType === 'month-wise' ? 'Month/Year' : 'Date Range'}
            </h2>
            {analysisType === 'date-wise' ? (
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
                    className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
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
                    className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>
            ) : analysisType === 'month-wise' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Year
                  </label>
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                    className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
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
                  <div className="relative" ref={monthDropdownRef}>
                    <div
                      onClick={() => setIsMonthDropdownOpen(!isMonthDropdownOpen)}
                      className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer bg-white flex items-center justify-between"
                    >
                      <span className={selectedMonths.length === 0 ? 'text-gray-400' : 'text-gray-900'}>
                        {selectedMonths.length === 0 
                          ? 'Select months...' 
                          : selectedMonths.map(month => month.charAt(0).toUpperCase() + month.slice(1)).join(', ')
                        }
                      </span>
                      <ChevronDown className="w-3 h-3 text-gray-400" />
                    </div>
                    
                    {isMonthDropdownOpen && (
                      <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-48 overflow-y-auto">
                        <div className="px-2 py-1 border-b border-gray-200">
                          <button
                            onClick={() => setSelectedMonths([])}
                            className="text-xs text-blue-600 hover:text-blue-800 font-medium"
                          >
                            Clear All
                          </button>
                        </div>
                        {['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'].map(month => (
                          <label key={month} className="flex items-center px-2 py-1 hover:bg-gray-50 cursor-pointer">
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
                              className="mr-2 w-3 h-3 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <span className="text-xs text-gray-900">
                              {month.charAt(0).toUpperCase() + month.slice(1)}
                            </span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : analysisType === 'region-wise' ? (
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
                    className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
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
                    className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>
            ) : null}
            


            <div className="mt-3 flex items-center gap-3">
              <button
                onClick={
                  analysisType === 'date-wise' ? fetchAnalytics : 
                  analysisType === 'month-wise' ? fetchMonthWiseAnalytics : 
                  fetchRegionWiseAnalytics
                }
                disabled={
                  isLoadingAnalytics || isLoadingRegionWise ||
                  (analysisType === 'date-wise' && (!fromDate || !toDate)) ||
                  (analysisType === 'month-wise' && (!selectedYear || selectedMonths.length === 0)) ||
                  (analysisType === 'region-wise' && (!fromDate || !toDate))
                }
                className="bg-blue-600 text-white px-3 py-1.5 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 text-sm"
              >
                {(isLoadingAnalytics || isLoadingRegionWise) ? <LoadingSpinner size="sm" /> : <RefreshCw className="w-3 h-3" />}
                {(isLoadingAnalytics || isLoadingRegionWise) ? 'Loading...' : `Fetch ${analysisType === 'date-wise' ? 'Date' : analysisType === 'month-wise' ? 'Month' : 'Region'} Analytics`}
              </button>
              

              
              {analysisType === 'date-wise' && (!fromDate || !toDate) && (
                <span className="text-red-600 text-sm">
                  ⚠️ Please select both from and to dates
                </span>
              )}
              
              {analysisType === 'month-wise' && (!selectedYear || selectedMonths.length === 0) && (
                <span className="text-red-600 text-sm">
                  ⚠️ Please select year and month
                </span>
              )}
              
              {analysisType === 'region-wise' && (!fromDate || !toDate) && (
                <span className="text-red-600 text-sm">
                  ⚠️ Please select both from and to dates
                </span>
              )}
            </div>
          </div>

          {/* Error Display */}
          {(analyticsError || regionWiseError) && (
            <div className="bg-red-50 border border-red-200 rounded-md p-4">
              <p className="text-red-800">{analyticsError || regionWiseError}</p>
              <button 
                onClick={() => {
                  setAnalyticsError(null);
                  setRegionWiseError(null);
                }}
                className="mt-2 text-sm text-red-600 hover:text-red-800 underline"
              >
                Clear Error
              </button>
            </div>
          )}

          {/* Analytics Results */}
          {((analysisType === 'date-wise' && analyticsData275 && analyticsDataOther) || 
            (analysisType === 'month-wise' && monthWiseData && Object.keys(monthWiseData).length > 0) ||
            (analysisType === 'region-wise' && regionWiseData && regionWiseData.length > 0)) ? (
            <div className="space-y-6">
              {/* Charts - Show First */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    {analysisType === 'region-wise' ? 'Average Booking Window by Region' : 'Average Booking Window Comparison'}
                  </h3>
                  {comparisonChartData.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <p>No chart data available</p>
                      <p className="text-sm mt-2">{JSON.stringify({
                        analyticsData275: !!analyticsData275,
                        analyticsDataOther: !!analyticsDataOther,
                        monthWiseData: !!monthWiseData && Object.keys(monthWiseData).length > 0
                      })}</p>
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={comparisonChartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey={
                          analysisType === 'date-wise' ? 'date' : 
                          analysisType === 'month-wise' ? 'month' : 'region'
                        } />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        {analysisType === 'date-wise' ? (
                          <>
                            <Bar dataKey="avgWindowCentral" fill="#8884d8" name="Other Channels" />
                            <Bar dataKey="avgWindowDirect" fill="#ffc658" name="Channel 275 (Booking Engine)" />
                          </>
                        ) : analysisType === 'month-wise' ? (
                          <>
                            <Bar dataKey="channel275" fill="#ffc658" name="Channel 275 (Booking Engine)" />
                            <Bar dataKey="channelOther" fill="#8884d8" name="Other Channels" />
                          </>
                        ) : (
                          <>
                            <Bar dataKey="avgWindow" fill="#82ca9d" name="Average Booking Window" />
                          </>
                        )}
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>

                <div className="bg-white rounded-lg shadow-sm p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    {analysisType === 'region-wise' ? 'Total Bookings by Region' : 'Total Bookings Comparison'}
                  </h3>
                  {comparisonChartData.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <p>No chart data available</p>
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={comparisonChartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey={
                          analysisType === 'date-wise' ? 'date' : 
                          analysisType === 'month-wise' ? 'month' : 'region'
                        } />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        {analysisType === 'date-wise' ? (
                          <>
                            <Bar dataKey="centralReservationSystem" fill="#8884d8" name="Other Channels" />
                            <Bar dataKey="directBookingEngine" fill="#ffc658" name="Channel 275 (Booking Engine)" />
                          </>
                        ) : analysisType === 'month-wise' ? (
                          <>
                            <Bar dataKey="totalBookings275" fill="#ffc658" name="Channel 275 (Booking Engine)" />
                            <Bar dataKey="totalBookingsOther" fill="#8884d8" name="Other Channels" />
                          </>
                        ) : (
                          <>
                            <Bar dataKey="totalBookings" fill="#8884d8" name="Total Bookings" />
                          </>
                        )}
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              {/* Summary Cards */}
              {analysisType === 'region-wise' ? (
                // Region-wise: Show region cards
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {regionWiseData.map((region, index) => (
                      <div key={index} className="bg-white rounded-lg shadow-sm p-6">
                        <h3 className="text-lg font-semibold text-gray-900 mb-4 text-center">
                          {region.region}
                        </h3>
                        <div className="space-y-2">
                          <p><span className="font-medium">Confirmed Bookings:</span> {region.confirmed_bookings.toLocaleString()}</p>
                          <p><span className="font-medium">Average Booking Window:</span> {region.avg_window.toFixed(2)} days</p>
                          <p><span className="font-medium">Sum of Avg Windows:</span> {region.sum_avg_windows.toLocaleString()}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : analysisType === 'date-wise' ? (
                // Date-wise: Show individual cards for each date
                <div className="space-y-6">
                  {(() => {
                    // Get unique dates and sort them - only show actual calendar dates
                    const allDates = new Set<string>();
                    if (analyticsData275?.booking_details) {
                      analyticsData275.booking_details.forEach(detail => {
                        // Extract only the date part (remove any channel prefix)
                        const cleanDate = detail.date.replace(/^(275_|other_)/, '');
                        allDates.add(cleanDate);
                      });
                    }
                    if (analyticsDataOther?.booking_details) {
                      analyticsDataOther.booking_details.forEach(detail => {
                        // Extract only the date part (remove any channel prefix)
                        const cleanDate = detail.date.replace(/^(275_|other_)/, '');
                        allDates.add(cleanDate);
                      });
                    }
                    const sortedDates = Array.from(allDates).sort();
                    console.log('Clean dates found:', sortedDates); // Debug log
                    console.log('Original data 275:', analyticsData275?.booking_details); // Debug log
                    console.log('Original data Other:', analyticsDataOther?.booking_details); // Debug log
                    
                    return sortedDates.map((date, index) => {
                      // Find data for both channels for this date
                      const data275 = analyticsData275?.booking_details?.find(detail => detail.date.includes(date));
                      const dataOther = analyticsDataOther?.booking_details?.find(detail => detail.date.includes(date));
                      
                      console.log(`Date: ${date}, 275 data:`, data275, 'Other data:', dataOther); // Debug log
                      
                      return (
                        <div key={index} className="bg-white rounded-lg shadow-sm p-6">
                          <h3 className="text-lg font-semibold text-gray-900 mb-4 text-center">
                            Date: {date}
                          </h3>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Other Channels Card */}
                            <div className="bg-purple-50 rounded-lg p-4">
                              <div className="flex items-center mb-3">
                                <div className="p-2 rounded-lg bg-purple-100">
                                  <Building2 className="w-5 h-5 text-purple-600" />
                                </div>
                                <div className="ml-3">
                                  <h4 className="font-semibold text-purple-900">Other Channels</h4>
                                </div>
                              </div>
                              <div className="space-y-2">
                                <p><span className="font-medium">Confirmed Bookings:</span> {dataOther?.confirmed_bookings.toLocaleString() || '0'}</p>
                                <p><span className="font-medium">Average Booking Window:</span> {dataOther?.avg_booking_window?.toFixed(2) || '0'} days</p>
                                <p><span className="font-medium">Sum of Avg Windows:</span> {dataOther?.sum_avg_windows?.toLocaleString() || '0'}</p>
                              </div>
                            </div>
                            
                            {/* Channel 275 Card */}
                            <div className="bg-blue-50 rounded-lg p-4">
                              <div className="flex items-center mb-3">
                                <div className="p-2 rounded-lg bg-blue-100">
                                  <Building2 className="w-5 h-5 text-blue-600" />
                                </div>
                                <div className="ml-3">
                                  <h4 className="font-semibold text-blue-900">Channel 275 (Booking Engine)</h4>
                                </div>
                              </div>
                              <div className="space-y-2">
                                <p><span className="font-medium">Confirmed Bookings:</span> {data275?.confirmed_bookings.toLocaleString() || '0'}</p>
                                <p><span className="font-medium">Average Booking Window:</span> {data275?.avg_booking_window?.toFixed(2) || '0'} days</p>
                                <p><span className="font-medium">Sum of Avg Windows:</span> {data275?.sum_avg_windows?.toLocaleString() || '0'}</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    });
                  })()}
                  
                </div>
              ) : analysisType === 'month-wise' ? (
                // Month-wise: Show individual month cards
                <div className="space-y-6">
                  {Object.keys(monthWiseData).map((month, index) => {
                    const monthData = monthWiseData[month];
                    if (!monthData.channel275 || !monthData.channelOther) {
                      return null;
                    }
                    
                    return (
                      <div key={index} className="bg-white rounded-lg shadow-sm p-6">
                        <h3 className="text-xl font-semibold text-gray-900 mb-4 text-center">
                          {month.charAt(0).toUpperCase() + month.slice(1)} {selectedYear}
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {/* Channel 275 Card */}
                          <div className="bg-blue-50 rounded-lg p-4">
                            <div className="flex items-center mb-3">
                              <div className="p-2 rounded-lg bg-blue-100">
                                <Building2 className="w-5 h-5 text-blue-600" />
                              </div>
                              <div className="ml-3">
                                <h4 className="font-semibold text-blue-900">Channel 275 (Booking Engine)</h4>
                              </div>
                            </div>
                            <div className="space-y-2">
                              <p><span className="font-medium">Confirmed Bookings:</span> {monthData.channel275.confirmed_bookings.toLocaleString()}</p>
                              <p><span className="font-medium">Average Booking Window:</span> {monthData.channel275.avg_window.toFixed(2)} days</p>
                              <p><span className="font-medium">Sum of Avg Windows:</span> {monthData.channel275.sum_avg_windows.toLocaleString()}</p>
                            </div>
                          </div>
                          
                          {/* Other Channels Card */}
                          <div className="bg-purple-50 rounded-lg p-4">
                            <div className="flex items-center mb-3">
                              <div className="p-2 rounded-lg bg-purple-100">
                                <Building2 className="w-5 h-5 text-purple-600" />
                              </div>
                              <div className="ml-3">
                                <h4 className="font-semibold text-purple-900">Other Channels</h4>
                              </div>
                            </div>
                            <div className="space-y-2">
                              <p><span className="font-medium">Confirmed Bookings:</span> {monthData.channelOther.confirmed_bookings.toLocaleString()}</p>
                              <p><span className="font-medium">Average Booking Window:</span> {monthData.channelOther.avg_window.toFixed(2)} days</p>
                              <p><span className="font-medium">Sum of Avg Windows:</span> {monthData.channelOther.sum_avg_windows.toLocaleString()}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  
                </div>
              ) : null}



            </div>
          ) : (
            <div className="bg-gray-50 border border-gray-200 rounded-md p-8 text-center">
              <p className="text-gray-500 text-lg">
                Click "Fetch Analytics" to load analytics data for the selected date range
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AverageBookingWindowReport; 