import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { apiService } from '../../services/api';
import { LoadingSpinner } from '../UI/LoadingSpinner';
import { StatsCard } from '../UI/StatsCard';
import { TrendingUp, Calendar, BarChart3 } from 'lucide-react';

interface DevelopmentData {
  total_bookings: number;
  confirmed_bookings: number;
  unconfirmed_bookings: number;
  avg_windown: number;
  sum_avg_windows: number;
  final_calculation: number;
}

interface DevelopmentAnalysisData {
  success: boolean;
  message: string;
  data: {
    analysis_type: string;
    from_date?: string;
    to_date?: string;
    year?: number;
    months?: string[];
    daily_data?: { [key: string]: { [key: string]: DevelopmentData } };
    monthly_data?: { [key: string]: { [key: string]: DevelopmentData } };
  };
}

interface RegionWiseData {
  region: string;
  total_bookings: number;
  confirmed_bookings: number;
  unconfirmed_bookings: number;
  avg_windown: number;
  sum_avg_windows: number;
  final_calculation: number;
}

const COLORS = ['#10B981', '#F59E0B', '#EF4444', '#3B82F6', '#8B5CF6'];

export const GrowthReport: React.FC = () => {
  const [analysisType, setAnalysisType] = useState<'day-wise' | 'month-wise' | 'region-wise'>('day-wise');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [selectedYear, setSelectedYear] = useState(2025);
  const [selectedMonths, setSelectedMonths] = useState<string[]>(['august']);
  const [developmentData, setDevelopmentData] = useState<DevelopmentAnalysisData | null>(null);
  const [regionWiseData, setRegionWiseData] = useState<RegionWiseData[]>([]);
  const [loading, setLoading] = useState(false);
  const [regionWiseLoading, setRegionWiseLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [regionWiseError, setRegionWiseError] = useState<string | null>(null);

  // Month options for multi-select
  const monthOptions = [
    'january', 'february', 'march', 'april', 'may', 'june',
    'july', 'august', 'september', 'october', 'november', 'december'
  ];

  // Custom month multi-select dropdown state
  const [isMonthDropdownOpen, setIsMonthDropdownOpen] = useState(false);
  const monthDropdownRef = useRef<HTMLDivElement>(null);

  // Click outside handler for month dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (monthDropdownRef.current && !monthDropdownRef.current.contains(event.target as Node)) {
        setIsMonthDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Helper function to convert date format for backend
  const convertDateForBackend = (dateString: string): string => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  };

  // Debug effect to show when developmentData changes
  useEffect(() => {
    console.log('🔄 developmentData state changed:', developmentData);
  }, [developmentData]);

  const fetchRegionWiseAnalysis = useCallback(async () => {
    if (!fromDate || !toDate) {
      setRegionWiseError('Please select both from and to dates for region-wise analysis');
      return;
    }

    setRegionWiseLoading(true);
    setRegionWiseError(null);

    try {
      console.log('🌐 Making API call to region-wise development analysis...');
      console.log('📊 Request data:', { fromDate, toDate });
      
      const response = await apiService.post('/api/crs-vs-booking-engine/region-wise', {
        from_date: convertDateForBackend(fromDate),
        to_date: convertDateForBackend(toDate)
      });

      console.log('📊 Region-wise API Response:', response);

      if (response.success && response.data && response.data.regions) {
        // Transform the response data to match our interface
        // The backend returns: { "APAC": { "134": {...}, "275": {...} }, ... }
        // We need to flatten this to show combined data per region
        const transformedData: RegionWiseData[] = Object.entries(response.data.regions).map(([regionName, regionData]: [string, any]) => {
          const crsData = regionData['134'] || { total_bookings: 0, confirmed_bookings: 0, sum_avg_windows: 0, avg_window: 0 };
          const beData = regionData['275'] || { total_bookings: 0, confirmed_bookings: 0, sum_avg_windows: 0, avg_window: 0 };
          
          // Combine both channels for total region data
          const totalBookings = crsData.total_bookings + beData.total_bookings;
          const totalConfirmed = crsData.confirmed_bookings + beData.confirmed_bookings;
          const totalUnconfirmed = totalBookings - totalConfirmed;
          const totalSumAvgWindows = crsData.sum_avg_windows + beData.sum_avg_windows;
          const avgWindow = totalBookings > 0 ? totalSumAvgWindows / totalBookings : 0;

          return {
            region: regionName,
            total_bookings: totalBookings,
            confirmed_bookings: totalConfirmed,
            unconfirmed_bookings: totalUnconfirmed,
            avg_windown: avgWindow,
            sum_avg_windows: totalSumAvgWindows,
            final_calculation: avgWindow
          };
        });
        
        console.log('📊 Transformed region data:', transformedData);
        setRegionWiseData(transformedData);
        setRegionWiseError(null);
      } else {
        console.error('❌ Invalid response structure:', response);
        setRegionWiseError('Invalid response from server');
      }
      
    } catch (error) {
      console.error('❌ Error fetching region-wise analysis:', error);
      setRegionWiseError('Failed to fetch region-wise analysis data');
    } finally {
      setRegionWiseLoading(false);
    }
  }, [fromDate, toDate]);

  const fetchDevelopmentAnalysis = useCallback(async () => {
    if (analysisType === 'day-wise' && (!fromDate || !toDate)) {
      setError('Please select both from and to dates for day-wise analysis');
      return;
    }

    if (analysisType === 'month-wise' && selectedMonths.length === 0) {
      setError('Please select at least one month for month-wise analysis');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      console.log('🌐 Making API call to development booking analysis...');
      console.log('📊 Request data:', { analysisType, fromDate, toDate, selectedYear, selectedMonths });
      
      let response;
      
      if (analysisType === 'day-wise') {
        console.log('📅 Calling day-wise development endpoint...');
        console.log('📅 Request URL: /api/development-booking/day-wise');
        console.log('📅 Request data:', { from_date: fromDate, to_date: toDate });
        
        try {
          response = await apiService.post('/api/development-booking/day-wise', {
            from_date: fromDate,
            to_date: toDate
          });
        } catch (error) {
          console.error('❌ API call failed:', error);
          throw error;
        }
      } else {
        console.log('📅 Calling month-wise development endpoint...');
        console.log('📅 Request URL: /api/development-booking/month-wise');
        console.log('📅 Request data:', { year: selectedYear, months: selectedMonths });
        
        try {
          response = await apiService.post('/api/development-booking/month-wise', {
            year: selectedYear,
            months: selectedMonths
          });
        } catch (error) {
          console.error('❌ API call failed:', error);
          throw error;
        }
      }

      console.log('✅ API Response:', response);
      console.log('📊 Response data structure:', response);
      console.log('📊 Response success:', response.success);
      console.log('📊 Response message:', response.message);
      
      if (response.success) {
        console.log('📊 Data validation:');
        console.log('📊 - daily_data exists:', !!response.data?.daily_data);
        console.log('📊 - monthly_data exists:', !!response.data?.monthly_data);
        console.log('📊 - data structure:', response.data);
        
        setDevelopmentData(response);
        console.log('📊 Development data set successfully');
        console.log('📊 Set development data:', response);
      } else {
        console.error('❌ API returned error:', response.message);
        setError(response.message || 'Failed to fetch development analysis data');
      }
    } catch (err: any) {
      console.error('❌ Error fetching development analysis:', err);
      console.error('❌ Error details:', {
        message: err.message,
        stack: err.stack,
        response: err.response?.data,
        status: err.response?.status
      });
      setError(`Failed to fetch development analysis data: ${err.message || 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  }, [analysisType, fromDate, toDate, selectedYear, selectedMonths]);

  const chartData = useMemo(() => {
    console.log('🔄 chartData useMemo triggered');
    console.log('🔄 developmentData:', developmentData);
    console.log('🔄 analysisType:', analysisType);
    
    if (!developmentData?.data) {
      console.log('🔄 No development data, returning empty array');
      return [];
    }

    if (analysisType === 'day-wise' && developmentData.data.daily_data) {
      console.log('🔄 Processing day-wise data:', developmentData.data.daily_data);
      // For day-wise: group by date, showing both channels per date
      const groupedByDate: { [key: string]: any } = {};
      
      Object.entries(developmentData.data.daily_data).forEach(([date, channels]) => {
        console.log(`🔄 Processing date ${date}:`, channels);
        groupedByDate[date] = {
          date: date,
          crs: channels['134'] || { total_bookings: 0, confirmed_bookings: 0, unconfirmed_bookings: 0 },
          bookingEngine: channels['275'] || { total_bookings: 0, confirmed_bookings: 0, unconfirmed_bookings: 0 }
        };
      });

      const result = Object.values(groupedByDate).sort((a, b) => a.date.localeCompare(b.date));
      console.log('🔄 Final chartData:', result);
      return result;
    } else if (analysisType === 'month-wise' && developmentData.data.monthly_data) {
      console.log('🔄 Processing month-wise data:', developmentData.data.monthly_data);
      // For month-wise: group by month, showing both channels per month
      const groupedByMonth: { [key: string]: any } = {};
      
      Object.entries(developmentData.data.monthly_data).forEach(([month, channels]) => {
        console.log(`🔄 Processing month ${month}:`, channels);
        groupedByMonth[month] = {
          month: month,
          crs: channels['134'] || { total_bookings: 0, confirmed_bookings: 0, unconfirmed_bookings: 0 },
          bookingEngine: channels['275'] || { total_bookings: 0, confirmed_bookings: 0, unconfirmed_bookings: 0 }
        };
      });

      const result = Object.values(groupedByMonth).sort((a, b) => monthOptions.indexOf(a.month));
      console.log('🔄 Final month-wise chartData:', result);
      return result;
    }

    return [];
  }, [developmentData, analysisType, monthOptions]);

  const pieChartData = useMemo(() => {
    console.log('🥧 pieChartData useMemo triggered');
    console.log('🥧 developmentData:', developmentData);
    
    if (!developmentData?.data) {
      console.log('🥧 No development data, returning empty array');
      return [];
    }

    let totalConfirmed = 0;
    let totalUnconfirmed = 0;

    if (analysisType === 'day-wise' && developmentData.data.daily_data) {
      Object.values(developmentData.data.daily_data).forEach(channels => {
        Object.values(channels).forEach(channel => {
          totalConfirmed += channel.confirmed_bookings || 0;
          totalUnconfirmed += channel.unconfirmed_bookings || 0;
        });
      });
    } else if (analysisType === 'month-wise' && developmentData.data.monthly_data) {
      Object.values(developmentData.data.monthly_data).forEach(channels => {
        Object.values(channels).forEach(channel => {
          totalConfirmed += channel.confirmed_bookings || 0;
          totalUnconfirmed += channel.unconfirmed_bookings || 0;
        });
      });
    }

    const result = [
      { name: 'Confirmed Bookings', value: totalConfirmed, color: '#10B981' },
      { name: 'Cancelled Bookings', value: totalUnconfirmed, color: '#F59E0B' }
    ];
    
    console.log('🥧 Final pieChartData:', result);
    console.log('🥧 Total confirmed:', totalConfirmed);
    console.log('🥧 Total unconfirmed:', totalUnconfirmed);
    
    return result;
  }, [developmentData, analysisType]);

  const handleMonthToggle = (month: string) => {
    setSelectedMonths(prev => 
      prev.includes(month) 
        ? prev.filter(m => m !== month)
        : [...prev, month]
    );
  };

  const clearAllMonths = () => {
    setSelectedMonths([]);
  };

  const selectAllMonths = () => {
    setSelectedMonths([...monthOptions]);
  };

  return (
    <div className="space-y-6">

      {/* Analysis Type Selection */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Analysis Type</h2>
        <div className="flex space-x-3">
          <button
            onClick={() => setAnalysisType('day-wise')}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              analysisType === 'day-wise'
                ? 'bg-green-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Date Wise
          </button>
          <button
            onClick={() => setAnalysisType('month-wise')}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              analysisType === 'month-wise'
                ? 'bg-green-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Month Wise
          </button>
          <button
            onClick={() => setAnalysisType('region-wise')}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              analysisType === 'region-wise'
                ? 'bg-green-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Region Wise
          </button>
        </div>
      </div>

      {/* Input Parameters */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Analysis Parameters</h2>
        
        {analysisType === 'region-wise' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">From Date</label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-1 focus:ring-green-500 focus:border-green-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">To Date</label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-1 focus:ring-green-500 focus:border-green-500"
              />
            </div>
          </div>
        ) : analysisType === 'day-wise' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">From Date</label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-1 focus:ring-green-500 focus:border-green-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">To Date</label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-1 focus:ring-green-500 focus:border-green-500"
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Year</label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-1 focus:ring-green-500 focus:border-green-500"
              >
                <option value={2024}>2024</option>
                <option value={2025}>2025</option>
                <option value={2026}>2026</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Months</label>
              <div className="relative" ref={monthDropdownRef}>
                <button
                  type="button"
                  onClick={() => setIsMonthDropdownOpen(!isMonthDropdownOpen)}
                  className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-1 focus:ring-green-500 focus:border-green-500 text-left flex justify-between items-center"
                >
                  <span>
                    {selectedMonths.length === 0 
                      ? 'Select months' 
                      : selectedMonths.length === 1 
                        ? selectedMonths[0] 
                        : `${selectedMonths.length} months selected`
                    }
                  </span>
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                
                {isMonthDropdownOpen && (
                  <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-48 overflow-y-auto">
                    <div className="p-1 border-b border-gray-200">
                      <div className="flex space-x-1">
                        <button
                          onClick={selectAllMonths}
                          className="text-xs px-1.5 py-0.5 bg-green-100 text-green-700 rounded hover:bg-green-200"
                        >
                          Select All
                        </button>
                        <button
                          onClick={clearAllMonths}
                          className="text-xs px-1.5 py-0.5 bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                        >
                          Clear All
                        </button>
                      </div>
                    </div>
                    <div className="p-1">
                      {monthOptions.map((month) => (
                        <label key={month} className="flex items-center space-x-1.5 p-1 hover:bg-gray-50 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedMonths.includes(month)}
                            onChange={() => handleMonthToggle(month)}
                            className="w-3 h-3 rounded border-gray-300 text-green-600 focus:ring-green-500"
                          />
                          <span className="text-xs text-gray-700 capitalize">{month}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
        
        <div className="mt-3">
          <button
            onClick={analysisType === 'region-wise' ? fetchRegionWiseAnalysis : fetchDevelopmentAnalysis}
            disabled={loading || regionWiseLoading}
            className="px-3 py-1.5 bg-green-600 text-white rounded-md hover:bg-green-700 focus:ring-1 focus:ring-green-500 focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
          >
            {(loading || regionWiseLoading) ? <LoadingSpinner size="sm" /> : `Fetch ${analysisType === 'region-wise' ? 'Region' : 'Analysis'}`}
          </button>
        </div>
      </div>

      {/* Error Display */}
      {(error || regionWiseError) && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-red-800">{error || regionWiseError}</p>
            </div>
          </div>
        </div>
      )}

      {/* Results */}
      {analysisType === 'region-wise' && regionWiseData && regionWiseData.length > 0 ? (
        <div className="space-y-6">
          {/* Region-wise Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Total Bookings by Region</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={regionWiseData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="region" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="total_bookings" fill="#10B981" name="Total Bookings" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Average Booking Window by Region</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={regionWiseData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="region" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="avg_windown" fill="#F59E0B" name="Avg Booking Window" />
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
                <div className="space-y-2">
                  <p><span className="font-medium">Total Bookings:</span> {region.total_bookings.toLocaleString()}</p>
                  <p><span className="font-medium">Confirmed Bookings:</span> {region.confirmed_bookings.toLocaleString()}</p>
                  <p><span className="font-medium">Unconfirmed Bookings:</span> {region.unconfirmed_bookings.toLocaleString()}</p>
                  <p><span className="font-medium">Average Booking Window:</span> {region.avg_windown.toFixed(2)} days</p>
                  <p><span className="font-medium">Sum of Avg Windows:</span> {region.sum_avg_windows.toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : developmentData && (
        <div className="space-y-6">
          {/* Analysis Period Display */}
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-center space-x-2">
              <Calendar className="h-5 w-5 text-green-600" />
              <span className="text-sm font-medium text-green-800">
                Analysis Period: {analysisType === 'day-wise' 
                  ? `${developmentData.data.from_date} to ${developmentData.data.to_date}`
                  : `${developmentData.data.months?.join(', ')} ${developmentData.data.year}`
                }
              </span>
            </div>
          </div>


          {/* Development Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {chartData.map((item, index) => (
              <div key={index} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 capitalize">
                  {analysisType === 'day-wise' ? item.date : item.month}
                </h3>
                
                <div className="space-y-4">
                  {/* CRS Channel */}
                  <div className="bg-gray-50 rounded-lg p-4">
                    <h4 className="text-sm font-medium text-gray-700 mb-2">Central Reservation System (134)</h4>
                    <div className="grid grid-cols-3 gap-4">
                      <StatsCard
                        title="Total"
                        value={item.crs.total_bookings}
                        icon={BarChart3}
                        color="blue"
                        change="Total"
                        changeType="increase"
                      />
                      <StatsCard
                        title="Confirmed"
                        value={item.crs.confirmed_bookings}
                        icon={TrendingUp}
                        color="green"
                        change="Confirmed"
                        changeType="increase"
                      />
                      <StatsCard
                        title="Cancelled"
                        value={item.crs.unconfirmed_bookings}
                        icon={TrendingUp}
                        color="orange"
                        change="Cancelled"
                        changeType="decrease"
                      />
                    </div>
                  </div>

                  {/* Booking Engine Channel */}
                  <div className="bg-blue-50 rounded-lg p-4">
                    <h4 className="text-sm font-medium text-gray-700 mb-2">Direct Booking Engine (275)</h4>
                    <div className="grid grid-cols-3 gap-4">
                      <StatsCard
                        title="Total"
                        value={item.bookingEngine.total_bookings}
                        icon={BarChart3}
                        color="blue"
                        change="Total"
                        changeType="increase"
                      />
                      <StatsCard
                        title="Confirmed"
                        value={item.bookingEngine.confirmed_bookings}
                        icon={TrendingUp}
                        color="green"
                        change="Confirmed"
                        changeType="increase"
                      />
                      <StatsCard
                        title="Cancelled"
                        value={item.bookingEngine.unconfirmed_bookings}
                        icon={TrendingUp}
                        color="orange"
                        change="Cancelled"
                        changeType="decrease"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Development Analysis Chart */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">Development Analysis Chart</h3>
            
            <div className="h-96">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey={analysisType === 'day-wise' ? 'date' : 'month'} 
                    tick={{ fontSize: 12 }}
                  />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip 
                    formatter={(value, name) => [
                      value, 
                      name === 'crs' ? 'Central Reservation System' : 'Direct Booking Engine'
                    ]}
                    labelFormatter={(label) => `Period: ${label}`}
                  />
                  <Legend 
                    formatter={(value) => 
                      value === 'crs' ? 'Central Reservation System' : 'Direct Booking Engine'
                    }
                  />
                  <Bar 
                    dataKey="crs.total_bookings" 
                    name="crs" 
                    fill="#3B82F6" 
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar 
                    dataKey="bookingEngine.total_bookings" 
                    name="bookingEngine" 
                    fill="#10B981" 
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Daily Booking Comparison Chart */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">Daily Booking Comparison</h3>
            <p className="text-gray-600 mb-4">Shows confirmed and cancelled bookings for each date</p>
            
            <div className="h-96">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey={analysisType === 'day-wise' ? 'date' : 'month'} 
                    tick={{ fontSize: 12 }}
                    tickFormatter={(value) => {
                      if (analysisType === 'day-wise') {
                        // Format: DD-MM-YYYY
                        return value;
                      } else {
                        // Format: Month name
                        return value.charAt(0).toUpperCase() + value.slice(1);
                      }
                    }}
                  />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip 
                    formatter={(value, name) => [
                      value, 
                      name === 'crsConfirmed' ? 'CRS Confirmed' :
                      name === 'crsCancelled' ? 'CRS Cancelled' :
                      name === 'beConfirmed' ? 'Booking Engine Confirmed' :
                      'Booking Engine Cancelled'
                    ]}
                    labelFormatter={(label) => `Period: ${label}`}
                  />
                  <Legend />
                  <Bar 
                    dataKey="crs.confirmed_bookings" 
                    name="crsConfirmed" 
                    fill="#10B981" 
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar 
                    dataKey="crs.unconfirmed_bookings" 
                    name="crsCancelled" 
                    fill="#F59E0B" 
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar 
                    dataKey="bookingEngine.confirmed_bookings" 
                    name="beConfirmed" 
                    fill="#3B82F6" 
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar 
                    dataKey="bookingEngine.unconfirmed_bookings" 
                    name="beCancelled" 
                    fill="#8B5CF6" 
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}; 