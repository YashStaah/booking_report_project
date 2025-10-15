import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { useDataContext } from '../../contexts/DataContext';
import { exchangeRateService } from '../../services/exchangeRateApi';
import { apiService } from '../../services/api';
import { properties } from '../../data/properties';

interface ChartData {
  revenue: Array<{ name: string; value: number; color: string; originalValue: number; currency: string }>;
  properties: Array<{ name: string; value: number; color: string }>;
  trends: Array<{ name: string; value: number; color: string }>;
}

interface CurrencyData {
  amt: number;
  bkgs: number;
  n: number;
  tax: number;
  b_amt: number;
  b_bkgs: number;
  b_n: number;
  b_tax: number;
}

const VisualizationDashboard: React.FC = () => {
  const { dashboardData, isDashboardDataLoaded } = useDataContext();
  const [usdRates, setUsdRates] = useState<Record<string, number>>({});
  const [isConverting, setIsConverting] = useState(false);
  const [activeTab, setActiveTab] = useState<'property' | 'currency'>('property');
  const [propertyRevenueData, setPropertyRevenueData] = useState<Array<{ id: string; name?: string; revenue: number; bookings: number; nights: number }>>([]);
  const [isLoadingPropertyData, setIsLoadingPropertyData] = useState(false);
  const [propertyNames, setPropertyNames] = useState<Record<string, string>>({});
  const [lastFetchParams, setLastFetchParams] = useState<string>('');
  const [fetchTimeout, setFetchTimeout] = useState<ReturnType<typeof setTimeout> | null>(null);

  // Helper function to get property name by ID
  const getPropertyName = useCallback((propertyId: string): string => {
    // First check if we have the name from API response
    if (propertyNames[propertyId]) {
      return propertyNames[propertyId];
    }
    
    // Fall back to static properties file
    const property = properties.find(p => p.id === propertyId);
    return property ? property.name : `Property ${propertyId}`;
  }, [propertyNames]);

  // Fetch exchange rates for USD conversion
  const fetchExchangeRates = async () => {
    try {
      setIsConverting(true);
      const rates = await exchangeRateService.getCurrentRates();
      setUsdRates(rates);
    } catch (error) {
      // Fallback rates (IDR to USD)
      setUsdRates({
        IDR: 0.00006112, // 1 IDR = 0.00006112 USD (from fallback rates)
        USD: 1.0
      });
    } finally {
      setIsConverting(false);
    }
  };

  // Convert amount from any currency to USD
  const convertToUSD = useCallback((amount: number, currency: string = 'IDR'): number => {
    if (currency === 'USD') return amount;
    const rate = usdRates[currency] || 0.00006112; // Default to IDR rate
    return amount * rate;
  }, [usdRates]);

  // Fetch property-wise revenue data
  const fetchPropertyRevenueData = useCallback(async () => {
    console.log('🔄 fetchPropertyRevenueData called with:', dashboardData);
    if (!dashboardData || !dashboardData.data) {
      console.log('❌ No dashboard data available');
      return;
    }
    
    // Create a unique key for this request to prevent duplicate calls
    const requestKey = `${dashboardData.propertyId}-${dashboardData.product}-${dashboardData.type}-${dashboardData.dateRange.from_date}-${dashboardData.dateRange.to_date}`;
    
    // Check if we already have data for this exact request
    if (lastFetchParams === requestKey && propertyRevenueData.length > 0) {
      console.log('📊 Using cached data for request:', requestKey);
      return;
    }
    
    console.log('🔄 Fetching new data for request:', requestKey);
    setLastFetchParams(requestKey);
    setIsLoadingPropertyData(true);
    try {
      if (dashboardData.propertyId === 'ALL') {
        console.log('🏠 Processing ALL properties case - fetching individual property data');
        
        // For ALL properties, we need to get individual property data
        // First, get the list of properties for this product
        try {
          const propertiesResponse = await apiService.getPropertiesByProduct(dashboardData.product);
          if (propertiesResponse.success && propertiesResponse.properties) {
            // Extract property names and store them
            const propertyNamesMap: Record<string, string> = {};
            propertiesResponse.properties.forEach((prop: any) => {
              if (prop._id && prop.property_name) {
                propertyNamesMap[prop._id] = prop.property_name;
              }
            });
            setPropertyNames(propertyNamesMap);
            console.log('🏠 Property names extracted:', propertyNamesMap);
            
            // Remove duplicate property IDs before fetching data
            const uniquePropertyIds = [...new Set(propertiesResponse.properties.slice(0, 10).map((prop: any) => prop._id))];
            console.log('🏠 Found unique property IDs:', uniquePropertyIds);
            console.log('🏠 Original count:', propertiesResponse.properties.slice(0, 10).length, 'Unique count:', uniquePropertyIds.length);
            
                         // Fetch revenue data for each of the unique properties
            const propertyData = await Promise.all(
             (uniquePropertyIds as string[]).map(async (propertyId: string) => {
                try {
                  const response = await apiService.getDashboardSummary({
                    property_id: propertyId,
                    type: dashboardData.type,
                    product: dashboardData.product as 'all' | 'max' | 'su',
                    date: dashboardData.dateRange.from_date === dashboardData.dateRange.to_date 
                      ? dashboardData.dateRange.from_date 
                      : undefined,
                    from_date: dashboardData.dateRange.from_date !== dashboardData.dateRange.to_date 
                      ? dashboardData.dateRange.from_date 
                      : undefined,
                    to_date: dashboardData.dateRange.from_date !== dashboardData.dateRange.to_date 
                      ? dashboardData.dateRange.to_date 
                      : undefined
                  });
                  
                  // Calculate total revenue across all currencies (amt already in USD)
                  const totalRevenue = Object.entries(response.curr || {}).reduce((sum: number, entry: any) => {
              const [, curr] = entry as [string, any];
              return sum + (curr.amt || 0);
            }, 0);
                  
                  const totalBookings = Object.values(response.curr || {}).reduce((sum: number, curr: any) => {
                    return sum + (curr.bkgs || 0);
                  }, 0);
                  
                  const totalNights = Object.values(response.curr || {}).reduce((sum: number, curr: any) => {
                    return sum + (curr.n || 0);
                  }, 0);
                  
                                     return {
                     id: propertyId,
                     name: propertyNamesMap[propertyId] || getPropertyName(propertyId),
                     revenue: totalRevenue,
                     bookings: totalBookings,
                     nights: totalNights
                   };
                 } catch (error) {
                   console.warn(`⚠️ Failed to fetch data for property ${propertyId}:`, error);
                   // Don't log 404 errors as errors, just warnings
                   if (error && typeof error === 'object' && 'status' in error && error.status === 404) {
                     console.log(`📊 Property ${propertyId} not found in database (404)`);
                   }
                   return {
                     id: propertyId,
                     name: propertyNamesMap[propertyId] || getPropertyName(propertyId),
                     revenue: 0,
                     bookings: 0,
                     nights: 0
                   };
                 }
              })
            );
            
            console.log('📊 Individual property data:', propertyData);
            console.log('📊 Property revenue data summary:', {
              totalRevenue: propertyData.reduce((sum, prop) => sum + prop.revenue, 0),
              totalBookings: propertyData.reduce((sum, prop) => sum + prop.bookings, 0),
              totalNights: propertyData.reduce((sum, prop) => sum + prop.nights, 0),
              propertyCount: propertyData.length
            });
            setPropertyRevenueData(propertyData);
            return;
          } else {
            console.log('❌ Failed to get properties list');
            setPropertyRevenueData([]);
            return;
          }
        } catch (error) {
          console.error('Failed to get properties list:', error);
          setPropertyRevenueData([]);
          return;
        }
      }
      
      // For specific properties, fetch individual data
      const propertyIds = Array.isArray(dashboardData.propertyId) 
        ? dashboardData.propertyId 
        : [dashboardData.propertyId];
      
      // Fetch revenue data for each property
      const propertyData = await Promise.all(
        propertyIds.map(async (propertyId: string) => {
          try {
            const response = await apiService.getDashboardSummary({
              property_id: propertyId,
              type: dashboardData.type,
              product: dashboardData.product as 'all' | 'max' | 'su',
              date: dashboardData.dateRange.from_date === dashboardData.dateRange.to_date 
                ? dashboardData.dateRange.from_date 
                : undefined,
              from_date: dashboardData.dateRange.from_date !== dashboardData.dateRange.to_date 
                ? dashboardData.dateRange.from_date 
                : undefined,
              to_date: dashboardData.dateRange.from_date !== dashboardData.dateRange.to_date 
                ? dashboardData.dateRange.to_date 
                : undefined
            });
            
            // Calculate total revenue across all currencies (amt already in USD)
            const totalRevenue = Object.entries(response.curr || {}).reduce((sum: number, entry: any) => {
              const [, curr] = entry as [string, any];
              return sum + (curr.amt || 0);
            }, 0);
            
            const totalBookings = Object.values(response.curr || {}).reduce((sum: number, curr: any) => {
              return sum + (curr.bkgs || 0);
            }, 0);
            
            const totalNights = Object.values(response.curr || {}).reduce((sum: number, curr: any) => {
              return sum + (curr.n || 0);
            }, 0);
            
            return {
              id: propertyId,
              revenue: totalRevenue,
              bookings: totalBookings,
              nights: totalNights
            };
          } catch (error) {
            console.error(`Failed to fetch data for property ${propertyId}:`, error);
            return {
              id: propertyId,
              revenue: 0,
              bookings: 0,
              nights: 0
            };
          }
        })
      );
      
      setPropertyRevenueData(propertyData);
    } catch (error) {
      console.error('Failed to fetch property revenue data:', error);
      setPropertyRevenueData([]);
    } finally {
      setIsLoadingPropertyData(false);
    }
  }, [dashboardData, convertToUSD, getPropertyName]);

  // Generate chart data from dashboard data
  const generateChartData = useCallback((): ChartData => {
    // Use the property revenue data that was fetched separately
    if (propertyRevenueData.length === 0) {
      return {
        revenue: [],
        properties: [],
        trends: []
      };
    }

    // Remove duplicates by property ID and aggregate data
    const uniqueProperties = propertyRevenueData.reduce((acc, prop) => {
      const existingProp = acc.find(p => p.id === prop.id);
      if (existingProp) {
        // If property already exists, aggregate the data
        existingProp.revenue += prop.revenue;
        existingProp.bookings += prop.bookings;
        existingProp.nights += prop.nights;
      } else {
        // Add new property
        acc.push({ ...prop });
      }
      return acc;
    }, [] as typeof propertyRevenueData);

    // Sort by revenue and take top 10
    const topProperties = uniqueProperties
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);

    // Create chart data
    const properties = topProperties.map((prop, index) => ({
      name: prop.name || propertyNames[prop.id] || getPropertyName(prop.id),
      value: prop.revenue,
      originalValue: prop.revenue,
      currency: 'USD',
      color: `hsl(${(index * 30) % 360}, 70%, 50%)`
    }));

    console.log('📊 Chart data generation - Property tab:', {
      originalDataCount: propertyRevenueData.length,
      uniquePropertiesCount: uniqueProperties.length,
      topPropertiesCount: topProperties.length,
      chartRevenueData: properties,
      totalChartRevenue: properties.reduce((sum, prop) => sum + prop.value, 0)
    });

    const propertyBookings = topProperties.map((prop, index) => ({
      name: prop.name || propertyNames[prop.id] || getPropertyName(prop.id),
      value: prop.bookings,
      color: `hsl(${(index * 30) % 360}, 70%, 50%)`
    }));

    const propertyNights = topProperties.map((prop, index) => ({
      name: prop.name || propertyNames[prop.id] || getPropertyName(prop.id),
      value: prop.nights,
      color: `hsl(${(index * 30) % 360}, 70%, 50%)`
    }));

    return {
      revenue: properties,
      properties: propertyBookings,
      trends: propertyNights
    };
  }, [propertyRevenueData, propertyNames, getPropertyName]);

  // Generate currency-based chart data
  const generateCurrencyChartData = useCallback((): ChartData => {
    if (!dashboardData || !dashboardData.data) {
      return {
        revenue: [],
        properties: [],
        trends: []
      };
    }

    // Property Analysis - Revenue by Currency (amt is already in USD from backend)
    const properties = Object.entries(dashboardData.data.curr || {}).map(([currency, data]) => {
      const usdValue = (data as CurrencyData).amt || 0; // amt is already USD from backend
      
      return {
        name: currency,
        value: usdValue, // Use USD value for chart
        originalValue: usdValue, // Keep original value for display
        currency: currency,
        color: `#${Math.floor(Math.random() * 16777215).toString(16)}`
      };
    }).sort((a, b) => b.value - a.value).slice(0, 10);

    console.log('📊 Chart data generation - Currency tab:', {
      propertiesCount: properties.length,
      chartRevenueData: properties,
      totalChartRevenue: properties.reduce((sum, prop) => sum + prop.value, 0)
    });

    // Property Analysis - Bookings by Currency
    const propertyBookings = Object.entries(dashboardData.data.curr || {}).map(([currency, data]) => ({
      name: currency,
      value: (data as CurrencyData).bkgs || 0,
      color: `#${Math.floor(Math.random() * 16777215).toString(16)}`
    })).sort((a, b) => b.value - a.value).slice(0, 10);

    // Property Analysis - Nights by Currency
    const propertyNights = Object.entries(dashboardData.data.curr || {}).map(([currency, data]) => ({
      name: currency,
      value: (data as CurrencyData).n || 0,
      color: `#${Math.floor(Math.random() * 16777215).toString(16)}`
    })).sort((a, b) => b.value - a.value).slice(0, 10);

    return {
      revenue: properties,
      properties: propertyBookings,
      trends: propertyNights
    };
  }, [dashboardData]);

  // Get current chart data based on active tab
  const chartData = useMemo(() => {
    // Don't update chart data while loading property data
    if (activeTab === 'property' && isLoadingPropertyData) {
      return {
        revenue: [],
        properties: [],
        trends: []
      };
    }
    
    // Don't update if we don't have data yet
    if (activeTab === 'property' && propertyRevenueData.length === 0) {
      return {
        revenue: [],
        properties: [],
        trends: []
      };
    }
    
    const data = activeTab === 'property' ? generateChartData() : generateCurrencyChartData();
    console.log('📊 Chart data updated:', {
      activeTab,
      dataType: activeTab === 'property' ? 'Property' : 'Currency',
      revenueDataLength: data.revenue.length,
      totalRevenue: data.revenue.reduce((sum, item) => sum + item.value, 0)
    });
    return data;
  }, [activeTab, generateChartData, generateCurrencyChartData, isLoadingPropertyData, propertyRevenueData.length]);

  // Fetch exchange rates on component mount
  useEffect(() => {
    fetchExchangeRates();
  }, []);

  // Fetch property revenue data when dashboard data changes (with debouncing)
  useEffect(() => {
    if (dashboardData && isDashboardDataLoaded) {
      // Clear any existing timeout
      if (fetchTimeout) {
        clearTimeout(fetchTimeout);
      }
      
      // Set a new timeout to debounce the API call
      const timeout = setTimeout(() => {
        fetchPropertyRevenueData();
      }, 500); // 500ms debounce
      
      setFetchTimeout(timeout);
    }
    
    // Cleanup timeout on unmount
    return () => {
      if (fetchTimeout) {
        clearTimeout(fetchTimeout);
      }
    };
  }, [dashboardData, isDashboardDataLoaded, fetchPropertyRevenueData]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (fetchTimeout) {
        clearTimeout(fetchTimeout);
      }
    };
  }, [fetchTimeout]);

  // Show loading if no dashboard data
  if (!isDashboardDataLoaded || !dashboardData) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              Business Intelligence Dashboard
            </h2>
            <p className="text-gray-600">
              Please select data in the Dashboard tab to view visualizations.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Calculate totals safely
  const calculateTotal = (field: keyof CurrencyData): number => {
    if (!dashboardData.data?.curr) return 0;
    return Object.values(dashboardData.data.curr).reduce((sum: number, curr: any) => {
      const data = curr as CurrencyData;
      return sum + (data[field] || 0);
    }, 0);
  };

  // Get property count based on product selection
  const getPropertyCount = (): string => {
    if (dashboardData.data?.property_id === 'ALL') {
      // When ALL properties are selected, show the product name and count
      const productName = dashboardData.product.toUpperCase();
      return `${productName} Properties (All Properties)`;
    } else {
      return '1 Property';
    }
  };

  // Get product display name
  const getProductDisplayName = (): string => {
    return dashboardData.product.toUpperCase();
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Property Analysis Dashboard - {getProductDisplayName()}
          </h1>
          <p className="text-gray-600">
            Visualizing data from {dashboardData.data?.property_id === 'ALL' ? 'all properties' : 'selected properties'}
          </p>
          {isConverting && (
            <p className="text-sm text-blue-600 mt-2">
              🔄 Converting currencies to USD...
            </p>
          )}
        </div>

        {/* Tab Menu */}
        <div className="mb-6">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              <button
                onClick={() => setActiveTab('property')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'property'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Revenue Analytics
              </button>
              <button
                onClick={() => setActiveTab('currency')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'currency'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Currency Analysis
              </button>
            </nav>
          </div>
        </div>

        {/* Property Analysis Section */}
        <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-8">Revenue & Performance Dashboard</h2>
          
          <div className="space-y-8">
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-12">
            {/* Revenue by Property */}
            <div className="bg-gray-50 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-6">
                Top 10 Revenue Performance
                {activeTab === 'currency' && ' - USD'}
              </h3>
              {activeTab === 'property' && isLoadingPropertyData ? (
                <div className="h-[300px] flex items-center justify-center bg-gray-50 rounded-lg">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-600 border-t-transparent mx-auto mb-2"></div>
                    <p className="text-gray-500">Loading property data...</p>
                  </div>
                </div>
              ) : chartData.revenue.length > 0 ? (
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={chartData.revenue}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="name" 
                      angle={-45}
                      textAnchor="end"
                      height={120}
                      interval={0}
                      tick={{ fontSize: 11 }}
                      tickFormatter={(value) => {
                        // Truncate long property names for better display
                        return value.length > 20 ? value.substring(0, 17) + '...' : value;
                      }}
                    />
                    <YAxis 
                      tickFormatter={(value) => {
                        // Handle large numbers (10+ digits) with better formatting
                        const val = Number(value);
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
                      width={120}
                      tick={{ fontSize: 11 }}
                    />
                    <Tooltip 
                      formatter={(value: number, name: string, props: any) => {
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
                        return [formatValue(value), 'Revenue (USD)'];
                      }}
                      labelFormatter={(label) => `${activeTab === 'property' ? 'Property Name' : 'Currency'}: ${label}`}
                    />
                    <Legend />
                    <Bar 
                      dataKey="value" 
                      fill="#3B82F6" 
                      name={activeTab === 'currency' ? 'Revenue (USD)' : 'Revenue'}
                      minPointSize={2}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[300px] flex items-center justify-center bg-gray-50 rounded-lg">
                  <p className="text-gray-500">No revenue data available</p>
                </div>
              )}
            </div>

            {/* Bookings by Property */}
            <div className="bg-gray-50 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-6">
                Top 10 Booking Volume
              </h3>
              {activeTab === 'property' && isLoadingPropertyData ? (
                <div className="h-[300px] flex items-center justify-center bg-gray-50 rounded-lg">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-600 border-t-transparent mx-auto mb-2"></div>
                    <p className="text-gray-500">Loading property data...</p>
                  </div>
                </div>
              ) : chartData.properties.length > 0 ? (
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={chartData.properties}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="name" 
                      angle={-45}
                      textAnchor="end"
                      height={120}
                      interval={0}
                      tick={{ fontSize: 11 }}
                      tickFormatter={(value) => {
                        // Truncate long property names for better display
                        return value.length > 20 ? value.substring(0, 17) + '...' : value;
                      }}
                    />
                    <YAxis 
                      tickFormatter={(value) => value.toLocaleString()}
                      width={80}
                      tick={{ fontSize: 11 }}
                    />
                    <Tooltip 
                      formatter={(value: number) => [value.toLocaleString(), 'Bookings']}
                      labelFormatter={(label) => `${activeTab === 'property' ? 'Property Name' : 'Currency'}: ${label}`}
                    />
                    <Legend />
                    <Bar 
                      dataKey="value" 
                      fill="#10B981" 
                      name="Bookings"
                      minPointSize={2}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[300px] flex items-center justify-center bg-gray-50 rounded-lg">
                  <p className="text-gray-500">No bookings data available</p>
                </div>
              )}
            </div>

            </div>
            
            {/* Full-width chart for better display */}
            <div className="bg-gray-50 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-6">
                Top 10 Occupancy Performance
              </h3>
              {activeTab === 'property' && isLoadingPropertyData ? (
                <div className="h-[400px] flex items-center justify-center bg-gray-50 rounded-lg">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-600 border-t-transparent mx-auto mb-2"></div>
                    <p className="text-gray-500">Loading property data...</p>
                  </div>
                </div>
              ) : chartData.trends.length > 0 ? (
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={chartData.trends}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="name" 
                      angle={-45}
                      textAnchor="end"
                      height={120}
                      interval={0}
                      tick={{ fontSize: 11 }}
                      tickFormatter={(value) => {
                        // Truncate long property names for better display
                        return value.length > 20 ? value.substring(0, 17) + '...' : value;
                      }}
                    />
                    <YAxis 
                      tickFormatter={(value) => value.toLocaleString()}
                      width={80}
                      tick={{ fontSize: 11 }}
                    />
                    <Tooltip 
                      formatter={(value: number) => [value.toLocaleString(), 'Nights']}
                      labelFormatter={(label) => `${activeTab === 'property' ? 'Property Name' : 'Currency'}: ${label}`}
                    />
                    <Legend />
                    <Bar 
                      dataKey="value" 
                      fill="#F59E0B" 
                      name="Nights"
                      minPointSize={2}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[400px] flex items-center justify-center bg-gray-50 rounded-lg">
                  <p className="text-gray-500">No nights data available</p>
                </div>
              )}
            </div>

            {/* Property Summary Stats */}
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Performance Summary</h3>
              <div className="space-y-4">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <h4 className="font-medium text-blue-900">Product & Properties</h4>
                  <p className="text-2xl font-bold text-blue-600">
                    {getProductDisplayName()}
                  </p>
                  <p className="text-lg font-semibold text-blue-700 mt-2">
                    {(() => {
                      if (activeTab === 'property') {
                        // Show count of properties being displayed in charts
                        return `${propertyRevenueData.length} Properties Displayed`;
                      } else {
                      // Check if it's ALL properties (either "ALL" string or array of multiple properties)
                      const isAllProperties = dashboardData.data?.property_id === 'ALL' || 
                                           (Array.isArray(dashboardData.data?.property_id) && dashboardData.data.property_id.length > 1);
                      
                      if (isAllProperties) {
                        return `${dashboardData.propertyCount.toLocaleString()} Properties Selected`;
                      } else {
                        return 'Single Property Selected';
                        }
                      }
                    })()}
                  </p>
                  {(() => {
                    if (activeTab === 'property') {
                      return (
                        <p className="text-sm text-blue-600 mt-1">
                          Top {propertyRevenueData.length} properties by revenue (Summary shows overall totals)
                        </p>
                      );
                    } else {
                    const isAllProperties = dashboardData.data?.property_id === 'ALL' || 
                                           (Array.isArray(dashboardData.data?.property_id) && dashboardData.data.property_id.length > 1);
                    
                    if (isAllProperties) {
                      return (
                        <p className="text-sm text-blue-600 mt-1">
                          All properties in {getProductDisplayName()} product category
                        </p>
                      );
                    }
                    return null;
                    }
                  })()}
                </div>
                
                <div className="bg-green-50 p-4 rounded-lg">
                  <h4 className="font-medium text-green-900">Total Revenue</h4>
                  <p className="text-2xl font-bold text-green-600">
                    {(() => {
                      // Use total_$amt directly from backend instead of calculating
                      const totalUSD = dashboardData.data?.total_$amt || 0;
                      console.log('📊 Property Summary - Revenue from backend:', {
                        activeTab,
                        totalUSD,
                        backendTotal: dashboardData.data?.total_$amt
                      });
                      return `$${totalUSD.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
                    })()}
                  </p>
                </div>
                
                <div className="bg-yellow-50 p-4 rounded-lg">
                  <h4 className="font-medium text-yellow-900">Total Bookings</h4>
                  <p className="text-2xl font-bold text-yellow-600">
                    {(() => {
                      // Use total_bkgs directly from backend instead of calculating
                      const totalBookings = dashboardData.data?.total_bkgs || 0;
                      return totalBookings.toLocaleString();
                    })()}
                  </p>
                </div>
                
                <div className="bg-purple-50 p-4 rounded-lg">
                  <h4 className="font-medium text-purple-900">Total Nights</h4>
                  <p className="text-2xl font-bold text-purple-600">
                    {(() => {
                      // Use total_n directly from backend instead of calculating
                      const totalNights = dashboardData.data?.total_n || 0;
                      return totalNights.toLocaleString();
                    })()}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Debug Info - REMOVED */}
      </div>
    </div>
  );
};

export default VisualizationDashboard; 