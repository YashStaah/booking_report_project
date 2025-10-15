import React, { useState, useEffect } from 'react';
import { 
  XCircle, 
  TrendingDown, 
  Calendar, 
  Download, 
  Clock, 
  Building2, 
  Globe, 
  DollarSign,
  Filter,
  RefreshCw,
  AlertTriangle,
  CheckCircle
} from 'lucide-react';
import { LoadingSpinner } from '../UI/LoadingSpinner';
import { Pagination } from '../UI/Pagination';
import { apiService } from '../../services/api';
import { 
  LineChart, 
  Line, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';

interface BookingCancelData {
  id: string;
  property_id: string;
  date: string;
  currency_breakdown: {
    [currency: string]: {
      bookings: number;
      nights: number;
      amount: number;
      tax: number;
      ota_breakdown: {
        [otaId: string]: {
          bookings: number;
          nights: number;
          amount: number;
          tax: number;
        };
      };
      region_breakdown: {
        [region: string]: {
          bookings: number;
          nights: number;
          amount: number;
          tax: number;
        };
      };
      pos_breakdown: {
        [pos: string]: {
          bookings: number;
          nights: number;
          amount: number;
          tax: number;
        };
      };
    };
  };
}

interface BookingCancelSummary {
  total_bookings: number;
  total_nights: number;
  unique_properties: number;
  currencies: Array<{
    currency: string;
    bookings: number;
    nights: number;
    amount: number;
    tax: number;
  }>;
}

export const BookingCancelReport: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'summary'>('overview');
  
  // Filter states
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [selectedCurrency, setSelectedCurrency] = useState<string>('');
  const [selectedRegion, setSelectedRegion] = useState<string>('');
  
  // Data states
  const [cancelData, setCancelData] = useState<BookingCancelData[]>([]);
  const [summaryData, setSummaryData] = useState<BookingCancelSummary | null>(null);
  const [availableCurrencies, setAvailableCurrencies] = useState<string[]>([]);
  const [availableRegions, setAvailableRegions] = useState<string[]>([]);
  
  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [recordsPerPage, setRecordsPerPage] = useState(10);

  // Load initial data
  useEffect(() => {
    loadCurrencies();
    // Don't load summary data automatically - wait for user to select dates
  }, []);

  const loadRegions = async () => {
    try {
      // We'll get regions from the summary data
      const response = await apiService.post('/api/booking-cancel/summary', {
        from_date: fromDate,
        to_date: toDate
      });
      if (response.success && response.data.summary.regions) {
        const regions = response.data.summary.regions.map((r: any) => r.region);
        setAvailableRegions(regions);
      }
    } catch (err) {
      console.error('Error loading regions:', err);
    }
  };

  const loadCurrencies = async () => {
    try {
      const response = await apiService.get('/api/booking-cancel/currencies');
      if (response.success) {
        setAvailableCurrencies(response.data.currencies);
      }
    } catch (err) {
      console.error('Error loading currencies:', err);
    }
  };

  const loadSummaryData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      console.log('Loading summary data for dates:', fromDate, 'to', toDate);
      
      const response = await apiService.post('/api/booking-cancel/summary', {
        from_date: fromDate,
        to_date: toDate
      });
      
      console.log('Summary response:', response);
      
      if (response.success) {
        console.log('Summary data received:', response.data.summary);
        setSummaryData(response.data.summary);
        // Update available regions from summary data
        if (response.data.summary.regions) {
          const regions = response.data.summary.regions.map((r: any) => r.region);
          setAvailableRegions(regions);
          console.log('Available regions:', regions);
          console.log('Regions data for chart:', response.data.summary.regions);
        } else {
          console.log('No regions data in summary:', response.data.summary);
        }
        // Overview tab now shows summary data with charts
      } else {
        console.log('API returned error:', response.message);
        setError(response.message || 'Failed to load summary data');
        // Set fallback data for testing
        setSummaryData({
          total_bookings: 0,
          total_nights: 0,
          total_amount: 0,
          total_tax: 0,
          total_regions: 0,
          regions: []
        });
      }
    } catch (err) {
      console.error('Error loading summary data:', err);
      setError('Error loading summary data');
      // Set fallback data for testing
      setSummaryData({
        total_bookings: 0,
        total_nights: 0,
        total_amount: 0,
        total_tax: 0,
        total_regions: 0,
        regions: []
      });
    } finally {
      setLoading(false);
    }
  };


  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeTab === 'summary') {
      loadSummaryData();
    } else {
      loadSummaryData(); // Load summary data for overview tab too
    }
  };

  const handleTabChange = (tab: 'overview' | 'summary') => {
    setActiveTab(tab);
    if (tab === 'summary') {
      loadSummaryData();
    }
  };

  const loadSampleData = () => {
    // Load sample data for testing
    setSummaryData({
      total_bookings: 25,
      total_nights: 75,
      total_amount: 15000,
      total_tax: 1500,
      total_regions: 3,
      regions: [
        {
          region: 'RU',
          total_bookings: 10,
          total_nights: 30,
          total_amount: 6000,
          total_tax: 600,
          unique_properties: 2
        },
        {
          region: 'US',
          total_bookings: 8,
          total_nights: 24,
          total_amount: 4800,
          total_tax: 480,
          unique_properties: 1
        },
        {
          region: 'UK',
          total_bookings: 7,
          total_nights: 21,
          total_amount: 4200,
          total_tax: 420,
          unique_properties: 1
        }
      ]
    });

    setCancelData([
      {
        region: 'RU',
        total_bookings: 10,
        total_nights: 30,
        total_amount: 6000,
        total_tax: 600,
        currencies: {
          'USD': { bookings: 5, nights: 15, amount: 3000, tax: 300 },
          'EUR': { bookings: 5, nights: 15, amount: 3000, tax: 300 }
        },
        properties: ['3302', '3303'],
        dates: ['2025-01-15', '2025-01-20']
      },
      {
        region: 'US',
        total_bookings: 8,
        total_nights: 24,
        total_amount: 4800,
        total_tax: 480,
        currencies: {
          'USD': { bookings: 8, nights: 24, amount: 4800, tax: 480 }
        },
        properties: ['3304'],
        dates: ['2025-01-18', '2025-01-22']
      },
      {
        region: 'UK',
        total_bookings: 7,
        total_nights: 21,
        total_amount: 4200,
        total_tax: 420,
        currencies: {
          'GBP': { bookings: 7, nights: 21, amount: 4200, tax: 420 }
        },
        properties: ['3305'],
        dates: ['2025-01-19', '2025-01-23']
      }
    ]);

    setAvailableRegions(['RU', 'US', 'UK']);
    setAvailableCurrencies(['USD', 'EUR', 'GBP']);
  };

  // Chart data preparation - Region-wise
  const prepareChartData = () => {
    if (!cancelData || !Array.isArray(cancelData) || cancelData.length === 0) {
      console.log('No chart data available:', cancelData);
      return [];
    }
    
    return cancelData.map(region => ({
      region: region.region || 'Unknown',
      totalBookings: region.total_bookings || 0,
      totalAmount: region.total_amount || 0,
      totalTax: region.total_tax || 0,
      uniqueProperties: region.properties ? region.properties.length : 0
    }));
  };

  const prepareRegionChartData = () => {
    if (!summaryData || !summaryData.regions || !Array.isArray(summaryData.regions)) {
      console.log('No region chart data available:', summaryData);
      return [];
    }
    
    const chartData = summaryData.regions.map(region => ({
      region: region.region || 'Unknown',
      totalBookings: region.total_bookings || 0,
      totalAmount: region.total_amount || 0,
      totalTax: region.total_tax || 0,
      uniqueProperties: region.unique_properties || 0
    }));
    
    console.log('Chart data prepared:', chartData);
    return chartData;
  };

  // Pagination
  const indexOfLastRecord = currentPage * recordsPerPage;
  const indexOfFirstRecord = indexOfLastRecord - recordsPerPage;
  const currentRecords = cancelData.slice(indexOfFirstRecord, indexOfLastRecord);
  const totalPages = Math.ceil(cancelData.length / recordsPerPage);

  const renderOverviewTab = () => (
    <div className="space-y-6">
      {/* Chart First */}
      <div className="grid grid-cols-1 gap-6">
        {/* Region-wise Cancellations Bar Chart */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Cancellations by Region</h3>
          {prepareRegionChartData().length > 0 ? (
            <ResponsiveContainer width="100%" height={400}>
              <BarChart data={prepareRegionChartData()}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="region" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="totalBookings" fill="#ef4444" name="Cancellations" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-96 text-gray-500">
              <div className="text-center">
                <TrendingDown className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                <p className="text-lg font-medium">No cancellation data available</p>
                <p className="text-sm">Please select a date range and fetch data to view the chart</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Summary Cards After Chart */}
      {summaryData && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Cancellation Bookings</p>
                <p className="text-2xl font-bold text-red-600">{summaryData.total_bookings || 0}</p>
              </div>
              <XCircle className="h-8 w-8 text-red-500" />
            </div>
          </div>
          
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Cancellation Nights</p>
                <p className="text-2xl font-bold text-blue-600">
                  {(summaryData.total_nights || 0).toLocaleString()}
                </p>
              </div>
              <Calendar className="h-8 w-8 text-blue-500" />
            </div>
          </div>
          
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Average Cancellation Rate</p>
                <p className="text-2xl font-bold text-orange-600">
                  {summaryData.total_bookings && summaryData.total_nights 
                    ? ((summaryData.total_bookings / summaryData.total_nights) * 100).toFixed(1) + '%'
                    : '0%'
                  }
                </p>
              </div>
              <TrendingDown className="h-8 w-8 text-orange-500" />
            </div>
          </div>
          
        </div>
      )}
    </div>
  );


  const renderSummaryTab = () => (
    <div className="space-y-6">
      {/* Summary Statistics */}
      {summaryData && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Summary Statistics</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-red-50 rounded-lg">
              <p className="text-2xl font-bold text-red-600">{summaryData.total_bookings}</p>
              <p className="text-sm text-gray-600">Total Cancellations</p>
            </div>
            <div className="text-center p-4 bg-orange-50 rounded-lg">
              <p className="text-2xl font-bold text-orange-600">{summaryData.total_nights}</p>
              <p className="text-sm text-gray-600">Total Nights Lost</p>
            </div>
          </div>
        </div>
      )}

      {/* Region Breakdown Table */}
      {summaryData && summaryData.regions && summaryData.regions.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Region Breakdown</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Region
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Bookings
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Nights
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Properties
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {summaryData.regions.map((region, index) => (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {region.region}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {region.total_bookings}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {region.total_nights}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {region.unique_properties}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Filters Section */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Date Range */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                From Date
              </label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                To Date
              </label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            {/* Currency */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Currency
              </label>
              <select
                value={selectedCurrency}
                onChange={(e) => setSelectedCurrency(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                <option value="">All Currencies</option>
                {availableCurrencies.map(currency => (
                  <option key={currency} value={currency}>{currency}</option>
                ))}
              </select>
            </div>

            {/* Region */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Region
              </label>
              <select
                value={selectedRegion}
                onChange={(e) => setSelectedRegion(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                <option value="">All Regions</option>
                {availableRegions.map(region => (
                  <option key={region} value={region}>{region}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={() => {
                setFromDate(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
                setToDate(new Date().toISOString().split('T')[0]);
                setSelectedCurrency('');
                setSelectedRegion('');
              }}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-500"
            >
              Reset
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-50"
            >
              {loading ? <LoadingSpinner size="sm" /> : 'Apply Filters'}
            </button>
          </div>
        </form>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6" aria-label="Tabs">
            {[
              { id: 'overview', name: 'Overview', icon: TrendingDown },
              { id: 'summary', name: 'Summary', icon: CheckCircle }
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => handleTabChange(tab.id as any)}
                  className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors duration-200 ${
                    isActive
                      ? 'border-red-500 text-red-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    <Icon className="h-4 w-4" />
                    <span>{tab.name}</span>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {loading && (
            <div className="flex justify-center items-center py-12">
              <LoadingSpinner size="lg" />
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-6">
              <div className="flex">
                <AlertTriangle className="h-5 w-5 text-red-400" />
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-red-800">Error</h3>
                  <div className="mt-2 text-sm text-red-700">{error}</div>
                </div>
              </div>
            </div>
          )}

          {!loading && !error && (
            <>
              {activeTab === 'overview' && renderOverviewTab()}
              {activeTab === 'summary' && renderSummaryTab()}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
