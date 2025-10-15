import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { Calendar, TrendingUp, Users } from 'lucide-react';
import { StatsCard } from '../UI/StatsCard';
import { PropertySelect } from '../UI/PropertySelect';
import { apiService } from '../../services/api';
import { exchangeRateService } from '../../services/exchangeRateApi';
import { Property } from '../../types/api';
import { propertyGroups, getGroupById } from '../../data/propertyGroups';
import { useDataContext } from '../../contexts/DataContext';
import { useApiWithCache } from '../../hooks/useApiWithCache';

// Helper to get yesterday's date in YYYY-MM-DD format
function getYesterdayYYYYMMDD() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export const DashboardSummary: React.FC = React.memo(() => {
  const [propertyId, setPropertyId] = useState<string | string[]>('ALL');
  const [type, setType] = useState<'cd' | 'sd'>('cd');
  const [product, setProduct] = useState('max'); // Product filter - default to max
  const [dateRange, setDateRange] = useState({
    from_date: getYesterdayYYYYMMDD(),
    to_date: getYesterdayYYYYMMDD()
  });
  
  // New state for property group functionality
  const [selectionMode, setSelectionMode] = useState<'all' | 'group'>('all');
  const [selectedGroupId, setSelectedGroupId] = useState<string>('');
  
  // Property filtering state
  const [productFilteredProperties, setProductFilteredProperties] = useState<Property[]>([]);
  const [propertyLoading, setPropertyLoading] = useState(false);
  
  
  // Data context for sharing dashboard data
  const { 
    setDashboardData,
    setIsDashboardDataLoaded
  } = useDataContext();

  // Memoized filtered properties to prevent unnecessary recalculations
  const filteredProperties = useMemo(() => {
    let baseProperties = productFilteredProperties;
    
    if (!baseProperties || baseProperties.length === 0) {
      return [];
    }
    
    if (selectionMode === 'group' && selectedGroupId) {
      const selectedGroup = getGroupById(selectedGroupId);
      if (selectedGroup) {
        // For group mode, create virtual properties for all group property IDs
        // This ensures we show all properties in the group, even if they're not in the main properties list
        const groupProperties = selectedGroup.propertyIds.map(propertyId => {
          // Try to find the property in the base properties first
          const existingProperty = baseProperties.find(p => p.id === propertyId);
          if (existingProperty) {
            return existingProperty;
          }
          // If not found, create a virtual property
          return {
            id: propertyId,
            name: `Property ${propertyId}`
          };
        });
        console.log(`🏢 Group ${selectedGroup.name}: Found ${groupProperties.length} properties (${selectedGroup.propertyIds.length} total in group)`);
        return groupProperties;
      }
    }
    
    return baseProperties;
  }, [productFilteredProperties, selectionMode, selectedGroupId]);
      
  // Memoized API call function for dashboard data
  const fetchDashboardData = useCallback(async () => {
    if (selectionMode === 'group' && !selectedGroupId) {
      return null;
    }
    
    // Handle group-based requests
    if (selectionMode === 'group' && selectedGroupId) {
      const selectedGroup = getGroupById(selectedGroupId);
      if (!selectedGroup) {
        return null;
      }
      
      // Determine which properties to send based on user selection
      let propertiesToSend: string[];
      
      if (propertyId === "ALL") {
        // User selected "All" - send all properties in the group
        propertiesToSend = selectedGroup.propertyIds;
        console.log(`🏢 Group ${selectedGroup.name}: Sending ALL ${propertiesToSend.length} properties`);
      } else if (Array.isArray(propertyId) && propertyId.length > 0) {
        // User selected specific properties - send only those
        propertiesToSend = propertyId;
        console.log(`🏢 Group ${selectedGroup.name}: Sending ${propertiesToSend.length} selected properties:`, propertiesToSend);
      } else if (typeof propertyId === 'string' && propertyId !== 'ALL' && propertyId !== '') {
        // User selected a single property
        propertiesToSend = [propertyId];
        console.log(`🏢 Group ${selectedGroup.name}: Sending single property:`, propertyId);
      } else {
        // No specific properties selected - send all properties in the group by default
        propertiesToSend = selectedGroup.propertyIds;
        console.log(`🏢 Group ${selectedGroup.name}: No specific selection - sending ALL ${propertiesToSend.length} properties by default`);
      }
      
      // For group mode, send the determined property IDs
      let requestData: any = {
        property_id: propertiesToSend, // Send the determined property IDs
        type,
        product,
        group_id: selectedGroupId, // Include group ID for backend reference
        group_name: selectedGroup.name
      };
      
      if (type === 'cd') {
        if (dateRange.from_date === dateRange.to_date) {
          requestData.date = dateRange.from_date;
        } else {
          requestData.from_date = dateRange.from_date;
          requestData.to_date = dateRange.to_date;
        }
      }
      if (type === 'sd') {
        requestData.from_date = dateRange.from_date;
        requestData.to_date = dateRange.to_date;
      }
      
      console.log(`🏢 Group request: ${selectedGroup.name} with ${selectedGroup.propertyIds.length} properties`);
      return await apiService.getDashboardSummary(requestData);
    }
    
    if (propertyId === "ALL") {
      if (filteredProperties.length === 0) {
        // Wait until properties are loaded before attempting fetch
        return null;
      }
      
      // Send "ALL" to use cumulative documents instead of individual property IDs
      let requestData: any = {
        property_id: "ALL",
        type,
        product
      };
      
      if (type === 'cd') {
        if (dateRange.from_date === dateRange.to_date) {
          requestData.date = dateRange.from_date;
        } else {
          requestData.from_date = dateRange.from_date;
          requestData.to_date = dateRange.to_date;
        }
      }
      if (type === 'sd') {
        requestData.from_date = dateRange.from_date;
        requestData.to_date = dateRange.to_date;
      }
      
      return await apiService.getDashboardSummary(requestData);
    } else if (!propertyId || (Array.isArray(propertyId) && propertyId.length === 0)) {
      // No property selected in non-group mode - return null
      return null;
    } else {
      // Handle multiple property selection
      const propertyIds = Array.isArray(propertyId) ? propertyId : [propertyId];
      
      let requestData: any = {
        // For single selection send scalar so backend can resolve doc like 16769_cd_YYYYMMDD
        property_id: propertyIds.length === 1 ? propertyIds[0] : propertyIds,
        type,
        product
      };

      if (type === 'cd') {
        if (dateRange.from_date === dateRange.to_date) {
          requestData.date = dateRange.from_date;
        } else {
          requestData.from_date = dateRange.from_date;
          requestData.to_date = dateRange.to_date;
        }
      }
      
      if (type === 'sd') {
        requestData.from_date = dateRange.from_date;
        requestData.to_date = dateRange.to_date;
      }
      
      return await apiService.getDashboardSummary(requestData);
    }
  }, [propertyId, type, dateRange, selectionMode, selectedGroupId, filteredProperties, product]);

  // Use the optimized API hook with caching
  const {
    data,
    loading,
    error,
    retryCount,
    refresh,
    isCached
  } = useApiWithCache(
    fetchDashboardData,
    [propertyId, type, dateRange, selectionMode, selectedGroupId, filteredProperties, product],
    {
      cacheKey: `dashboard-${Array.isArray(propertyId) ? propertyId.join(',') : propertyId}-${type}-${dateRange.from_date}-${dateRange.to_date}-${selectionMode}-${selectedGroupId}-${product}`,
      cacheDuration: 2 * 60 * 1000, // 2 minutes cache
      debounceDelay: 500, // 500ms debounce
      retryAttempts: 3,
      retryDelay: 2000,
      skipInitialCall: false // Auto-fetch on mount
    }
  );

  // Debug logging for API response
  useEffect(() => {
    if (data) {
      console.log('Dashboard API Response:', data);
      if (data.curr) {
        console.log('Sample currency data from API:', Object.entries(data.curr).slice(0, 3));
        console.log('Total currencies:', Object.keys(data.curr).length);
        
        // Check specific currencies to see if we're getting $amt values
        const sampleCurrencies = ['NZD', 'INR', 'IDR', 'USD'];
        sampleCurrencies.forEach(currency => {
          if (data.curr[currency]) {
            console.log(`${currency} - amt: ${data.curr[currency].amt}, expected from $amt: ~${getExpectedAmount(currency)}`);
          }
        });
      }
    }
  }, [data]);

  // Helper function to get expected amounts from $amt field
  const getExpectedAmount = (currency: string): string => {
    const expectedAmounts: { [key: string]: string } = {
      'NZD': '608985.33',
      'INR': '2992004.49',
      'IDR': '1878409.88',
      'USD': '550737.75'
    };
    return expectedAmounts[currency] || 'unknown';
  };

  // Function to fetch properties by product
  const fetchPropertiesByProduct = useCallback(async (productType: string) => {
    try {
      setPropertyLoading(true);
      const response = await apiService.getPropertiesByProduct(productType);
      if (response.success && response.properties) {
        const convertedProperties: Property[] = response.properties.map((prop: any) => ({
          id: prop._id,
          name: prop.property_name
        }));
        setProductFilteredProperties(convertedProperties);
      } else {
        setProductFilteredProperties([]);
      }
    } catch (error) {
      setProductFilteredProperties([]);
    } finally {
      setPropertyLoading(false);
    }
  }, []);

  // Helper function to handle selection mode change
  const handleSelectionModeChange = useCallback((mode: 'all' | 'group') => {
    setSelectionMode(mode);
    if (mode === 'all') {
      setSelectedGroupId('');
      if (propertyId !== 'ALL') {
        setPropertyId('26136');
      }
    } else {
      setPropertyId('');
    }
  }, [propertyId]);

  // Helper function to handle group selection
  const handleGroupChange = useCallback((groupId: string) => {
    setSelectedGroupId(groupId);
    if (groupId) {
      const selectedGroup = getGroupById(groupId);
      if (selectedGroup && selectedGroup.propertyIds.length > 0) {
        // Don't automatically set to 'ALL' - let user choose specific properties
        // Only set to empty string to trigger the Property Selection dropdown
        setPropertyId('');
      } else {
        setPropertyId('');
      }
    } else {
      setPropertyId('');
    }
  }, []);

  // Function to handle product change
  const handleProductChange = useCallback(async (newProduct: string) => {
    console.log('Dashboard: Product changing from', product, 'to', newProduct);
    
    setProduct(newProduct);
    setType('cd');
    setPropertyId('ALL');
    setSelectionMode('all');
    setSelectedGroupId('');
    
    const yesterday = getYesterdayYYYYMMDD();
    setDateRange({
      from_date: yesterday,
      to_date: yesterday
    });
    
    await fetchPropertiesByProduct(newProduct);
  }, [product, fetchPropertiesByProduct]);

  // Fetch properties when product changes
  useEffect(() => {
    fetchPropertiesByProduct(product);
  }, [product, fetchPropertiesByProduct]);

  // Share dashboard data with DataContext when data changes
  useEffect(() => {
    if (data) {
        const dashboardDataToShare = {
          propertyId,
          type,
          product,
          dateRange,
          selectionMode,
          selectedGroupId,
          data,
          stats: getTotalStats(),
          propertyCount: filteredProperties.length,
          filteredProperties: filteredProperties, // Share the actual properties array
          lastUpdated: new Date()
        };
      
        setDashboardData(dashboardDataToShare);
        setIsDashboardDataLoaded(true);
      }
  }, [data, propertyId, type, product, dateRange, selectionMode, selectedGroupId, filteredProperties, setDashboardData, setIsDashboardDataLoaded]);


  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    refresh();
  }, [refresh]);


  // State for exchange rates
  const [exchangeRates, setExchangeRates] = useState<Record<string, number> | null>(null);
  const [ratesLoading, setRatesLoading] = useState(false);
  
  // Currency sorting state
  const [currencySortField, setCurrencySortField] = useState<'currency' | 'bkgs' | 'n' | '$amt'>('$amt');
  const [currencySortDirection, setCurrencySortDirection] = useState<'asc' | 'desc'>('desc');

  // Fetch exchange rates for the date range
  const fetchExchangeRates = useCallback(async () => {
    try {
      setRatesLoading(true);
      const rates = await exchangeRateService.getAverageRatesForDateRange(
        dateRange.from_date, 
        dateRange.to_date, 
        'USD'
      );
      setExchangeRates(rates);
    } catch (error) {
      console.error('Error fetching exchange rates:', error);
      setExchangeRates(null);
    } finally {
      setRatesLoading(false);
    }
  }, [dateRange.from_date, dateRange.to_date]);

  // Fetch exchange rates when date range changes
  useEffect(() => {
    fetchExchangeRates();
  }, [fetchExchangeRates]);

  // Currency sorting function
  const handleCurrencySort = useCallback((field: 'currency' | 'bkgs' | 'n' | '$amt') => {
    if (currencySortField === field) {
      setCurrencySortDirection(currencySortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setCurrencySortField(field);
      setCurrencySortDirection('desc');
    }
  }, [currencySortField, currencySortDirection]);

  // Sort currency data
  const sortedCurrencyData = useMemo(() => {
    if (!data?.curr) return [];
    
    return Object.entries(data.curr).sort(([currencyA, dataA], [currencyB, dataB]) => {
      let valueA: any, valueB: any;
      
      switch (currencySortField) {
        case 'currency':
          valueA = currencyA;
          valueB = currencyB;
          break;
        case 'bkgs':
          valueA = dataA.bkgs || 0;
          valueB = dataB.bkgs || 0;
          break;
        case 'n':
          valueA = dataA.n || 0;
          valueB = dataB.n || 0;
          break;
        case '$amt':
          valueA = Number(dataA.$amt || 0);
          valueB = Number(dataB.$amt || 0);
          break;
        default:
          return 0;
      }
      
      if (valueA < valueB) return currencySortDirection === 'asc' ? -1 : 1;
      if (valueA > valueB) return currencySortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [data?.curr, currencySortField, currencySortDirection]);

  // Fallback rates for all world currencies
  const fallbackRates: Record<string, number> = {
    'USD': 1.0,
    'AED': 0.272277,
    'AFN': 0.013842,
    'ALL': 0.010924,
    'AMD': 0.002539,
    'ANG': 0.555556,
    'AOA': 0.001093,
    'ARS': 0.000939,
    'AUD': 0.6317,
    'AWG': 0.555556,
    'AZN': 0.578338,
    'BAM': 0.554896,
    'BBD': 0.495433,
    'BDT': 0.008233,
    'BGN': 0.554884,
    'BHD': 2.65,
    'BIF': 0.0003,
    'BMD': 1.0,
    'BND': 0.74,
    'BOB': 0.14,
    'BRL': 0.19,
    'BSD': 1.0,
    'BTN': 0.012,
    'BWP': 0.074,
    'BYN': 0.31,
    'BZD': 0.5,
    'CAD': 0.73,
    'CDF': 0.0004,
    'CHF': 1.12,
    'CLP': 0.0011,
    'CNY': 0.14,
    'COP': 0.00025,
    'CRC': 0.0018,
    'CUP': 0.04,
    'CVE': 0.0098,
    'CZK': 0.043,
    'DJF': 0.0056,
    'DKK': 0.15,
    'DOP': 0.018,
    'DZD': 0.0074,
    'EGP': 0.032,
    'ERN': 0.067,
    'ETB': 0.018,
    'EUR': 1.08,
    'FJD': 0.44,
    'FKP': 1.27,
    'GBP': 1.27,
    'GEL': 0.37,
    'GHS': 0.081,
    'GIP': 1.27,
    'GMD': 0.016,
    'GNF': 0.00012,
    'GTQ': 0.13,
    'GYD': 0.0048,
    'HKD': 0.13,
    'HNL': 0.041,
    'HRK': 0.14,
    'HTG': 0.0074,
    'HUF': 0.0028,
    'IDR': 0.000061,
    'ILS': 0.27,
    'INR': 0.012,
    'IQD': 0.00076,
    'IRR': 0.000024,
    'ISK': 0.0072,
    'JMD': 0.0065,
    'JOD': 1.41,
    'JPY': 0.0065,
    'KES': 0.0068,
    'KGS': 0.011,
    'KHR': 0.00025,
    'KMF': 0.0022,
    'KPW': 0.0011,
    'KRW': 0.00075,
    'KWD': 3.25,
    'KYD': 1.22,
    'KZT': 0.0022,
    'LAK': 0.000048,
    'LBP': 0.00066,
    'LKR': 0.0033,
    'LRD': 0.0052,
    'LSL': 0.054,
    'LYD': 0.21,
    'MAD': 0.099,
    'MDL': 0.055,
    'MGA': 0.00022,
    'MKD': 0.017,
    'MMK': 0.00048,
    'MNT': 0.00029,
    'MOP': 0.124,
    'MRU': 0.025,
    'MUR': 0.022,
    'MVR': 0.065,
    'MWK': 0.00059,
    'MXN': 0.055,
    'MYR': 0.22,
    'MZN': 0.016,
    'NAD': 0.054,
    'NGN': 0.00068,
    'NIO': 0.027,
    'NOK': 0.093,
    'NPR': 0.0075,
    'NZD': 0.60,
    'OMR': 2.60,
    'PAB': 1.0,
    'PEN': 0.27,
    'PGK': 0.28,
    'PHP': 0.018,
    'PKR': 0.0035,
    'PLN': 0.25,
    'PYG': 0.00014,
    'QAR': 0.27,
    'RON': 0.22,
    'RSD': 0.0091,
    'RUB': 0.011,
    'RWF': 0.00081,
    'SAR': 0.27,
    'SBD': 0.12,
    'SCR': 0.074,
    'SDG': 0.0017,
    'SEK': 0.093,
    'SGD': 0.74,
    'SHP': 1.27,
    'SLE': 0.00044,
    'SLL': 0.000044,
    'SOS': 0.0018,
    'SRD': 0.027,
    'STN': 0.044,
    'SYP': 0.0004,
    'SZL': 0.054,
    'THB': 0.028,
    'TJS': 0.091,
    'TMT': 0.29,
    'TND': 0.32,
    'TOP': 0.42,
    'TRY': 0.033,
    'TTD': 0.15,
    'TVD': 0.60,
    'TWD': 0.032,
    'TZS': 0.00043,
    'UAH': 0.024,
    'UGX': 0.00027,
    'UYU': 0.025,
    'UZS': 0.000081,
    'VES': 0.00028,
    'VND': 0.000041,
    'VUV': 0.0082,
    'WST': 0.36,
    'XAF': 0.0016,
    'XCD': 0.37,
    'XOF': 0.0016,
    'XPF': 0.0098,
    'YER': 0.0040,
    'ZAR': 0.054,
    'ZMW': 0.040,
    'ZWL': 0.0028
  };

  // Currency conversion using real-time rates
  const currencyToUSD = useCallback((amount: number, currency: string): number => {
    if (currency === 'USD') {
      return amount;
    }

    if (exchangeRates && exchangeRates[currency]) {
      return amount * exchangeRates[currency];
    }

    const rate = fallbackRates[currency] || 1.0;
    return amount * rate;
  }, [exchangeRates]);

  const getTotalStats = useCallback(() => {
    if (!data) return { bookings: 0, nights: 0, amount: 0 };
    
    // Check if backend provided totals (for cumulative data)
    if (data.total_$amt !== undefined && data.total_bkgs !== undefined && data.total_n !== undefined) {
      console.log('getTotalStats - Using backend totals:', {
        totalAmountUSD: data.total_$amt,
        totalBookings: data.total_bkgs,
        totalNights: data.total_n
      });
      
      return {
        bookings: data.total_bkgs,
        nights: data.total_n,
        amount: data.total_$amt
      };
    }
    
    // For group requests, calculate totals from curr data
    if (data.curr) {
      let totalBookings = 0;
      let totalNights = 0;
      let totalAmountUSD = 0;
      
      Object.values(data.curr).forEach((currData: any) => {
        totalBookings += currData.bkgs || 0;
        totalNights += currData.n || 0;
        
        // For group requests, convert currencies to USD
        if (data.currency_conversion === 'frontend') {
          // First try to use $amt if available (already converted to USD)
          if (currData.$amt !== undefined) {
            totalAmountUSD += currData.$amt || 0;
          } else {
            // Convert to USD using exchange rates
            const currency = Object.keys(data.curr).find(key => data.curr[key] === currData);
            if (currency) {
              const rate = exchangeRates?.[currency] || fallbackRates[currency] || 1.0;
              totalAmountUSD += (currData.amt || 0) * rate;
            } else {
              totalAmountUSD += currData.amt || 0; // Fallback to original amount
            }
          }
        } else {
          // For cumulative data, use $amt if available, otherwise amt
          if (currData.$amt !== undefined) {
            totalAmountUSD += currData.$amt || 0;
          } else {
            totalAmountUSD += currData.amt || 0;
          }
        }
      });
      
      console.log('getTotalStats - Calculated from curr data:', {
        totalAmountUSD,
        totalBookings,
        totalNights,
        currencyConversion: data.currency_conversion,
        exchangeRates: exchangeRates ? Object.keys(exchangeRates).length : 0,
        sampleCurrencyData: Object.entries(data.curr).slice(0, 2).map(([curr, data]) => ({
          currency: curr,
          amt: data.amt,
          $amt: data.$amt,
          hasDollarAmt: data.$amt !== undefined
        }))
      });
      
      return {
        bookings: totalBookings,
        nights: totalNights,
        amount: totalAmountUSD
      };
    }
    
    return { bookings: 0, nights: 0, amount: 0 };
  }, [data, exchangeRates]);


  const stats = getTotalStats();
  
  // Memoize chart data to prevent blinking
  const revenueChartData = useMemo(() => {
    if (!data?.curr) return [];
    return Object.entries(data.curr)
      .map(([currency, currData]) => ({
        name: currency,
        // 'amt' is already USD per backend aggregation
        value: currData.amt
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);
  }, [data?.curr, currencyToUSD]);

  const bookingChartData = useMemo(() => {
    if (!data?.curr) return [];
    return Object.entries(data.curr)
      .map(([currency, currData]) => ({
        name: currency,
        value: currData.bkgs
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);
  }, [data?.curr]);

  // Property-level charts removed

  // Match Visualization tooltip style for Revenue chart
  const RevenueTooltip = useCallback(({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const value = payload[0].value as number;
      
      // Format large numbers for tooltip display
      const formatValue = (val: number) => {
        if (val >= 1000000000) {
          return `$${(val / 1000000000).toFixed(2)}B`;
        } else if (val >= 1000000) {
          return `$${(val / 1000000).toFixed(2)}M`;
        } else if (val >= 1000) {
          return `$${(val / 1000).toFixed(2)}K`;
        } else {
          return `$${val.toFixed(2)}`;
        }
      };
      
      return (
        <div className="bg-white border border-gray-200 rounded shadow p-3">
          <div className="text-gray-800 text-sm font-medium">Currency: {label}</div>
          <div className="text-blue-600 text-sm mt-1">
            Revenue (USD) : {formatValue(value)}
          </div>
        </div>
      );
    }
    return null;
  }, []);

  // Property-wise Top 10 charts state
  // Removed property-level charts and related state

  // Build a map for quick propertyId -> name lookup
  // Removed property-level name map (not needed)

  // Fetch Top 10 by Property (Revenue USD and Bookings)
  // Removed property-level fetching logic and effects
  
  const selectedProperty = propertyId === "ALL" 
    ? { id: "ALL", name: "All Properties" }
    : Array.isArray(propertyId) && propertyId.length > 0
    ? filteredProperties.find(p => p.id === propertyId[0])
    : filteredProperties.find(p => p.id === propertyId);
  
  const selectedGroup = selectedGroupId ? getGroupById(selectedGroupId) : null;

  // Helper function to get display text for property selection
  const getPropertyDisplayText = useCallback(() => {
    if (selectionMode === 'group' && selectedGroup) {
      if (propertyId === "ALL") {
        const propertyCount = selectedGroup.propertyIds.length;
        return `All ${selectedGroup.name} Properties (${propertyCount} properties)`;
      } else if (Array.isArray(propertyId) && propertyId.length > 0) {
        const propertyCount = propertyId.length;
        return `${propertyCount} Selected Properties - ${selectedGroup.name} Group`;
      } else if (selectedProperty) {
        return `${selectedProperty.name} (${selectedProperty.id}) - ${selectedGroup.name} Group`;
      } else {
        return `${selectedGroup.name} Group`;
      }
    } else {
      if (propertyId === "ALL") {
        const propertyCount = filteredProperties.length;
        if (product === 'all') {
          return `All Products (${propertyCount} properties - MAX + SU)`;
        } else if (product === 'max') {
          return `All MAX Properties (${propertyCount} properties)`;
        } else if (product === 'su') {
          return `All SU Properties (${propertyCount} properties)`;
        } else {
          return `All Properties (${propertyCount} properties aggregated)`;
        }
      } else if (Array.isArray(propertyId) && propertyId.length > 0) {
        const propertyCount = propertyId.length;
        if (propertyCount === 1) {
          const singleProperty = filteredProperties.find(p => p.id === propertyId[0]);
          return singleProperty ? `${singleProperty.name} (${singleProperty.id})` : `Property ${propertyId[0]}`;
        } else {
          return `${propertyCount} Selected Properties`;
        }
      } else if (selectedProperty) {
        return `${selectedProperty.name} (${selectedProperty.id})`;
      } else {
        return `Property ${propertyId}`;
      }
    }
  }, [selectionMode, selectedGroup, propertyId, selectedProperty, filteredProperties, product]);

  return (
    <div className="space-y-6">
      {/* Header Section - Simplified */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-xl p-3 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-blue-100">
              {getPropertyDisplayText()}
            </p>
            {selectionMode === 'group' && selectedGroup && (
              <p className="text-blue-200 text-sm mt-1">
                {selectedGroup.description}
              </p>
            )}
          </div>
        </div>
      </div>


      {/* Filters Section */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-1">
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-xs font-semibold text-gray-900">Filter Options</h3>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-1">
          <div className="grid grid-cols-1 lg:grid-cols-7 gap-1 p-1 bg-gray-50 rounded items-end">
            {/* Product */}
            <div>
              <label className="block text-[10px] font-medium text-gray-700 mb-0.5">Product</label>
              <select
                value={product}
                onChange={(e) => handleProductChange(e.target.value)}
                className="w-full px-1 py-1 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All</option>
                <option value="max">MAX</option>
                <option value="su">SU</option>
              </select>
            </div>

            {/* Selection Mode */}
            <div>
              <label className="block text-[10px] font-medium text-gray-700 mb-0.5">Selection Mode</label>
              <select
                value={selectionMode}
                onChange={(e) => handleSelectionModeChange(e.target.value as 'all' | 'group')}
                className="w-full px-1 py-1 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Properties</option>
                <option value="group">Group</option>
              </select>
            </div>

            {/* Group Selection - Only show when Group mode is selected */}
            {selectionMode === 'group' && (
              <div>
                <label className="block text-[10px] font-medium text-gray-700 mb-0.5">Select Group</label>
                <select
                  value={selectedGroupId}
                  onChange={(e) => handleGroupChange(e.target.value)}
                  className="w-full px-1 py-1 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Choose a group...</option>
                  {propertyGroups.map((group) => (
                    <option key={group.id} value={group.id}>
                      {group.name} ({group.propertyIds.length} properties)
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Property Selection */}
            <div>
              <label className="block text-[10px] font-medium text-gray-700 mb-0.5">Property Selection</label>
              {propertyLoading ? (
                <div className="w-full px-1 py-1 text-xs border border-gray-300 rounded bg-gray-50 flex items-center space-x-1">
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-600 border-t-transparent"></div>
                  <span className="text-gray-600">Loading...</span>
                </div>
              ) : selectionMode === 'group' && !selectedGroupId ? (
                <div className="w-full px-1 py-1 text-xs border border-gray-300 rounded bg-yellow-50 text-yellow-700">
                  Please select a group first
                </div>
              ) : selectionMode === 'group' && selectedGroupId && filteredProperties.length === 0 ? (
                <div className="w-full px-1 py-1 text-xs border border-gray-300 rounded bg-red-50 text-red-700">
                  No properties found in selected group
                </div>
              ) : (
                <PropertySelect
                  properties={filteredProperties}
                  value={propertyId}
                  onChange={(value) => setPropertyId(value)}
                  placeholder={selectionMode === 'group' && selectedGroupId ? 
                    `Select properties from ${selectedGroup?.name} group (or choose All for all ${selectedGroup?.propertyIds.length} properties)` : 
                    "Select property..."
                  }
                  multiple={true}
                  showSelectAll={true}
                  groupMode={selectionMode === 'group'}
                  groupName={selectedGroup?.name || ''}
                />
              )}
            </div>

            {/* Report Type */}
            <div>
              <label className="block text-[10px] font-medium text-gray-700 mb-0.5">Report Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as 'cd' | 'sd')}
                className="w-full px-1 py-1 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="cd">Booking Date</option>
                <option value="sd">Stay Date</option>
              </select>
            </div>

            {/* From Date */}
            <div>
              <label className="block text-[10px] font-medium text-gray-700 mb-0.5">From Date</label>
              <input
                type="date"
                value={dateRange.from_date}
                onChange={(e) => setDateRange(prev => ({ ...prev, from_date: e.target.value }))}
                className="w-full px-1 py-1 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* To Date */}
            <div>
              <label className="block text-[10px] font-medium text-gray-700 mb-0.5">To Date</label>
              <input
                type="date"
                value={dateRange.to_date}
                onChange={(e) => setDateRange(prev => ({ ...prev, to_date: e.target.value }))}
                className="w-full px-1 py-1 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* Apply Button */}
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={loading || propertyLoading}
                className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white px-3 py-2 text-xs rounded hover:from-blue-700 hover:to-blue-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-1 shadow-sm"
              >
                {loading || propertyLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                    <span>Loading...</span>
                  </>
                ) : (
                  <>
                    <Calendar className="h-4 w-4" />
                    <span>Apply</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Error Display */}
      {error && (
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
              {retryCount > 0 && (
                <p className="text-red-600 text-xs mt-1">Retry attempt: {retryCount}/3</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Data Display */}
      {data && !loading && (
        <>
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
            <StatsCard
              title="Bookings"
              value={stats.bookings.toLocaleString()}
              icon={Calendar}
              color="blue"
            />
            <StatsCard
              title="Nights"
              value={stats.nights.toLocaleString()}
              icon={Users}
              color="green"
            />
            <StatsCard
              title="Average Nights"
              value={stats.bookings > 0 ? (stats.nights / stats.bookings).toFixed(2) : '0.00'}
              icon={Users}
              color="purple"
            />
            <StatsCard
              title="Amount (USD)"
              value={new Intl.NumberFormat('en-US', { 
                style: 'currency', 
                currency: 'USD',
                minimumFractionDigits: 0,
                maximumFractionDigits: 0
              }).format(stats.amount)}
              icon={TrendingUp}
              color="orange"
            />
            <StatsCard
              title="Average Amount"
              value={stats.bookings > 0 ? new Intl.NumberFormat('en-US', { 
                style: 'currency', 
                currency: 'USD',
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
              }).format(stats.amount / stats.bookings) : '$0.00'}
              icon={TrendingUp}
              color="purple"
            />
          </div>

          {/* Revenue & Performance Dashboard */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-6">
            <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">Revenue & Performance Dashboard</h3>
              </div>
            </div>
            <div className="p-6">
              {/* Two Charts in Single Row */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Top 10 Revenue Performance - Area Chart */}
                <div>
                  <h4 className="text-base font-medium text-gray-900 mb-4">Top 10 Revenue Performance - USD</h4>
                  <ResponsiveContainer width="100%" height={300}>
                    <AreaChart
                      data={revenueChartData}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis 
                        width={120}
                        domain={[0, 'dataMax * 1.1']}
                        tickFormatter={(val: number) => {
                          // Handle large numbers (10+ digits) with better formatting
                          if (val >= 1000000000) {
                            return `$${(val / 1000000000).toFixed(1)}B`;
                          } else if (val >= 1000000) {
                            return `$${(val / 1000000).toFixed(1)}M`;
                          } else if (val >= 1000) {
                            return `$${(val / 1000).toFixed(1)}K`;
                          } else {
                            return `$${val.toFixed(0)}`;
                          }
                        }}
                      />
                      <Tooltip content={RevenueTooltip as any} />
                      <Legend />
                      <Area 
                        type="monotone" 
                        dataKey="value" 
                        stroke="#3b82f6" 
                        fill="#3b82f6" 
                        fillOpacity={0.3}
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                {/* Top 10 Booking Volume - Area Chart */}
                <div>
                  <h4 className="text-base font-medium text-gray-900 mb-4">Top 10 Booking Volume</h4>
                  <ResponsiveContainer width="100%" height={300}>
                    <AreaChart
                      data={bookingChartData}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis 
                        width={70}
                        domain={[0, 'dataMax * 1.1']}
                        tickFormatter={(val: number) => (val as number).toLocaleString()}
                      />
                      <Tooltip formatter={(val: number) => val.toLocaleString()} />
                      <Legend />
                      <Area 
                        type="monotone" 
                        dataKey="value" 
                        stroke="#10b981" 
                        fill="#10b981" 
                        fillOpacity={0.3}
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>


            </div>
          </div>

            {/* Property-level charts removed as requested */}

          {/* Currency Breakdown */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Currency Performance</h3>
                                      <p className="text-sm text-gray-600 mt-1">
                      {propertyId === "ALL" 
                        ? (() => {
                          const count = filteredProperties.length;
                            if (product === 'all') {
                              return `Showing aggregated data for all ${count} properties (MAX + SU) for ${data.date_range}`;
                            } else if (product === 'max') {
                              return `Showing aggregated data for all ${count} MAX properties for ${data.date_range}`;
                            } else if (product === 'su') {
                              return `Showing aggregated data for all ${count} SU properties for ${data.date_range}`;
                            } else {
                              return `Showing aggregated data for all ${count} properties for ${data.date_range}`;
                            }
                          })()
                        : `Detailed breakdown by currency for ${data.date_range}`}
                    </p>
                </div>
                <div className="flex items-center space-x-2">
                  {ratesLoading && (
                    <div className="flex items-center text-blue-600 text-sm">
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-600 border-t-transparent mr-1"></div>
                      Fetching exchange rates...
                    </div>
                  )}
                  {exchangeRates && !ratesLoading && (
                    <div className="flex items-center text-green-600 text-sm">
                      <span className="w-2 h-2 bg-green-500 rounded-full mr-1"></span>
                      Real-time rates loaded
                    </div>
                  )}
                  {!exchangeRates && !ratesLoading && (
                    <div className="flex items-center text-yellow-600 text-sm">
                      <span className="w-2 h-2 bg-yellow-500 rounded-full mr-1"></span>
                      Using approximate rates
                    </div>
                  )}
                  {isCached && (
                    <div className="flex items-center text-blue-600 text-sm">
                      <span className="w-2 h-2 bg-blue-500 rounded-full mr-1"></span>
                      Cached data
                    </div>
                  )}
                </div>
              </div>
            </div>
            
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th 
                      className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                      onClick={() => handleCurrencySort('currency')}
                    >
                      <div className="flex items-center space-x-1">
                        <span>Currency</span>
                        {currencySortField === 'currency' && (
                          <span className="text-blue-600">
                            {currencySortDirection === 'asc' ? '↑' : '↓'}
                          </span>
                        )}
                      </div>
                    </th>
                    <th 
                      className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                      onClick={() => handleCurrencySort('bkgs')}
                    >
                      <div className="flex items-center space-x-1">
                        <span>Bookings</span>
                        {currencySortField === 'bkgs' && (
                          <span className="text-blue-600">
                            {currencySortDirection === 'asc' ? '↑' : '↓'}
                          </span>
                        )}
                      </div>
                    </th>
                    <th 
                      className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                      onClick={() => handleCurrencySort('n')}
                    >
                      <div className="flex items-center space-x-1">
                        <span>Nights</span>
                        {currencySortField === 'n' && (
                          <span className="text-blue-600">
                            {currencySortDirection === 'asc' ? '↑' : '↓'}
                          </span>
                        )}
                      </div>
                    </th>
                    <th 
                      className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                      onClick={() => handleCurrencySort('$amt')}
                    >
                      <div className="flex items-center space-x-1">
                        <span>Amount (USD)</span>
                        {currencySortField === '$amt' && (
                          <span className="text-blue-600">
                            {currencySortDirection === 'asc' ? '↑' : '↓'}
                          </span>
                        )}
                      </div>
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {sortedCurrencyData.map(([currency, currData]) => (
                    <tr key={currency} className="hover:bg-gray-50 transition-colors duration-150">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mr-3">
                            <span className="text-blue-600 font-semibold text-xs">{currency}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-medium">
                        {currData.bkgs.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {currData.n.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-medium">
                        ${Number(currData.$amt || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
});