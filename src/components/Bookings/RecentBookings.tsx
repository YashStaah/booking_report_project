import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Calendar, User, MapPin, CreditCard, RefreshCw, Eye } from 'lucide-react';
import { LoadingSpinner } from '../UI/LoadingSpinner';
import { PropertySelect } from '../UI/PropertySelect';
import { BookingDetailsModal } from '../UI/BookingDetailsModal';
import { apiService } from '../../services/api';
import { Last10BookingsResponse, BookingRecord } from '../../types/api';
import { properties } from '../../data/properties';
import { getOTADisplay } from '../../utils/otaUtils';
import { useApiWithCache } from '../../hooks/useApiWithCache';

export const RecentBookings: React.FC = React.memo(() => {
  const [propertyId, setPropertyId] = useState('10127');
  const [type, setType] = useState<'booking_date' | 'stay_date'>('booking_date');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<BookingRecord | null>(null);

  // Memoized API call function with timeout handling
  const fetchRecentBookings = useCallback(async (): Promise<Last10BookingsResponse> => {
      const requestData = {
        property_id: propertyId,
        type: type === 'booking_date' ? 'cd' : 'sd'  // Convert to API format
      };

      console.log('🔄 Fetching recent bookings with:', requestData);
      
    // Add timeout to prevent hanging requests
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('Request timeout after 15 seconds')), 15000);
    });
    
    const apiPromise = apiService.getLast10Bookings(requestData);
    
    // Race between API call and timeout
    return await Promise.race([apiPromise, timeoutPromise]);
  }, [propertyId, type]);

  // Use the optimized API hook with better caching settings
  const {
    data,
    loading,
    error,
    retryCount,
    refresh,
    isCached
  } = useApiWithCache<Last10BookingsResponse>(
    fetchRecentBookings,
    [propertyId, type],
    {
      cacheKey: `recent-bookings-${propertyId}-${type}`,
      cacheDuration: 5 * 60 * 1000, // Increased to 5 minutes for better performance
      debounceDelay: 800, // Increased debounce to prevent rapid calls
      retryAttempts: 2, // Reduced retry attempts to prevent hanging
      retryDelay: 3000, // Increased retry delay
      skipInitialCall: false // Auto-fetch on mount
    }
  );

  // Debounced property change to prevent rapid API calls
  const [debouncedPropertyId, setDebouncedPropertyId] = useState(propertyId);
  const [debouncedType, setDebouncedType] = useState(type);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedPropertyId(propertyId);
      setDebouncedType(type);
    }, 1000); // 1 second debounce for property/type changes

    return () => clearTimeout(timer);
  }, [propertyId, type]);

  // Only fetch when debounced values change
  useEffect(() => {
    if (debouncedPropertyId !== propertyId || debouncedType !== type) {
      refresh();
    }
  }, [debouncedPropertyId, debouncedType, refresh]);

  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    refresh();
  }, [refresh]);

  const formatDate = useCallback((dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }, []);

  const getStatusColor = useCallback((status: string) => {
    switch (status) {
      case 'C': return 'bg-green-100 text-green-800 border-green-200';
      case 'M': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'X': return 'bg-red-100 text-red-800 border-red-200';
      case 'B': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  }, []);

  const getStatusText = useCallback((status: string) => {
    switch (status) {
      case 'C': return 'Confirmed';
      case 'M': return 'Modified';
      case 'X': return 'Cancelled';
      case 'B': return 'Cancelled';
      default: return status;
    }
  }, []);

  const handleViewDetails = useCallback((booking: BookingRecord) => {
    setSelectedBooking(booking);
    setIsModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
    setSelectedBooking(null);
  }, []);

  // Memoized data for display
  const currentRecords = useMemo(() => {
    return data?.last_10_bookings || [];
  }, [data]);

  const selectedProperty = useMemo(() => {
    return properties.find(p => p.id === propertyId);
  }, [propertyId]);

  // Performance optimization: Only re-render when necessary
  const memoizedPropertySelect = useMemo(() => (
    <div className="[&_button]:py-1.5 [&_button]:text-xs [&_button]:px-2 [&_button]:h-7">
      <PropertySelect
        properties={properties}
        value={propertyId}
        onChange={(value) => setPropertyId(Array.isArray(value) ? value[0] : value)}
        placeholder="Select property..."
      />
    </div>
  ), [propertyId]);

  return (
    <div className="space-y-3">
      {/* Header Section */}
      <div className="bg-gradient-to-r from-green-600 to-green-800 rounded-md p-3 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold mb-0.5">Recent Bookings</h2>
            <p className="text-green-100 text-xs">
              {selectedProperty ? `${selectedProperty.name} (${selectedProperty.id})` : `Property ${propertyId}`}
            </p>
          </div>
          <div className="text-right">
            <p className="text-green-100 text-xs">Sort By</p>
            <p className="text-xs font-semibold">{type === 'booking_date' ? 'Booking Date' : 'Stay Date'}</p>
          </div>
        </div>
      </div>

      {/* Filter Section */}
      <div className="bg-white rounded-md shadow-sm border border-gray-200 p-3">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-gray-900">Filter</h3>
          <RefreshCw className="h-3 w-3 text-gray-400" />
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Property
              </label>
              {memoizedPropertySelect}
            </div>
            
            <div className="sm:w-32">
              <label className="block text-xs font-medium text-gray-600 mb-1">Sort By</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as 'booking_date' | 'stay_date')}
                className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-green-500 focus:border-transparent transition-all duration-200"
              >
                <option value="booking_date">Booking Date</option>
                <option value="stay_date">Stay Date</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={loading}
                className="bg-green-600 text-white px-3 py-1.5 rounded text-xs hover:bg-green-700 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-1"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-2.5 w-2.5 border-2 border-white border-t-transparent"></div>
                    <span>Loading...</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-2.5 w-2.5" />
                    <span>Refresh</span>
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
              <h3 className="text-red-800 font-medium">Error Loading Bookings</h3>
              <p className="text-red-700 text-sm mt-1">{error}</p>
              {retryCount > 0 && (
                <p className="text-red-600 text-xs mt-1">Retry attempt: {retryCount}/2</p>
              )}
              {error.includes('timeout') && (
                <p className="text-red-600 text-xs mt-1">Request took too long. Try refreshing.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <LoadingSpinner size="lg" />
            <p className="mt-4 text-gray-600">Loading recent bookings...</p>
            <p className="text-sm text-gray-500">This may take a few seconds</p>
          </div>
        </div>
      )}

      {/* Data Display */}
      {data && !loading && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Recent Bookings</h3>
            <p className="text-sm text-gray-600 mt-1">
                  Showing {currentRecords.length} most recent bookings
                  {isCached && (
                    <span className="ml-2 text-blue-600 text-xs">(Cached data)</span>
                  )}
                </p>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={refresh}
                  className="text-green-600 hover:text-green-700 transition-colors duration-200"
                  title="Refresh data"
                >
                  <RefreshCw className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Booking ID</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Channel</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Currency</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Booking Date</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Check-in</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Check-out</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {currentRecords.map((booking: BookingRecord) => (
                  <tr key={booking._id} className="hover:bg-gray-50 transition-colors duration-150">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center mr-3">
                          <Calendar className="h-4 w-4 text-green-600" />
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {booking._id.slice(-8)}
                          </div>
                          <div className="text-sm text-gray-500">
                            Property: {booking.property_id}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full border ${getStatusColor(booking.booking_status)}`}>
                        {getStatusText(booking.booking_status)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <MapPin className="h-4 w-4 text-gray-400 mr-2" />
                        <span className="text-sm text-gray-900">{booking.channel_id}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <CreditCard className="h-4 w-4 text-gray-400 mr-2" />
                        <span className="text-sm text-gray-900">{booking.curr}</span>
                      </div>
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
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => handleViewDetails(booking)}
                        className="text-green-600 hover:text-green-900 transition-colors duration-200 flex items-center space-x-1"
                      >
                        <Eye className="h-4 w-4" />
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* No Data State */}
      {data && !loading && currentRecords.length === 0 && (
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-12 text-center">
          <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Recent Bookings</h3>
          <p className="text-gray-500">No bookings found for the selected criteria.</p>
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
});