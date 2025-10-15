import React, { useState, useEffect, useMemo } from 'react';
import { Search, Download, Filter, Eye } from 'lucide-react';
import { LoadingSpinner } from '../UI/LoadingSpinner';
import { PropertySelect } from '../UI/PropertySelect';
import { BookingDetailsModal } from '../UI/BookingDetailsModal';
import { Pagination } from '../UI/Pagination';
import { apiService } from '../../services/api';
import { BookingRecord, Property } from '../../types/api';
import { properties } from '../../data/properties';
import { getOTADisplay } from '../../utils/otaUtils';
import { useDataContext } from '../../contexts/DataContext';

export const BookingFilters: React.FC = () => {
  const { dashboardData, isDashboardDataLoaded } = useDataContext();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<BookingRecord[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<BookingRecord | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [recordsPerPage, setRecordsPerPage] = useState(10);
  const [separateResults, setSeparateResults] = useState<{[key: string]: BookingRecord[]}>({});
  const [isSeparateMode, setIsSeparateMode] = useState(false);
  const [dynamicProperties, setDynamicProperties] = useState<Property[]>([]);
  const [propertiesLoading, setPropertiesLoading] = useState(false);
  const [filters, setFilters] = useState({
    property_id: ['26136'],
    booking_status: '',
    type: 'combine' as 'combine' | 'seprate',
    create_date: '',
    first_checkin_date: '',
    last_checkout_date: ''
  });

  // Get properties directly from dashboard data (exact same as dashboard uses)
  const availableProperties = useMemo(() => {
    // Use the exact same properties that the dashboard is using
    if (dashboardData && dashboardData.filteredProperties && dashboardData.filteredProperties.length > 0) {
      console.log(`📊 BookingFilters: Using EXACT dashboard properties (${dashboardData.filteredProperties.length} properties for ${dashboardData.product})`);
      return dashboardData.filteredProperties; // Same properties as dashboard
    }
    
    // Fallback to dynamic properties if dashboard properties not available yet
    if (dynamicProperties.length > 0) {
      console.log(`📊 BookingFilters: Using dynamic properties (${dynamicProperties.length} properties)`);
      return dynamicProperties;
    }
    
    // Final fallback to static properties
    console.log('📊 BookingFilters: Using static properties as final fallback');
    return properties;
  }, [dashboardData, dynamicProperties]);

  // Fetch properties when dashboard product changes (same as dashboard)
  useEffect(() => {
    if (dashboardData && isDashboardDataLoaded && dashboardData.product) {
      console.log('📊 BookingFilters: Syncing with dashboard product:', dashboardData.product);
      fetchPropertiesByProduct(dashboardData.product);
    }
  }, [dashboardData, isDashboardDataLoaded]);

  // Fetch properties using the same method as dashboard
  const fetchPropertiesByProduct = async (productType: string) => {
    try {
      setPropertiesLoading(true);
      const response = await apiService.getPropertiesByProduct(productType);
      if (response.success && response.properties) {
        const convertedProperties: Property[] = response.properties.map((prop: any) => ({
          id: prop._id,
          name: prop.property_name
        }));
        setDynamicProperties(convertedProperties);
        console.log(`📊 BookingFilters: Fetched ${convertedProperties.length} properties for product: ${productType} (same as dashboard)`);
      } else {
        console.warn('📊 BookingFilters: No properties found for product:', productType);
        setDynamicProperties([]);
      }
    } catch (error) {
      console.error('📊 BookingFilters: Error fetching properties:', error);
      setDynamicProperties([]);
    } finally {
      setPropertiesLoading(false);
    }
  };

  const handleFilterChange = (field: string, value: any) => {
    setFilters(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handlePropertyIdChange = (value: string | string[]) => {
    // Handle both single and multiple property selection
    const propertyIds = Array.isArray(value) ? value : [value];
    setFilters(prev => ({
      ...prev,
      property_id: propertyIds
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    
    try {
      const filterData: any = {
        property_id: filters.property_id,
        type: filters.type
      };

      if (filters.booking_status) {
        filterData.booking_status = filters.booking_status;
      }

      if (filters.create_date) {
        filterData.create_date = filters.create_date;
      } else if (filters.first_checkin_date && filters.last_checkout_date) {
        filterData.first_checkin_date = filters.first_checkin_date;
        filterData.last_checkout_date = filters.last_checkout_date;
      }

      const response = await apiService.getBookingFilter(filterData);
      
      // Handle both response types: 'combine' (array) and 'seprate' (object)
      if (Array.isArray(response)) {
        // Combine mode - response is an array
        setResults(response);
        setSeparateResults({});
        setIsSeparateMode(false);
      } else if (typeof response === 'object' && response !== null) {
        // Separate mode - response is an object grouped by property_id
        setSeparateResults(response);
        setResults([]);
        setIsSeparateMode(true);
      } else {
        setResults([]);
        setSeparateResults({});
        setIsSeparateMode(false);
      }
      resetPagination();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch filtered bookings');
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const exportResults = () => {
    if (results.length === 0) return;
    
    const csvContent = [
      ['Booking ID', 'Property ID', 'Status', 'Channel', 'Currency', 'Booking Date', 'Check-in', 'Check-out'],
      ...results.map(booking => [
        booking._id,
        booking.property_id,
        booking.booking_status,
        booking.channel_id,
        booking.curr,
        booking.create_date,
        booking.first_checkin_date,
        booking.last_checkout_date
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'booking_results.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const formatDate = (dateString: string | any) => {
    if (!dateString || dateString === '' || dateString === null || dateString === undefined) {
      return 'Invalid Date';
    }
    
    let date: Date;
    
    // Handle MongoDB BSON date format: {"$date": "2025-01-21T09:26:44.000Z"}
    if (typeof dateString === 'object' && dateString.$date) {
      date = new Date(dateString.$date);
    } else {
      // Handle regular date strings
      date = new Date(dateString);
    }
    
    // Check if the date is valid
    if (isNaN(date.getTime())) {
      return 'Invalid Date';
    }
    
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'C': return 'bg-green-100 text-green-800';
      case 'M': return 'bg-blue-100 text-blue-800';
      case 'X': return 'bg-red-100 text-red-800';
      case 'B': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'C': return 'Confirmed';
      case 'M': return 'Modified';
      case 'X': return 'Cancelled';
      case 'B': return 'Cancelled';
      default: return status;
    }
  };

  const handleViewDetails = (booking: BookingRecord) => {
    setSelectedBooking(booking);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedBooking(null);
  };

  // Pagination calculations
  const totalPages = Math.ceil(results.length / recordsPerPage);
  const startIndex = (currentPage - 1) * recordsPerPage;
  const endIndex = startIndex + recordsPerPage;
  const currentRecords = results.slice(startIndex, endIndex);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleRecordsPerPageChange = (newRecordsPerPage: number) => {
    setRecordsPerPage(newRecordsPerPage);
    setCurrentPage(1); // Reset to first page when changing records per page
  };

  const resetPagination = () => {
    setCurrentPage(1);
  };

  return (
    <div className="space-y-4">
      {/* Header Section */}
      <div className="bg-gradient-to-r from-purple-600 to-purple-800 rounded-lg p-4 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold mb-1">Advanced Booking Filters</h2>
          </div>
          <Filter className="h-5 w-5 text-purple-200" />
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Property Selection (Multiple)
                {availableProperties.length > 0 && (
                  <span className="text-xs text-gray-500 ml-1">
                    ({availableProperties.length} properties available - same as dashboard)
                  </span>
                )}
              </label>
              {propertiesLoading ? (
                <div className="flex items-center space-x-2 text-gray-500">
                  <LoadingSpinner className="h-4 w-4" />
                  <span className="text-sm">Loading properties...</span>
                </div>
              ) : (
                <PropertySelect
                  properties={availableProperties}
                  value={filters.property_id}
                  onChange={handlePropertyIdChange}
                  placeholder="Search and select properties..."
                  multiple={true}
                  showSelectAll={true}
                />
              )}
            </div>
            
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Booking Status</label>
              <select
                value={filters.booking_status}
                onChange={(e) => handleFilterChange('booking_status', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
              >
                <option value="">All Statuses</option>
                <option value="C">Confirmed</option>
                <option value="M">Modified</option>
                <option value="X">Cancelled</option>
              </select>
            </div>
            
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Response Type</label>
              <select
                value={filters.type}
                onChange={(e) => handleFilterChange('type', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
              >
                <option value="combine">Combined</option>
                <option value="seprate">Separate by Property</option>
              </select>
            </div>
          </div>

          <div className="border-t pt-4">
            <h3 className="text-xs font-medium text-gray-600 mb-3">Date Filters (choose one)</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Booking Date</label>
                <input
                  type="date"
                  value={filters.create_date}
                  onChange={(e) => handleFilterChange('create_date', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
                />
              </div>
              
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Check-in Date From</label>
                <input
                  type="date"
                  value={filters.first_checkin_date}
                  onChange={(e) => handleFilterChange('first_checkin_date', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
                />
              </div>
              
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Check-out Date To</label>
                <input
                  type="date"
                  value={filters.last_checkout_date}
                  onChange={(e) => handleFilterChange('last_checkout_date', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-3 pt-3">
            <button
              type="submit"
              disabled={loading}
              className="bg-gradient-to-r from-purple-600 to-purple-700 text-white px-4 py-2 rounded-md hover:from-purple-700 hover:to-purple-800 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 text-sm"
            >
              <Search className="h-3 w-3" />
              <span>{loading ? 'Searching...' : 'Search Bookings'}</span>
            </button>
            
            {results.length > 0 && (
              <button
                type="button"
                onClick={exportResults}
                className="bg-gradient-to-r from-green-600 to-green-700 text-white px-4 py-2 rounded-md hover:from-green-700 hover:to-green-800 transition-all duration-200 flex items-center space-x-2 text-sm"
              >
                <Download className="h-3 w-3" />
                <span>Export Results</span>
              </button>
            )}
          </div>
        </form>
      </div>

      {loading && <LoadingSpinner className="py-8" />}
      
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
            </div>
          </div>
        </div>
      )}

      {/* Combined Results */}
      {results.length > 0 && !loading && !isSeparateMode && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">
              Search Results (Combined)
            </h3>
            <p className="text-sm text-gray-600 mt-1">
              Found {results.length} bookings matching your criteria
            </p>
          </div>
          
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Booking ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Property</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Channel</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Channel ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Currency</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Booking Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Check-in</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Check-out</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {currentRecords.map((booking) => (
                  <tr key={booking._id} className="hover:bg-gray-50 transition-colors duration-150">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {booking._id.slice(-8)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {booking.property_id}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(booking.booking_status)}`}>
                        {getStatusText(booking.booking_status)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {getOTADisplay(booking.channel_id).name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-medium">
                      {booking.channel_id}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {booking.curr}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatDate(booking.create_date)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatDate(booking.first_checkin_date)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatDate(booking.last_checkout_date)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <button
                        onClick={() => handleViewDetails(booking)}
                        className="inline-flex items-center justify-center w-8 h-8 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200 transition-colors duration-200"
                        title="View Details"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {/* Professional Pagination */}
          {results.length > 0 && (
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalRecords={results.length}
              recordsPerPage={recordsPerPage}
              onPageChange={handlePageChange}
              onRecordsPerPageChange={handleRecordsPerPageChange}
              startIndex={startIndex}
              endIndex={endIndex}
            />
          )}
        </div>
      )}

      {/* Separate Results - Multiple Tables */}
      {isSeparateMode && !loading && Object.keys(separateResults).length > 0 && (
        <div className="space-y-6">
          {Object.entries(separateResults).map(([propertyId, propertyRecords]) => {
            const property = availableProperties.find(p => p.id === propertyId);
            const propertyName = property ? property.name : `Property ${propertyId}`;
            
            return (
              <div key={propertyId} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {propertyName} ({propertyId})
                  </h3>
                  <p className="text-sm text-gray-600 mt-1">
                    Found {propertyRecords.length} bookings for this property
                  </p>
                </div>
                
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Booking ID</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Channel</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Channel ID</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Currency</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Booking Date</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Check-in</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Check-out</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {propertyRecords.map((booking) => (
                        <tr key={booking._id} className="hover:bg-gray-50 transition-colors duration-150">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            {booking._id.slice(-8)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(booking.booking_status)}`}>
                              {getStatusText(booking.booking_status)}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {getOTADisplay(booking.channel_id).name}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-medium">
                            {booking.channel_id}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {booking.curr}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {formatDate(booking.create_date)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {formatDate(booking.first_checkin_date)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {formatDate(booking.last_checkout_date)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            <button
                              onClick={() => handleViewDetails(booking)}
                              className="inline-flex items-center justify-center w-8 h-8 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200 transition-colors duration-200"
                              title="View Details"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Booking Details Modal */}
      {isModalOpen && selectedBooking && (
        <BookingDetailsModal
          booking={selectedBooking}
          isOpen={isModalOpen}
          onClose={handleCloseModal}
        />
      )}
    </div>
  );
};