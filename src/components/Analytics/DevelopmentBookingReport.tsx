import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { BarChart3, TrendingUp, RefreshCw, Calendar, Building2, ChevronDown, ArrowUp, ArrowDown, Minus } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line, AreaChart, Area, ScatterChart, Scatter, PieChart, Pie, Cell } from 'recharts';
import { apiService } from '../../services/api';
import { LoadingSpinner } from '../UI/LoadingSpinner';

interface DailyData {
  total_bookings: number;
  confirmed_bookings: number;
  unconfirmed_bookings: number;
  avg_windown: number;
  sum_avg_windows: number;
  final_calculation: number;
}

interface GrowthData {
  date: string;
  total_confirmed: number;
  total_bookings: number;
  confirmed_growth_percent: number;
  confirmed_change: number;
  bookings_change: number;
  is_growth: boolean;
  is_decline: boolean;
  is_stable: boolean;
}

interface ChannelGrowthData {
  date: string;
  confirmed_bookings: number;
  total_bookings: number;
  growth_percent: number;
  confirmed_change: number;
  is_growth: boolean;
  is_decline: boolean;
}

interface RegionData {
  region: string;
  confirmed_bookings: number;
  total_bookings: number;
  crs_data?: DailyData;
  be_data?: DailyData;
}

interface DevelopmentBookingData {
  analysis_type: string;
  from_date: string;
  to_date: string;
  daily_data: {
    [date: string]: {
      "134": DailyData;
      "275": DailyData;
    };
  };
  monthly_data?: {
    [month: string]: {
      "134": DailyData;
      "275": DailyData;
    };
  };
  regions_list?: RegionData[];
  growth_analysis: {
    day_to_day_growth: GrowthData[];
    channel_growth: {
      "134": ChannelGrowthData[];
      "275": ChannelGrowthData[];
    };
    summary: {
      total_days: number;
      growth_days: number;
      decline_days: number;
      stable_days: number;
      overall_growth_percent: number;
    };
  };
}

const DevelopmentBookingReport: React.FC = () => {
  // Analysis type state
  const [analysisType, setAnalysisType] = useState<'day-wise' | 'month-wise' | 'region-wise'>('day-wise');
  
  // Date range state
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  
  // Month/Year state for month-wise analysis
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [selectedMonths, setSelectedMonths] = useState<string[]>(['august', 'september']);
  const [isMonthDropdownOpen, setIsMonthDropdownOpen] = useState(false);

  // Data state
  const [developmentData, setDevelopmentData] = useState<DevelopmentBookingData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [useSmoothedData, setUseSmoothedData] = useState(true);
  const [stableData, setStableData] = useState<DevelopmentBookingData | null>(null);
  const [chartDataVersion, setChartDataVersion] = useState(0);
  const [staticChartKey, setStaticChartKey] = useState(0);
  const [angledChartKey, setAngledChartKey] = useState(0);
  const lastStableDataRef = useRef<DevelopmentBookingData | null>(null);
  const chartRenderTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [isChartFrozen, setIsChartFrozen] = useState(false);
  const frozenChartDataRef = useRef<any>(null);

  // Date utility functions
  const setToToday = useCallback(() => {
    const today = new Date().toISOString().split('T')[0];
    setToDate(today);
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    setFromDate(weekAgo.toISOString().split('T')[0]);
  }, []);


  // Convert date from YYYY-MM-DD to DD-MM-YYYY for backend
  const convertDateForBackend = useCallback((dateStr: string): string => {
    const [year, month, day] = dateStr.split('-');
    return `${day}-${month}-${year}`;
  }, []);

  // Convert growth data to pie chart format
  const convertToPieData = useCallback((data: any[], dataKey: string) => {
    if (!data || data.length === 0) return [];
    
    const growthCounts = {
      positive: 0,
      negative: 0,
      neutral: 0
    };
    
    data.forEach(item => {
      const value = item[dataKey] || 0;
      if (value > 0) {
        growthCounts.positive++;
      } else if (value < 0) {
        growthCounts.negative++;
      } else {
        growthCounts.neutral++;
      }
    });
    
    return [
      { name: 'Growth', value: growthCounts.positive, color: '#10b981' },
      { name: 'Decline', value: growthCounts.negative, color: '#ef4444' },
      { name: 'Stable', value: growthCounts.neutral, color: '#6b7280' }
    ].filter(item => item.value > 0);
  }, []);

  // Convert channel growth data to pie chart format
  const convertChannelGrowthToPieData = useCallback((data: any[]) => {
    if (!data || data.length === 0) return [];
    
    const crsGrowth = data.filter(item => (item.crsGrowthPercent || 0) > 0).length;
    const beGrowth = data.filter(item => (item.beGrowthPercent || 0) > 0).length;
    const crsDecline = data.filter(item => (item.crsGrowthPercent || 0) < 0).length;
    const beDecline = data.filter(item => (item.beGrowthPercent || 0) < 0).length;
    
    return [
      { name: 'CRS Growth', value: crsGrowth, color: '#8b5cf6' },
      { name: 'CRS Decline', value: crsDecline, color: '#a855f7' },
      { name: 'BE Growth', value: beGrowth, color: '#f59e0b' },
      { name: 'BE Decline', value: beDecline, color: '#d97706' }
    ].filter(item => item.value > 0);
  }, []);

  // Fetch development booking data
  const fetchDevelopmentData = useCallback(async () => {
    if (analysisType === 'day-wise' || analysisType === 'region-wise') {
      if (!fromDate || !toDate) {
        setError('Please select both from and to dates');
        return;
      }
    } else if (analysisType === 'month-wise') {
      if (!selectedYear || selectedMonths.length === 0) {
        setError('Please select year and months');
        return;
      }
    }

    setIsLoading(true);
    setError(null);

    try {
      let response;
      
      if (analysisType === 'day-wise') {
        response = await apiService.post('/api/development-booking/day-wise', {
          from_date: convertDateForBackend(fromDate),
          to_date: convertDateForBackend(toDate)
        });
      } else if (analysisType === 'month-wise') {
        response = await apiService.post('/api/development-booking/month-wise', {
          year: selectedYear,
          months: selectedMonths
        });
      } else if (analysisType === 'region-wise') {
        response = await apiService.post('/api/development-booking/region-wise', {
          from_date: convertDateForBackend(fromDate),
          to_date: convertDateForBackend(toDate)
        });
      }

      console.log('📊 Development Booking API Response:', response);

      if (response.success && response.data) {
        console.log('📊 Region-wise data structure:', {
          analysisType,
          regionsList: response.data.regions_list,
          regionsCount: response.data.regions_list?.length || 0
        });
        setDevelopmentData(response.data);
        setError(null);
      } else {
        setError('Failed to fetch development booking data');
      }
    } catch (error) {
      console.error('Error fetching development booking data:', error);
      setError('Failed to fetch development booking data');
    } finally {
      setIsLoading(false);
    }
  }, [analysisType, fromDate, toDate, selectedYear, selectedMonths, convertDateForBackend]);

  // Ultra-aggressive data stability with chart freezing
  useEffect(() => {
    if (developmentData && !isLoading) {
      // Clear any existing timeout
      if (chartRenderTimeoutRef.current) {
        clearTimeout(chartRenderTimeoutRef.current);
      }
      
      // Freeze charts immediately to prevent blinking
      setIsChartFrozen(true);
      
      // Only update if data actually changed using ref for better comparison
      const dataChanged = JSON.stringify(developmentData) !== JSON.stringify(lastStableDataRef.current);
      
      if (dataChanged) {
        chartRenderTimeoutRef.current = setTimeout(() => {
          lastStableDataRef.current = developmentData;
          setStableData(developmentData);
          setChartDataVersion(prev => prev + 1);
          setStaticChartKey(prev => prev + 1);
          setAngledChartKey(prev => prev + 1);
          
          // Unfreeze charts after data is stable
          setTimeout(() => {
            setIsChartFrozen(false);
          }, 300);
        }, 200); // Even longer debounce for maximum stability
      } else {
        // If no data change, unfreeze immediately
        setTimeout(() => {
          setIsChartFrozen(false);
        }, 100);
      }
    }
    
    return () => {
      if (chartRenderTimeoutRef.current) {
        clearTimeout(chartRenderTimeoutRef.current);
      }
    };
  }, [developmentData, isLoading]);

  // Prevent chart updates during rapid data changes
  const [isDataStable, setIsDataStable] = useState(false);
  
  useEffect(() => {
    if (stableData) {
      setIsDataStable(true);
    } else {
      setIsDataStable(false);
    }
  }, [stableData]);

  // Generate chart data for growth analysis with smoothing
  const growthChartData = useMemo(() => {
    // Only use stable data to prevent chart blinking
    if (isLoading || !isDataStable || !stableData) {
      return [];
    }
    
    const data = stableData;
    
    if (analysisType === 'day-wise') {
      if (!data?.growth_analysis?.day_to_day_growth) {
        return [];
      }

      const rawData = data.growth_analysis.day_to_day_growth.map(item => ({
        date: item.date,
        totalConfirmed: item.total_confirmed,
        totalBookings: item.total_bookings,
        growthPercent: item.confirmed_growth_percent,
        confirmedChange: item.confirmed_change,
        bookingsChange: item.bookings_change,
        isGrowth: item.is_growth,
        isDecline: item.is_decline,
        isStable: item.is_stable
      }));

      // Apply smoothing to growth percentage for more stable charts
      const smoothedData = rawData.map((item, index) => {
        if (index === 0) return item;
        
        // Simple moving average for smoothing (3-point average)
        const prevIndex = Math.max(0, index - 1);
        const nextIndex = Math.min(rawData.length - 1, index + 1);
        
        const smoothedGrowth = (
          rawData[prevIndex].growthPercent + 
          item.growthPercent + 
          rawData[nextIndex].growthPercent
        ) / 3;

        // Limit extreme values to make charts more stable
        const limitedGrowth = Math.max(-100, Math.min(100, smoothedGrowth));
        const limitedOriginal = Math.max(-100, Math.min(100, item.growthPercent));

        return {
          ...item,
          growthPercent: useSmoothedData ? Math.round(limitedGrowth * 10) / 10 : limitedOriginal,
          originalGrowthPercent: limitedOriginal // Keep original for reference
        };
      });

      return smoothedData;
    } else if (analysisType === 'month-wise') {
      if (!data?.monthly_data) {
        return [];
      }

      const months = Object.keys(data.monthly_data).sort();
      const rawData = months.map((month, index) => {
        const monthData = data.monthly_data[month];
        const totalConfirmed = (monthData["134"]?.confirmed_bookings || 0) + (monthData["275"]?.confirmed_bookings || 0);
        const totalBookings = (monthData["134"]?.total_bookings || 0) + (monthData["275"]?.total_bookings || 0);
        
        // Calculate growth from previous month
        let growthPercent = 0;
        let confirmedChange = 0;
        let isGrowth = false;
        let isDecline = false;
        let isStable = false;

        if (index > 0) {
          const prevMonth = months[index - 1];
          const prevMonthData = data.monthly_data[prevMonth];
          const prevTotalConfirmed = (prevMonthData["134"]?.confirmed_bookings || 0) + (prevMonthData["275"]?.confirmed_bookings || 0);
          
          confirmedChange = totalConfirmed - prevTotalConfirmed;
          if (prevTotalConfirmed > 0) {
            growthPercent = (confirmedChange / prevTotalConfirmed) * 100;
          }
          
          isGrowth = confirmedChange > 0;
          isDecline = confirmedChange < 0;
          isStable = confirmedChange === 0;
        }

        return {
          date: month,
          totalConfirmed: totalConfirmed,
          totalBookings: totalBookings,
          growthPercent: growthPercent,
          confirmedChange: confirmedChange,
          bookingsChange: 0, // Not calculated for month-wise
          isGrowth: isGrowth,
          isDecline: isDecline,
          isStable: isStable
        };
      });

      return rawData;
    } else if (analysisType === 'region-wise') {
      // Region-wise analysis - generate growth data from regions data
      if (!data?.regions_list) {
        return [];
      }

      const regions = data.regions_list;
      const rawData = regions.map((region, index) => {
        const totalConfirmed = region.confirmed_bookings;
        const totalBookings = region.total_bookings;
        
        // Calculate growth from previous region (by total confirmed bookings)
        let growthPercent = 0;
        let confirmedChange = 0;
        let isGrowth = false;
        let isDecline = false;
        let isStable = false;

        if (index > 0) {
          const prevRegion = regions[index - 1];
          const prevTotalConfirmed = prevRegion.confirmed_bookings;
          
          confirmedChange = totalConfirmed - prevTotalConfirmed;
          if (prevTotalConfirmed > 0) {
            growthPercent = (confirmedChange / prevTotalConfirmed) * 100;
          }
          
          isGrowth = confirmedChange > 0;
          isDecline = confirmedChange < 0;
          isStable = confirmedChange === 0;
        }

        return {
          date: region.region,
          totalConfirmed: totalConfirmed,
          totalBookings: totalBookings,
          growthPercent: growthPercent,
          confirmedChange: confirmedChange,
          bookingsChange: 0, // Not calculated for region-wise
          isGrowth: isGrowth,
          isDecline: isDecline,
          isStable: isStable
        };
      });

      return rawData;
    } else {
      // Default case - return empty array
      return [];
    }
  }, [stableData, isDataStable, useSmoothedData, analysisType, isLoading]);

  // Memoize chart data to prevent unnecessary re-renders
  const memoizedGrowthChartData = useMemo(() => {
    return growthChartData;
  }, [growthChartData]);

  // Generate channel comparison chart data
  const channelChartData = useMemo(() => {
    if (analysisType === 'day-wise') {
      if (!developmentData?.daily_data) {
        return [];
      }

      const dates = Object.keys(developmentData.daily_data).sort();
      return dates.map(date => {
        const dayData = developmentData.daily_data[date];
        return {
          date: date,
          crsConfirmed: dayData["134"]?.confirmed_bookings || 0,
          crsTotal: dayData["134"]?.total_bookings || 0,
          beConfirmed: dayData["275"]?.confirmed_bookings || 0,
          beTotal: dayData["275"]?.total_bookings || 0,
          crsAvgWindow: dayData["134"]?.avg_windown || 0,
          beAvgWindow: dayData["275"]?.avg_windown || 0
        };
      });
    } else if (analysisType === 'month-wise') {
      // Month-wise analysis
      if (!developmentData?.monthly_data) {
        return [];
      }

      const months = Object.keys(developmentData.monthly_data).sort();
      return months.map(month => {
        const monthData = developmentData.monthly_data[month];
        return {
          date: month,
          crsConfirmed: monthData["134"]?.confirmed_bookings || 0,
          crsTotal: monthData["134"]?.total_bookings || 0,
          beConfirmed: monthData["275"]?.confirmed_bookings || 0,
          beTotal: monthData["275"]?.total_bookings || 0,
          crsAvgWindow: monthData["134"]?.avg_windown || 0,
          beAvgWindow: monthData["275"]?.avg_windown || 0
        };
      });
    } else if (analysisType === 'region-wise') {
      // Region-wise analysis - generate channel comparison data from regions
      if (!developmentData?.regions_list) {
        return [];
      }

      const regions = developmentData.regions_list;
      return regions.map(region => {
        return {
          date: region.region,
          crsConfirmed: region.crs_data?.confirmed_bookings || 0,
          crsTotal: region.crs_data?.total_bookings || 0,
          beConfirmed: region.be_data?.confirmed_bookings || 0,
          beTotal: region.be_data?.total_bookings || 0,
          crsAvgWindow: region.crs_data?.avg_windown || 0,
          beAvgWindow: region.be_data?.avg_windown || 0
        };
      });
    } else {
      // Default case - return empty array
      return [];
    }
  }, [developmentData, analysisType]);

  // Generate channel growth chart data with smoothing
  const channelGrowthChartData = useMemo(() => {
    // Use stable data to prevent chart blinking
    if (isLoading || !isDataStable || !stableData) {
      return [];
    }
    
    const data = stableData;
    
    if (analysisType === 'day-wise') {
      if (!data?.growth_analysis?.channel_growth) {
        return [];
      }

      const dates = Object.keys(data.daily_data || {}).sort();
      const rawData = dates.map((date, index) => {
        const crsGrowth = data.growth_analysis.channel_growth["134"][index];
        const beGrowth = data.growth_analysis.channel_growth["275"][index];
        
        return {
          date: date,
          crsGrowthPercent: crsGrowth?.growth_percent || 0,
          beGrowthPercent: beGrowth?.growth_percent || 0,
          crsConfirmedChange: crsGrowth?.confirmed_change || 0,
          beConfirmedChange: beGrowth?.confirmed_change || 0,
          crsIsGrowth: crsGrowth?.is_growth || false,
          beIsGrowth: beGrowth?.is_growth || false
        };
      });

      // Apply smoothing to both channel growth percentages
      const smoothedData = rawData.map((item, index) => {
        if (index === 0) return item;
        
        // Simple moving average for smoothing (3-point average)
        const prevIndex = Math.max(0, index - 1);
        const nextIndex = Math.min(rawData.length - 1, index + 1);
        
        const smoothedCrsGrowth = (
          rawData[prevIndex].crsGrowthPercent + 
          item.crsGrowthPercent + 
          rawData[nextIndex].crsGrowthPercent
        ) / 3;

        const smoothedBeGrowth = (
          rawData[prevIndex].beGrowthPercent + 
          item.beGrowthPercent + 
          rawData[nextIndex].beGrowthPercent
        ) / 3;

        // Limit extreme values to make charts more stable
        const limitedCrsGrowth = Math.max(-100, Math.min(100, smoothedCrsGrowth));
        const limitedBeGrowth = Math.max(-100, Math.min(100, smoothedBeGrowth));
        const limitedOriginalCrs = Math.max(-100, Math.min(100, item.crsGrowthPercent));
        const limitedOriginalBe = Math.max(-100, Math.min(100, item.beGrowthPercent));

        return {
          ...item,
          crsGrowthPercent: useSmoothedData ? Math.round(limitedCrsGrowth * 10) / 10 : limitedOriginalCrs,
          beGrowthPercent: useSmoothedData ? Math.round(limitedBeGrowth * 10) / 10 : limitedOriginalBe,
          originalCrsGrowthPercent: limitedOriginalCrs,
          originalBeGrowthPercent: limitedOriginalBe
        };
      });

      return smoothedData;
    } else if (analysisType === 'month-wise') {
      // Month-wise analysis - generate channel growth data from monthly data
      if (!data?.monthly_data) {
        return [];
      }

      const months = Object.keys(data.monthly_data).sort();
      return months.map((month, index) => {
        const monthData = data.monthly_data[month];
        const crsConfirmed = monthData["134"]?.confirmed_bookings || 0;
        const beConfirmed = monthData["275"]?.confirmed_bookings || 0;
        
        // Calculate growth from previous month for each channel
        let crsGrowthPercent = 0;
        let beGrowthPercent = 0;
        let crsConfirmedChange = 0;
        let beConfirmedChange = 0;
        let crsIsGrowth = false;
        let beIsGrowth = false;

        if (index > 0) {
          const prevMonth = months[index - 1];
          const prevMonthData = data.monthly_data[prevMonth];
          const prevCrsConfirmed = prevMonthData["134"]?.confirmed_bookings || 0;
          const prevBeConfirmed = prevMonthData["275"]?.confirmed_bookings || 0;
          
          crsConfirmedChange = crsConfirmed - prevCrsConfirmed;
          beConfirmedChange = beConfirmed - prevBeConfirmed;
          
          if (prevCrsConfirmed > 0) {
            crsGrowthPercent = (crsConfirmedChange / prevCrsConfirmed) * 100;
          }
          if (prevBeConfirmed > 0) {
            beGrowthPercent = (beConfirmedChange / prevBeConfirmed) * 100;
          }
          
          crsIsGrowth = crsConfirmedChange > 0;
          beIsGrowth = beConfirmedChange > 0;
        }

        return {
          date: month,
          crsGrowthPercent: Math.max(-100, Math.min(100, crsGrowthPercent)),
          beGrowthPercent: Math.max(-100, Math.min(100, beGrowthPercent)),
          crsConfirmedChange: crsConfirmedChange,
          beConfirmedChange: beConfirmedChange,
          crsIsGrowth: crsIsGrowth,
          beIsGrowth: beIsGrowth
        };
      });
    } else if (analysisType === 'region-wise') {
      // Region-wise analysis - generate channel growth data from regions
      if (!data?.regions_list) {
        return [];
      }

      const regions = data.regions_list;
      return regions.map((region, index) => {
        const crsConfirmed = region.crs_data?.confirmed_bookings || 0;
        const beConfirmed = region.be_data?.confirmed_bookings || 0;
        
        // Calculate growth from previous region for each channel
        let crsGrowthPercent = 0;
        let beGrowthPercent = 0;
        let crsConfirmedChange = 0;
        let beConfirmedChange = 0;
        let crsIsGrowth = false;
        let beIsGrowth = false;

        if (index > 0) {
          const prevRegion = regions[index - 1];
          const prevCrsConfirmed = prevRegion.crs_data?.confirmed_bookings || 0;
          const prevBeConfirmed = prevRegion.be_data?.confirmed_bookings || 0;
          
          crsConfirmedChange = crsConfirmed - prevCrsConfirmed;
          beConfirmedChange = beConfirmed - prevBeConfirmed;
          
          if (prevCrsConfirmed > 0) {
            crsGrowthPercent = (crsConfirmedChange / prevCrsConfirmed) * 100;
          }
          if (prevBeConfirmed > 0) {
            beGrowthPercent = (beConfirmedChange / prevBeConfirmed) * 100;
          }
          
          crsIsGrowth = crsConfirmedChange > 0;
          beIsGrowth = beConfirmedChange > 0;
        }

        return {
          date: region.region,
          crsGrowthPercent: Math.max(-100, Math.min(100, crsGrowthPercent)),
          beGrowthPercent: Math.max(-100, Math.min(100, beGrowthPercent)),
          crsConfirmedChange: crsConfirmedChange,
          beConfirmedChange: beConfirmedChange,
          crsIsGrowth: crsIsGrowth,
          beIsGrowth: beIsGrowth
        };
      });
    } else {
      // Default case - return empty array
      return [];
    }
  }, [stableData, isDataStable, useSmoothedData, analysisType, isLoading]);

  // Ultra-stable XAxis component that never re-renders
  const StaticXAxis = useCallback((props: any) => (
    <XAxis 
      {...props}
      tick={{ fontSize: 12, fill: '#374151' }}
      interval="preserveStartEnd"
      tickLine={false}
      axisLine={false}
      tickFormatter={(value: any) => {
        // Ensure consistent date formatting
        if (typeof value === 'string' && value.includes('-')) {
          return value;
        }
        return value;
      }}
    />
  ), []);

  // Memoized XAxis component to prevent re-rendering
  const MemoizedXAxis = useMemo(() => {
    return React.memo(StaticXAxis);
  }, [StaticXAxis]);

  // Ultra-stable XAxis for angled labels - never re-renders
  const UltraStableAngledXAxis = useMemo(() => {
    return React.memo((props: any) => (
      <XAxis 
        {...props}
        tick={{ fontSize: 12, fill: '#374151' }}
        angle={-45}
        textAnchor="end"
        height={60}
        interval="preserveStartEnd"
        tickLine={false}
        axisLine={false}
        tickFormatter={(value: any) => {
          // Ensure consistent date formatting for angled labels
          if (typeof value === 'string' && value.includes('-')) {
            return value;
          }
          return value;
        }}
      />
    ), (prevProps, nextProps) => {
      // Never re-render unless dataKey changes
      return prevProps.dataKey === nextProps.dataKey;
    });
  }, []);

  // Ultra-stable chart data with freezing mechanism
  const memoizedChartData = useMemo(() => {
    // If charts are frozen, return the last stable data
    if (isChartFrozen && frozenChartDataRef.current) {
      return frozenChartDataRef.current;
    }
    
    const chartData = {
      growthChartData,
      channelChartData,
      channelGrowthChartData
    };
    
    // Store the current data for freezing
    frozenChartDataRef.current = chartData;
    
    return chartData;
  }, [growthChartData, channelChartData, channelGrowthChartData, isChartFrozen]);

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">

        {/* Analysis Type Selection */}
        <div className="bg-white rounded-lg shadow-sm mb-6 p-4">
          <h2 className="text-sm font-medium text-gray-700 mb-3">Analysis Type</h2>
          <div className="flex space-x-3">
            <button
              onClick={() => setAnalysisType('day-wise')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                analysisType === 'day-wise'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Day Wise
            </button>
            <button
              onClick={() => setAnalysisType('month-wise')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                analysisType === 'month-wise'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Month Wise
            </button>
            <button
              onClick={() => setAnalysisType('region-wise')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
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
        <div className="bg-white rounded-lg shadow-sm mb-6 p-4">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">
            {analysisType === 'day-wise' ? 'Date Range' : analysisType === 'month-wise' ? 'Month/Year Selection' : 'Date Range'}
          </h2>
          
          {analysisType === 'day-wise' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  From Date
                </label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  max={toDate}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  To Date
                </label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  min={fromDate}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          ) : analysisType === 'month-wise' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Year
                </label>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {[2023, 2024, 2025, 2026].map(year => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Months
                </label>
                <div className="relative">
                  <div
                    onClick={() => setIsMonthDropdownOpen(!isMonthDropdownOpen)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer bg-white flex items-center justify-between"
                  >
                    <span className={selectedMonths.length === 0 ? 'text-gray-400' : 'text-gray-900'}>
                      {selectedMonths.length === 0 
                        ? 'Select months...' 
                        : selectedMonths.map(month => month.charAt(0).toUpperCase() + month.slice(1)).join(', ')
                      }
                    </span>
                    <ChevronDown className="w-4 h-4 text-gray-400" />
                  </div>
                  
                  {isMonthDropdownOpen && (
                    <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-48 overflow-y-auto">
                      <div className="px-3 py-2 border-b border-gray-200">
                        <button
                          onClick={() => setSelectedMonths([])}
                          className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                        >
                          Clear All
                        </button>
                      </div>
                      {['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'].map(month => (
                        <label key={month} className="flex items-center px-3 py-2 hover:bg-gray-50 cursor-pointer">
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
                            className="mr-2 w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span className="text-sm text-gray-900">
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
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  From Date
                </label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  max={toDate}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  To Date
                </label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  min={fromDate}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          ) : null}

          <div className="mt-4 flex items-center gap-3">
            <button
              onClick={fetchDevelopmentData}
              disabled={isLoading || (analysisType === 'day-wise' && (!fromDate || !toDate)) || (analysisType === 'month-wise' && (!selectedYear || selectedMonths.length === 0)) || (analysisType === 'region-wise' && (!fromDate || !toDate))}
              className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isLoading ? <LoadingSpinner size="sm" /> : <RefreshCw className="w-4 h-4" />}
              {isLoading ? 'Loading...' : `Fetch ${analysisType === 'day-wise' ? 'Day' : analysisType === 'month-wise' ? 'Month' : 'Region'} Analysis`}
            </button>
            
            {analysisType === 'day-wise' && (
              <div className="flex gap-2">
                <button
                  onClick={setToToday}
                  className="px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200"
                >
                  Last 7 Days
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-6">
            <p className="text-red-800">{error}</p>
            <button 
              onClick={() => setError(null)}
              className="mt-2 text-sm text-red-600 hover:text-red-800 underline"
            >
              Clear Error
            </button>
          </div>
        )}

        {/* Results */}
        {developmentData && (
          <div className="space-y-6">
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white rounded-lg shadow-sm p-6">
                <div className="flex items-center">
                  <div className="p-2 rounded-lg bg-blue-100">
                    <Calendar className="w-6 h-6 text-blue-600" />
                  </div>
                  <div className="ml-3">
                    <p className="text-sm font-medium text-gray-500">
                      {analysisType === 'day-wise' ? 'Total Days' : analysisType === 'month-wise' ? 'Total Months' : 'Total Regions'}
                    </p>
                    <p className="text-2xl font-bold text-gray-900">
                      {analysisType === 'day-wise' 
                        ? developmentData.growth_analysis.summary.total_days
                        : analysisType === 'month-wise'
                        ? Object.keys(developmentData.monthly_data || {}).length
                        : developmentData.regions_list?.length || 0
                      }
                    </p>
                    {analysisType === 'region-wise' && (!developmentData.regions_list || developmentData.regions_list.length === 0) && (
                      <p className="text-xs text-gray-400 mt-1">
                        No region data available
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm p-6">
                <div className="flex items-center">
                  <div className="p-2 rounded-lg bg-green-100">
                    <ArrowUp className="w-6 h-6 text-green-600" />
                  </div>
                  <div className="ml-3">
                    <p className="text-sm font-medium text-gray-500">
                      {analysisType === 'day-wise' ? 'Growth Days' : analysisType === 'month-wise' ? 'Growth Months' : 'Growth Regions'}
                    </p>
                    <p className="text-2xl font-bold text-green-600">
                      {analysisType === 'day-wise' 
                        ? developmentData.growth_analysis.summary.growth_days
                        : analysisType === 'month-wise'
                        ? memoizedChartData.growthChartData.filter(item => item.isGrowth).length
                        : analysisType === 'region-wise'
                        ? memoizedChartData.growthChartData.filter(item => item.isGrowth).length
                        : 0
                      }
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm p-6">
                <div className="flex items-center">
                  <div className="p-2 rounded-lg bg-red-100">
                    <ArrowDown className="w-6 h-6 text-red-600" />
                  </div>
                  <div className="ml-3">
                    <p className="text-sm font-medium text-gray-500">
                      {analysisType === 'day-wise' ? 'Decline Days' : analysisType === 'month-wise' ? 'Decline Months' : 'Decline Regions'}
                    </p>
                    <p className="text-2xl font-bold text-red-600">
                      {analysisType === 'day-wise' 
                        ? developmentData.growth_analysis.summary.decline_days
                        : analysisType === 'month-wise'
                        ? memoizedChartData.growthChartData.filter(item => item.isDecline).length
                        : analysisType === 'region-wise'
                        ? memoizedChartData.growthChartData.filter(item => item.isDecline).length
                        : 0
                      }
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm p-6">
                <div className="flex items-center">
                  <div className="p-2 rounded-lg bg-yellow-100">
                    <TrendingUp className="w-6 h-6 text-yellow-600" />
                  </div>
                  <div className="ml-3">
                    <p className="text-sm font-medium text-gray-500">Overall Growth</p>
                    <p className="text-2xl font-bold text-yellow-600">
                      {analysisType === 'day-wise' 
                        ? developmentData.growth_analysis.summary.overall_growth_percent.toFixed(1)
                        : memoizedChartData.growthChartData.length > 1 
                          ? memoizedChartData.growthChartData[memoizedChartData.growthChartData.length - 1].growthPercent.toFixed(1)
                          : 0
                      }%
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Charts */}
            <div className={`grid grid-cols-1 lg:grid-cols-2 gap-6 ${isChartFrozen ? 'pointer-events-none opacity-90' : ''}`}>
              {isChartFrozen && (
                <div className="absolute inset-0 z-10 flex items-center justify-center bg-white bg-opacity-75">
                  <div className="flex items-center space-x-2 text-gray-600">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                    <span className="text-sm">Updating charts...</span>
                  </div>
                </div>
              )}
              {/* Growth Trend Chart */}
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  {analysisType === 'day-wise' ? 'Confirmed Bookings Growth Trend' : 'Monthly Confirmed Bookings Growth Trend'}
                </h3>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={memoizedChartData.growthChartData} key={`trend-chart-${staticChartKey}`}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <MemoizedXAxis dataKey="date" />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Area 
                      type="monotone" 
                      dataKey="totalConfirmed" 
                      stroke="#3b82f6" 
                      fill="#3b82f6" 
                      fillOpacity={0.3}
                      name="Confirmed Bookings"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Channel Comparison Chart */}
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  {analysisType === 'day-wise' ? 'Channel Performance Comparison' : 'Monthly Channel Performance Comparison'}
                </h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={memoizedChartData.channelChartData} key={`bar-chart-${staticChartKey}`}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <MemoizedXAxis dataKey="date" />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="crsConfirmed" fill="#8b5cf6" name="CRS (134)" />
                    <Bar dataKey="beConfirmed" fill="#f59e0b" name="Booking Engine (275)" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Additional Charts */}
            <>
              {/* Growth Percentage Chart - More Stable */}
              {isDataStable && stableData && (
                <div className="bg-white rounded-lg shadow-sm p-6" key={`growth-chart-${angledChartKey}`}>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    {analysisType === 'day-wise' ? 'Day-to-Day Growth Percentage' : 
                     analysisType === 'month-wise' ? 'Month-to-Month Growth Percentage' : 
                     'Region-to-Region Growth Percentage'}
                  </h3>
                  <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={memoizedChartData.growthChartData} key={`area-chart-${angledChartKey}`}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <UltraStableAngledXAxis dataKey="date" />
                      <YAxis 
                        domain={['dataMin - 10', 'dataMax + 10']}
                        tick={{ fontSize: 12 }}
                        tickFormatter={(value) => `${value}%`}
                      />
                      <Tooltip 
                        formatter={(value: any, name: string) => [
                          `${value > 0 ? '+' : ''}${value.toFixed(1)}%`, 
                          name
                        ]}
                        labelStyle={{ color: '#374151' }}
                      />
                      <Area 
                        type="monotone" 
                        dataKey="growthPercent" 
                        stroke="#10b981" 
                        fill="#10b981"
                        fillOpacity={0.3}
                        strokeWidth={2}
                        name="Growth %"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                  <div className="mt-2 flex items-center justify-between">
                    <div className="text-sm text-gray-600">
                      <p>• Area chart shows growth percentage trends over time</p>
                      <p>• Green area: Growth percentage, filled area shows magnitude</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <label className="flex items-center text-sm text-gray-700">
                        <input
                          type="checkbox"
                          checked={useSmoothedData}
                          onChange={(e) => setUseSmoothedData(e.target.checked)}
                          className="mr-2 w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        Smooth Data
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* Channel Growth Comparison - More Stable */}
              {isDataStable && stableData && (
                <div className="bg-white rounded-lg shadow-sm p-6" key={`channel-chart-${angledChartKey}`}>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    {analysisType === 'day-wise' ? 'Channel Growth Comparison' : 'Monthly Channel Growth Comparison'}
                  </h3>
                  <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={memoizedChartData.channelGrowthChartData} key={`channel-area-chart-${angledChartKey}`}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <UltraStableAngledXAxis dataKey="date" />
                      <YAxis 
                        domain={['dataMin - 15', 'dataMax + 15']}
                        tick={{ fontSize: 12 }}
                        tickFormatter={(value) => `${value}%`}
                      />
                      <Tooltip 
                        formatter={(value: any, name: string) => [
                          `${value > 0 ? '+' : ''}${value.toFixed(1)}%`, 
                          name
                        ]}
                        labelStyle={{ color: '#374151' }}
                      />
                      <Legend />
                      <Area 
                        type="monotone" 
                        dataKey="crsGrowthPercent" 
                        stackId="1"
                        stroke="#8b5cf6" 
                        fill="#8b5cf6"
                        fillOpacity={0.3}
                        strokeWidth={2}
                        name="CRS Growth %"
                      />
                      <Area 
                        type="monotone" 
                        dataKey="beGrowthPercent" 
                        stackId="1"
                        stroke="#f59e0b" 
                        fill="#f59e0b"
                        fillOpacity={0.3}
                        strokeWidth={2}
                        name="Booking Engine Growth %"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                  <div className="mt-2 text-sm text-gray-600">
                    <p>• Area chart shows channel growth comparison over time</p>
                    <p>• Purple area: CRS Growth %, Orange area: Booking Engine Growth %</p>
                  </div>
                </div>
              )}
            </>

            {/* Detailed Data Table */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Detailed Growth Analysis</h3>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Confirmed</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Growth %</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Change</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {memoizedChartData.growthChartData.map((item, index) => (
                      <tr key={index}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {item.date}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {item.totalConfirmed.toLocaleString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {item.growthPercent > 0 ? '+' : ''}{item.growthPercent.toFixed(1)}%
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {item.confirmedChange > 0 ? '+' : ''}{item.confirmedChange}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            item.isGrowth 
                              ? 'bg-green-100 text-green-800' 
                              : item.isDecline 
                                ? 'bg-red-100 text-red-800'
                                : 'bg-gray-100 text-gray-800'
                          }`}>
                            {item.isGrowth ? (
                              <>
                                <ArrowUp className="w-3 h-3 mr-1" />
                                Growth
                              </>
                            ) : item.isDecline ? (
                              <>
                                <ArrowDown className="w-3 h-3 mr-1" />
                                Decline
                              </>
                            ) : (
                              <>
                                <Minus className="w-3 h-3 mr-1" />
                                Stable
                              </>
                            )}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!developmentData && !isLoading && !error && (
          <div className="bg-gray-50 border border-gray-200 rounded-md p-8 text-center">
            <TrendingUp className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">
              Click "Fetch Analysis" to load development booking data
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default DevelopmentBookingReport;

