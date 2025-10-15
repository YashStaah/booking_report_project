import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Calendar, User, MapPin, CreditCard, RefreshCw, Eye } from 'lucide-react';
import { LoadingSpinner } from '../UI/LoadingSpinner';
import { BookingDetailsModal } from '../UI/BookingDetailsModal';
import { Pagination } from '../UI/Pagination';
import { apiService } from '../../services/api';
import { GlobalEnvBooking100Request, GlobalEnvBooking100Response, BookingRecord } from '../../types/api';
import { getOTADisplay } from '../../utils/otaUtils';
import { useApiWithCache } from '../../hooks/useApiWithCache';

function getTodayYYYYMMDD() {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export const GlobalBookingSummary: React.FC = React.memo(() => {
  const [globalFilterType, setGlobalFilterType] = useState<'booking_date' | 'stay_date'>('booking_date');
  const [globalDate, setGlobalDate] = useState<string>(getTodayYYYYMMDD());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<BookingRecord | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [recordsPerPage, setRecordsPerPage] = useState(10);

  // Helper to format date to DD-MM-YYYY
  const formatToDDMMYYYY = useCallback((dateStr: string) => {
    if (!dateStr) return '';
    const [yyyy, mm, dd] = dateStr.split('-');
    return `${dd}-${mm}-${yyyy}`;
  }, []);

  // Helper to format date for display
  const formatDate = useCallback((dateString: string) => {
    if (!dateString) return '';
    const d = new Date(dateString);
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }, []);



  // Status badge color
  const getStatusColor = useCallback((status: string) => {
    switch (status) {
      case 'C': return 'bg-green-100 text-green-800 border-green-200';
      case 'M': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'X': return 'bg-red-100 text-red-800 border-red-200';
      case 'B': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  }, []);

  // Status text
  const getStatusText = useCallback((status: string) => {
    switch (status) {
      case 'C': return 'Confirmed';
      case 'M': return 'Modified';
      case 'X': return 'Cancelled';
      case 'B': return 'Cancelled';
      default: return status;
    }
  }, []);

  // Memoized API call function
  const fetchGlobalBookings = useCallback(async () => {
      const req: GlobalEnvBooking100Request = {
      filter_type: globalFilterType === 'booking_date' ? 'cd' : 'sd',  // Convert to API format
      date: formatToDDMMYYYY(globalDate),
      };
    return await apiService.getGlobalEnvBooking100(req);
  }, [globalFilterType, globalDate, formatToDDMMYYYY]);

  // Use the optimized API hook with caching
  const {
    data: globalBookings,
    loading: globalLoading,
    error: globalError,
    retryCount,
    refresh,
    isCached
  } = useApiWithCache(
    fetchGlobalBookings,
    [globalFilterType, globalDate],
    {
      cacheKey: `global-bookings-${globalFilterType}-${globalDate}`,
      cacheDuration: 5 * 60 * 1000, // 5 minutes cache
      debounceDelay: 500, // 500ms debounce
      retryAttempts: 3,
      retryDelay: 2000,
      skipInitialCall: false // Auto-fetch on mount
    }
  );

  // Handle form submission
  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1); // Reset to first page when filtering
    refresh();
  }, [refresh]);

  // Handle filter type change
  const handleFilterTypeChange = useCallback((newType: 'booking_date' | 'stay_date') => {
    setGlobalFilterType(newType);
    setCurrentPage(1); // Reset to first page
  }, []);

  // Handle date change
  const handleDateChange = useCallback((newDate: string) => {
    setGlobalDate(newDate);
    setCurrentPage(1); // Reset to first page
  }, []);

  const handleViewDetails = useCallback((booking: BookingRecord) => {
    setSelectedBooking(booking);
    setIsModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
    setSelectedBooking(null);
  }, []);

  // Memoized pagination data
  const paginatedBookings = useMemo(() => {
    if (!globalBookings?.bookings) return [];
    
  const startIndex = (currentPage - 1) * recordsPerPage;
  const endIndex = startIndex + recordsPerPage;
    return globalBookings.bookings.slice(startIndex, endIndex);
  }, [globalBookings, currentPage, recordsPerPage]);

  const totalPages = useMemo(() => {
    if (!globalBookings?.bookings) return 0;
    return Math.ceil(globalBookings.bookings.length / recordsPerPage);
  }, [globalBookings, recordsPerPage]);

  // Handle page change
  const handlePageChange = useCallback((page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Handle records per page change
  const handleRecordsPerPageChange = useCallback((newRecordsPerPage: number) => {
    setRecordsPerPage(newRecordsPerPage);
    setCurrentPage(1); // Reset to first page
  }, []);

  return (
    <div className="space-y-4">
      {/* Header Section */}
      <div className="bg-gradient-to-r from-purple-600 to-purple-800 rounded-lg p-4 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold mb-1">Global Booking Summary</h2>
            <p className="text-purple-100 text-xs">
              Last 100 bookings filtered by date and type across all properties
            </p>
          </div>
          <div className="text-right">
            <p className="text-purple-100 text-xs">Filter Type</p>
            <p className="text-sm font-semibold">
              {globalFilterType === 'booking_date' ? 'Booking Date' : 'Stay Date'}
            </p>
          </div>
        </div>
      </div>

      {/* Filter Section */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-gray-900">Filter</h3>
          <RefreshCw className="h-4 w-4 text-gray-400" />
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <label className="block text-xs font-medium text-gray-600 mb-1">Filter Type</label>
              <select
                value={globalFilterType}
                onChange={(e) => handleFilterTypeChange(e.target.value as 'booking_date' | 'stay_date')}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
              >
                <option value="booking_date">Booking Date</option>
                <option value="stay_date">Stay Date</option>
              </select>
            </div>
            
            <div className="sm:w-40">
              <label className="block text-xs font-medium text-gray-600 mb-1">Date</label>
              <input
                type="date"
                value={globalDate}
                onChange={(e) => handleDateChange(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
              />
            </div>
          </div>

          <div className="flex justify-end">
              <button
                type="submit"
                disabled={globalLoading}
              className="bg-gradient-to-r from-purple-600 to-purple-700 text-white px-8 py-3 rounded-lg hover:from-purple-700 hover:to-purple-800 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 shadow-lg"
              >
                {globalLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                    <span>Loading...</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-4 w-4" />
                  <span>Load Bookings</span>
                  </>
                )}
              </button>
          </div>
        </form>
      </div>

      {/* Error Display */}
      {globalError && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-6">
          <div className="flex items-center space-x-3">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center">
                <span className="text-red-600 text-sm font-medium">!</span>
              </div>
            </div>
            <div>
              <h3 className="text-red-800 font-medium">Error Loading Bookings</h3>
              <p className="text-red-700 text-sm mt-1">{globalError}</p>
              {retryCount > 0 && (
                <p className="text-red-600 text-xs mt-1">Retry attempt: {retryCount}/3</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Loading State */}
      {globalLoading && (
        <div className="flex items-center justify-center h-64">
          <LoadingSpinner size="lg" />
        </div>
      )}

      {/* Data Display */}
      {globalBookings && !globalLoading && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Global Bookings</h3>
            <p className="text-sm text-gray-600 mt-1">
                  Showing {globalBookings.bookings.length} bookings for {formatDate(globalDate)}
                  {isCached && (
                    <span className="ml-2 text-blue-600 text-xs">(Cached data)</span>
                  )}
            </p>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={refresh}
                  className="text-purple-600 hover:text-purple-700 transition-colors duration-200"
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
                {paginatedBookings.map((booking) => (
                    <tr key={booking._id} className="hover:bg-gray-50 transition-colors duration-150">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <Calendar className="h-4 w-4 text-gray-400 mr-2" />
                          <span className="text-sm font-medium text-gray-900">{booking._id.slice(-8)}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full border ${getStatusColor(booking.booking_status)}`}>
                          {getStatusText(booking.booking_status)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <MapPin className="h-4 w-4 text-gray-400 mr-2" />
                          <span className={`text-sm ${getOTADisplay(booking.channel_id).isKnown ? 'text-gray-900 font-medium' : 'text-gray-600'}`}>
                            {getOTADisplay(booking.channel_id).name}
                          </span>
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
                      <td className="px-6 py-4 whitespace-nowrap">
                        <button
                          onClick={() => handleViewDetails(booking)}
                        className="flex items-center justify-center w-8 h-8 bg-purple-100 hover:bg-purple-200 text-purple-600 rounded-full transition-colors duration-200"
                          title="View booking details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {/* Pagination */}
          {totalPages > 1 && (
            <div className="bg-gray-50 px-6 py-4 border-t border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <label className="text-sm text-gray-700">Records per page:</label>
                  <select
                    value={recordsPerPage}
                    onChange={(e) => handleRecordsPerPageChange(Number(e.target.value))}
                    className="border border-gray-300 rounded px-2 py-1 text-sm"
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                  </select>
                </div>
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
                  totalRecords={globalBookings?.bookings?.length || 0}
              recordsPerPage={recordsPerPage}
              onPageChange={handlePageChange}
              onRecordsPerPageChange={handleRecordsPerPageChange}
                  startIndex={(currentPage - 1) * recordsPerPage}
                  endIndex={Math.min(currentPage * recordsPerPage, globalBookings?.bookings?.length || 0)}
            />
              </div>
            </div>
          )}
        </div>
      )}

      {/* No Data State */}
      {globalBookings && !globalLoading && globalBookings.bookings.length === 0 && (
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-12 text-center">
          <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Bookings Found</h3>
          <p className="text-gray-500">No bookings found for the selected date and filter type.</p>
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