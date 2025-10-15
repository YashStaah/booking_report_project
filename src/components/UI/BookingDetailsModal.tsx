import React from 'react';
import { X, Calendar, User, MapPin, CreditCard, Clock, Bed } from 'lucide-react';
import { BookingRecord } from '../../types/api';
import { getOTADisplay } from '../../utils/otaUtils';

interface BookingDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  booking: BookingRecord | null;
}

export const BookingDetailsModal: React.FC<BookingDetailsModalProps> = ({
  isOpen,
  onClose,
  booking
}) => {
  if (!isOpen || !booking) return null;

  // Debug logging for date fields
  try {
    console.log('🔍 Booking Details - Date Debug:', {
      create_date: booking.create_date,
      modified_date: booking.modified_date,
      first_checkin_date: booking.first_checkin_date,
      last_checkout_date: booking.last_checkout_date,
      rooms: booking.rooms?.map(room => ({
        checkin_date: room?.checkin_date,
        checkout_date: room?.checkout_date
      }))
    });
  } catch (error) {
    console.error('❌ Error in debug logging:', error);
  }

  const formatDate = (dateInput: any) => {
    if (!dateInput) {
      return 'Not available';
    }
    
    let date: Date;
    
    try {
      // Handle MongoDB date format: {"$date": "2025-08-07T01:55:19Z"}
      if (dateInput && typeof dateInput === 'object' && dateInput.$date) {
        date = new Date(dateInput.$date);
      }
      // Handle string format
      else if (typeof dateInput === 'string') {
        if (dateInput === 'null' || dateInput === 'undefined') {
          return 'Not available';
        }
        
        // Handle different date formats
        if (dateInput.includes('T')) {
          // ISO format or similar
          date = new Date(dateInput);
        } else if (dateInput.includes('-')) {
          // YYYY-MM-DD format
          date = new Date(dateInput + 'T00:00:00');
        } else if (dateInput.includes('/')) {
          // MM/DD/YYYY or DD/MM/YYYY format
          date = new Date(dateInput);
        } else {
          // Try as timestamp
          date = new Date(parseInt(dateInput));
        }
      }
      // Handle Date object
      else if (dateInput instanceof Date) {
        date = dateInput;
      }
      else {
        console.warn('⚠️ Unsupported date format:', dateInput);
        return 'Invalid Date';
      }
      
      if (isNaN(date.getTime())) {
        console.warn('⚠️ Invalid date:', dateInput);
        return 'Invalid Date';
      }
      
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch (error) {
      console.error('❌ Error formatting date:', dateInput, error);
      return 'Invalid Date';
    }
  };

  const formatDateTime = (dateInput: any) => {
    if (!dateInput) {
      return 'Not available';
    }
    
    let date: Date;
    
    try {
      // Handle MongoDB date format: {"$date": "2025-08-07T01:55:19Z"}
      if (dateInput && typeof dateInput === 'object' && dateInput.$date) {
        date = new Date(dateInput.$date);
      }
      // Handle string format
      else if (typeof dateInput === 'string') {
        if (dateInput === 'null' || dateInput === 'undefined') {
          return 'Not available';
        }
        
        // Handle different date formats
        if (dateInput.includes('T')) {
          // ISO format or similar
          date = new Date(dateInput);
        } else if (dateInput.includes('-')) {
          // YYYY-MM-DD format
          date = new Date(dateInput + 'T00:00:00');
        } else if (dateInput.includes('/')) {
          // MM/DD/YYYY or DD/MM/YYYY format
          date = new Date(dateInput);
        } else {
          // Try as timestamp
          date = new Date(parseInt(dateInput));
        }
      }
      // Handle Date object
      else if (dateInput instanceof Date) {
        date = dateInput;
      }
      else {
        console.warn('⚠️ Unsupported date format:', dateInput);
        return 'Invalid Date';
      }
      
      if (isNaN(date.getTime())) {
        console.warn('⚠️ Invalid date:', dateInput);
        return 'Invalid Date';
      }
      
      return date.toLocaleString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      console.error('❌ Error formatting date:', dateInput, error);
      return 'Invalid Date';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'C': return 'bg-green-100 text-green-800 border-green-200';
      case 'M': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'X': return 'bg-red-100 text-red-800 border-red-200';
      case 'B': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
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

  // Create sanitized booking data (hide sensitive guest information)
  const sanitizedBooking = { ...booking };
  delete sanitizedBooking.guest_telephone;
  delete sanitizedBooking.guest_phone;
  delete sanitizedBooking.guest_email;
  delete sanitizedBooking.telephone;
  delete sanitizedBooking.phone;
  delete sanitizedBooking.email;

  // When rendering the pretty-printed JSON, filter the guest object to only include first_name and last_name.
  // Example: if booking.guest exists, replace it with { first_name, last_name } before JSON.stringify.
  const sanitizeGuestForJSON = (guest: any) => {
    if (!guest) return null;
    return {
      first_name: guest.first_name,
      last_name: guest.last_name
    };
  };

  // Before JSON.stringify, sanitize the booking object so that if booking.guest exists, it is replaced with only first_name and last_name.
  const getSanitizedBooking = (booking: BookingRecord | null) => {
    if (!booking) return null;
    const copy = { ...booking };
    if (copy.guest) {
      copy.guest = {
        first_name: copy.guest.first_name,
        last_name: copy.guest.last_name
      };
    }
    return copy;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-green-600 to-green-800 text-white p-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Booking Details</h2>
            <p className="text-green-100 text-sm">Booking ID: {booking._id}</p>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:text-green-200 transition-colors p-1 rounded-full hover:bg-green-700"
            aria-label="Close modal"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Booking Information */}
            <div className="space-y-6">
              {/* Basic Info */}
              <div className="bg-white border border-gray-200 rounded-lg p-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <Calendar className="h-5 w-5 text-green-600 mr-2" />
                  Booking Information
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Property ID:</span>
                    <span className="font-medium">{booking.property_id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Status:</span>
                    <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full border ${getStatusColor(booking.booking_status)}`}>
                      {getStatusText(booking.booking_status)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Channel:</span>
                    <span className={`font-medium ${getOTADisplay(booking.channel_id).isKnown ? 'text-gray-900' : 'text-gray-600'}`}>
                      {getOTADisplay(booking.channel_id).displayText} (ID: {booking.channel_id})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Currency:</span>
                    <span className="font-medium">{booking.curr}</span>
                  </div>
                  {booking.amount && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Amount:</span>
                      <span className="font-medium text-green-600">{booking.curr} {booking.amount}</span>
                    </div>
                  )}
                </div>
              </div>

                             {/* Guest Information */}
               <div className="bg-white border border-gray-200 rounded-lg p-4">
                 <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                   <User className="h-5 w-5 text-green-600 mr-2" />
                   Guest Information
                 </h3>
                 <div className="space-y-3">
                   {booking.guest?.first_name ? (
                     <div className="flex justify-between">
                       <span className="text-gray-600">First Name:</span>
                       <span className="font-medium">{booking.guest.first_name}</span>
                     </div>
                   ) : (
                     <div className="flex justify-between">
                       <span className="text-gray-600">First Name:</span>
                       <span className="text-gray-400">Not provided</span>
                     </div>
                   )}

                   {booking.guest?.last_name ? (
                     <div className="flex justify-between">
                       <span className="text-gray-600">Last Name:</span>
                       <span className="font-medium">{booking.guest.last_name}</span>
                     </div>
                   ) : (
                     <div className="flex justify-between">
                       <span className="text-gray-600">Last Name:</span>
                       <span className="text-gray-400">Not provided</span>
                     </div>
                   )}
                 </div>
               </div>
            </div>

            {/* Dates Information */}
            <div className="space-y-6">
              {/* Date Information */}
              <div className="bg-white border border-gray-200 rounded-lg p-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <Clock className="h-5 w-5 text-green-600 mr-2" />
                  Date Information
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Created:</span>
                    <span className="font-medium">{formatDateTime(booking.create_date)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Modified:</span>
                    <span className="font-medium">{formatDateTime(booking.modified_date)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Check-in:</span>
                    <span className="font-medium text-blue-600">{formatDate(booking.first_checkin_date)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Check-out:</span>
                    <span className="font-medium text-blue-600">{formatDate(booking.last_checkout_date)}</span>
                  </div>
                  {booking.nights && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Total Nights:</span>
                      <span className="font-medium">{booking.nights}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Room Information */}
              {booking.rooms && booking.rooms.length > 0 && (
                <div className="bg-white border border-gray-200 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <Bed className="h-5 w-5 text-green-600 mr-2" />
                    Room Information
                  </h3>
                  <div className="space-y-4">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Total Rooms:</span>
                      <span className="font-medium">{booking.rooms.length}</span>
                    </div>
                    {booking.rooms.map((room, index) => (
                      <div key={index} className="bg-gray-50 rounded-lg p-3">
                        <h4 className="font-medium text-gray-900 mb-2">Room {index + 1}</h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-600">Check-in:</span>
                            <span>{formatDate(room?.checkin_date)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Check-out:</span>
                            <span>{formatDate(room?.checkout_date)}</span>
                          </div>
                          {room?.dates && (
                            <div className="flex justify-between">
                              <span className="text-gray-600">Stay Dates:</span>
                              <span>{room.dates.length} nights</span>
                            </div>
                          )}
                          {room?.rate && (
                            <div className="flex justify-between">
                              <span className="text-gray-600">Rate:</span>
                              <span className="text-green-600 font-medium">{booking.curr} {room.rate}</span>
                            </div>
                          )}
                          {room?.room_type && (
                            <div className="flex justify-between">
                              <span className="text-gray-600">Room Type:</span>
                              <span>{room.room_type}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Additional Data Section */}
          {Object.keys(sanitizedBooking).length > 10 && (
            <div className="mt-6">
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Complete Booking Data</h3>
                <div className="bg-white rounded-lg p-4 overflow-x-auto">
                  <pre className="text-sm text-gray-800 whitespace-pre-wrap font-mono">
                    {JSON.stringify(getSanitizedBooking(booking), null, 2)}
                  </pre>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-gray-50 px-6 py-4 flex justify-end border-t border-gray-200">
          <button
            onClick={onClose}
            className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition-colors font-medium"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}; 