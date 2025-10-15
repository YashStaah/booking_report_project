import { 
  DashboardSummaryRequest, 
  DashboardSummaryResponse, 
  Last10BookingsRequest, 
  Last10BookingsResponse,
  BookingFilterRequest,
  BookingRecord,
  ChannelInsightRequest,
  Room,
  StayDate,
  GlobalEnvBooking100Request,
  GlobalEnvBooking100Response
} from '../types/api';

// Enhanced mock data that matches your real data structure
class EnhancedMockApiService {
  private channels = [
    'Booking.com', 'agodaycs', 'Traveloka.com', 'tiket.com', 'Expedia Affiliate Network',
    'ctrip.com', 'Kliknbook', 'Mobile', 'dotw.com', 'Mgholidays', 'simplebooking.com',
    'HotelBeds', 'Airbnb', 'Hotels.com', 'Priceline'
  ];
  
  private currencies = ['MYR', 'IDR', 'USD', 'EUR', 'SGD', 'AUD', 'GBP', 'JPY', 'CNY', 'THB'];
  
  private regions = ['MY', 'Malaysia', 'Indonesia', 'Singapore', 'Thailand', 'Australia', 'US', 'Europe'];

  // Generate realistic data based on your actual records
  private generatePropertyData(propertyId: string, date: string, type: 'cd' | 'sd') {
    // Special handling for property 26136 with exact data from your MongoDB record
    if (propertyId === '26136' && date === '2025-06-22') {
      return {
        "IDR": {
          "bkgs": 27,
          "n": 40,
          "amt": 22819897.3,
          "tax": 3318698,
          "b_bkgs": 1,
          "b_n": 2,
          "b_amt": 841026,
          "b_tax": 0
        }
      };
    }

    // Special handling for property 10127 with MYR currency (matching your example)
    if (propertyId === '10127') {
      return {
        "MYR": {
          "bkgs": 4,
          "n": 4,
          "amt": 948.5566666666667,
          "tax": 103.72999999999999,
          "b_bkgs": 0,
          "b_n": 0,
          "b_amt": 0,
          "b_tax": 0
        }
      };
    }

    // Special handling for property 3260 with IDR currency
    if (propertyId === '3260') {
      return {
        "IDR": {
          "bkgs": 44,
          "n": 82,
          "amt": 77355658.78,
          "tax": 4267821,
          "b_bkgs": 1,
          "b_n": 3,
          "b_amt": 2921251.77,
          "b_tax": 430944
        }
      };
    }

    // Generate realistic data for other properties
    const hash = this.hashCode(propertyId + date);
    const baseMultiplier = (hash % 100) / 100;
    
    const result: any = {};
    
    // Determine primary currency based on property ID
    let primaryCurrency = 'USD';
    if (propertyId.substring(0, 2) === '25' || propertyId.substring(0, 2) === '26') {
      primaryCurrency = 'IDR';
    } else if (propertyId.substring(0, 2) === '55') {
      primaryCurrency = 'MYR';
    }

    const bookings = Math.floor((5 + baseMultiplier * 20));
    const nights = Math.floor(bookings * (1.5 + Math.random()));
    const baseAmount = primaryCurrency === 'IDR' ? 1000000 : primaryCurrency === 'MYR' ? 200 : 100;
    const amount = Math.floor(nights * baseAmount * (0.8 + baseMultiplier * 0.4));

    result[primaryCurrency] = {
      bkgs: bookings,
      n: nights,
      amt: amount,
      tax: Math.floor(amount * 0.1),
      b_bkgs: Math.floor(bookings * 0.1),
      b_n: Math.floor(nights * 0.1),
      b_amt: Math.floor(amount * 0.15),
      b_tax: Math.floor(amount * 0.02)
    };

    return result;
  }

  private hashCode(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash);
  }

  private async simulateNetworkDelay(): Promise<void> {
    const delay = Math.random() * 500 + 200; // 200-700ms
    return new Promise(resolve => setTimeout(resolve, delay));
  }

  async getDashboardSummary(request: DashboardSummaryRequest): Promise<DashboardSummaryResponse> {
    await this.simulateNetworkDelay();
    
    console.log('🎯 Mock API generating dashboard data for:', request);
    
    // Handle different request formats
    let fromDate: Date;
    let toDate: Date;
    let dateRange: string;

    if (request.date) {
      // Single date format (for CD type)
      fromDate = new Date(request.date);
      toDate = new Date(request.date);
      dateRange = request.date;
    } else if (request.from_date && request.to_date) {
      // Date range format
      fromDate = new Date(request.from_date);
      toDate = new Date(request.to_date);
      dateRange = fromDate.toISOString().split('T')[0] === toDate.toISOString().split('T')[0] 
        ? fromDate.toISOString().split('T')[0]
        : `${fromDate.toISOString().split('T')[0]} to ${toDate.toISOString().split('T')[0]}`;
    } else {
      // Fallback to current date
      fromDate = new Date();
      toDate = new Date();
      dateRange = fromDate.toISOString().split('T')[0];
    }

    // Generate data for the specific date range
    let curr: any = {};
    
    // If it's a date range, aggregate data
    if (fromDate.getTime() !== toDate.getTime()) {
      const currentDate = new Date(fromDate.toString());
      while (currentDate <= toDate) {
        const dayData = this.generatePropertyData(request.property_id, currentDate.toISOString().split('T')[0], request.type);
        
        // Aggregate the data
        Object.keys(dayData).forEach((currency: string) => {
          const data = dayData[currency];
          if (!curr[currency]) {
            curr[currency] = {
              bkgs: 0, n: 0, amt: 0, tax: 0,
              b_bkgs: 0, b_n: 0, b_amt: 0, b_tax: 0
            };
          }
          
          curr[currency].bkgs += data.bkgs || 0;
          curr[currency].n += data.n || 0;
          curr[currency].amt += data.amt || 0;
          curr[currency].tax += data.tax || 0;
          curr[currency].b_bkgs += data.b_bkgs || 0;
          curr[currency].b_n += data.b_n || 0;
          curr[currency].b_amt += data.b_amt || 0;
          curr[currency].b_tax += data.b_tax || 0;
        });
        
        currentDate.setDate(currentDate.getDate() + 1);
      }
    } else {
      // Single date
      curr = this.generatePropertyData(request.property_id, fromDate.toISOString().split('T')[0], request.type);
    }

    const response: DashboardSummaryResponse = {
      property_id: request.property_id,
      type: request.type,
      date_range: dateRange,
      curr
    };

    console.log('✅ Mock API response:', response);
    return response;
  }

  async getLast10Bookings(request: Last10BookingsRequest): Promise<Last10BookingsResponse> {
    await this.simulateNetworkDelay();
    
    console.log('🎯 Mock API generating bookings for:', request);
    
    const mockBookings: BookingRecord[] = [];
    
    for (let i = 0; i < 10; i++) {
      const daysAgo = Math.floor(Math.random() * 30);
      const createDate = new Date();
      createDate.setDate(createDate.getDate() - daysAgo);
      
      const checkinDate = new Date(createDate);
      checkinDate.setDate(checkinDate.getDate() + Math.floor(Math.random() * 60));
      
      const nights = Math.floor(Math.random() * 7) + 1;
      const checkoutDate = new Date(checkinDate);
      checkoutDate.setDate(checkoutDate.getDate() + nights);
      
      const channel = this.channels[Math.floor(Math.random() * this.channels.length)];
      const currency = request.property_id === '10127' ? 'MYR' : 
                      request.property_id === '3260' ? 'IDR' : 
                      request.property_id === '26136' ? 'IDR' :
                      this.currencies[Math.floor(Math.random() * this.currencies.length)];
      
      const bookingId = `${request.property_id}_${channel.substring(0,3).toUpperCase()}_${Date.now() + i}`;
      
      mockBookings.push({
        _id: bookingId,
        property_id: request.property_id,
        booking_status: ['C', 'M', 'X'][Math.floor(Math.random() * 3)],
        channel_id: channel,
        curr: currency,
        create_date: createDate.toISOString(),
        modified_date: new Date(createDate.getTime() + Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
        first_checkin_date: checkinDate.toISOString().split('T')[0],
        last_checkout_date: checkoutDate.toISOString().split('T')[0],
        rooms: this.generateRooms(checkinDate, checkoutDate),
        guest_name: `Guest ${i + 1}`,
        amount: Math.floor(Math.random() * 2000) + 200,
        nights: nights
      });
    }

    mockBookings.sort((a, b) => new Date(b.create_date).getTime() - new Date(a.create_date).getTime());

    const response = { 
      property_id: request.property_id,
      type: request.type,
      last_10_bookings: mockBookings 
    };

    console.log('✅ Mock API bookings response:', response);
    return response;
  }

  async getBookingFilter(request: BookingFilterRequest): Promise<BookingRecord[]> {
    await this.simulateNetworkDelay();
    
    const mockBookings: BookingRecord[] = [];
    const propertyIds = Array.isArray(request.property_id) ? request.property_id : [request.property_id];
    
    const count = Math.floor(Math.random() * 45) + 5;
    
    for (let i = 0; i < count; i++) {
      const propertyId = propertyIds[Math.floor(Math.random() * propertyIds.length)];
      
      let createDate: Date;
      let checkinDate: Date;
      let checkoutDate: Date | undefined;
      
      if (request.create_date) {
        createDate = new Date(request.create_date);
        checkinDate = new Date(createDate);
        checkinDate.setDate(checkinDate.getDate() + Math.floor(Math.random() * 30));
      } else if (request.first_checkin_date && request.last_checkout_date) {
        checkinDate = new Date(request.first_checkin_date);
        checkoutDate = new Date(request.last_checkout_date);
        createDate = new Date(checkinDate);
        createDate.setDate(createDate.getDate() - Math.floor(Math.random() * 30));
      } else {
        createDate = new Date();
        createDate.setDate(createDate.getDate() - Math.floor(Math.random() * 90));
        checkinDate = new Date(createDate);
        checkinDate.setDate(checkinDate.getDate() + Math.floor(Math.random() * 60));
      }
      
      if (!checkoutDate) {
        const nights = Math.floor(Math.random() * 7) + 1;
        checkoutDate = new Date(checkinDate);
        checkoutDate.setDate(checkoutDate.getDate() + nights);
      }
      
      const channel = this.channels[Math.floor(Math.random() * this.channels.length)];
      const currency = this.currencies[Math.floor(Math.random() * this.currencies.length)];
      
      mockBookings.push({
        _id: `${propertyId}_FILT_${Date.now() + i}`,
        property_id: propertyId,
        booking_status: request.booking_status || ['C', 'M', 'X'][Math.floor(Math.random() * 3)],
        channel_id: channel,
        curr: currency,
        create_date: createDate.toISOString(),
        modified_date: new Date(createDate.getTime() + Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
        first_checkin_date: checkinDate.toISOString().split('T')[0],
        last_checkout_date: checkoutDate.toISOString().split('T')[0],
        rooms: this.generateRooms(checkinDate, checkoutDate),
        guest_name: `Filtered Guest ${i + 1}`,
        amount: Math.floor(Math.random() * 1500) + 150,
        nights: Math.floor((checkoutDate.getTime() - checkinDate.getTime()) / (1000 * 60 * 60 * 24))
      });
    }

    return mockBookings;
  }

  async getChannelInsight(request: ChannelInsightRequest): Promise<any> {
    await this.simulateNetworkDelay();
    
    // Mock response matching the new API structure
    const mockData = [];
    
    // Generate mock data based on request type
    const currencies = ['USD', 'GBP'];
    const count = Math.floor(Math.random() * 20) + 5;
    
    for (let i = 0; i < count; i++) {
      const currency = currencies[Math.floor(Math.random() * currencies.length)];
      const bookings = Math.floor(Math.random() * 100) + 10;
      const nights = Math.floor(bookings * (1.5 + Math.random()));
      const amount = Math.floor(nights * 1000 * (0.8 + Math.random() * 0.4));
      
      mockData.push({
        curr: currency,
        type: request.type || 'ota',
        bkgs: bookings,
        n: nights,
        amt: amount,
        tax: Math.floor(amount * 0.1),
        b_bkgs: Math.floor(bookings * 0.1),
        b_n: Math.floor(nights * 0.1),
        b_amt: Math.floor(amount * 0.15),
        b_tax: Math.floor(amount * 0.02),
        record_count: Math.floor(Math.random() * 5) + 1,
        ...(request.group_by_channel_id && { channel_id: Math.floor(Math.random() * 300) + 1 }),
        ...(request.group_by_property_key && { property_key: `prop_${Math.floor(Math.random() * 1000)}` }),
        ...(request.group_by_date && { date: new Date().toISOString() }),
        ...(request.group_by_date_type && { date_type: Math.random() > 0.5 ? 'sd' : 'cd' })
      });
    }
    
    const totalBookings = mockData.reduce((sum, item) => sum + item.bkgs, 0);
    const totalAmount = mockData.reduce((sum, item) => sum + item.amt, 0);
    const totalNights = mockData.reduce((sum, item) => sum + (item.n || 0), 0);
    
    return {
      data: mockData,
      summary: {
        total_records: mockData.length,
        total_bookings: totalBookings,
        total_nights: totalNights,
        total_amount: totalAmount,
        total_tax: mockData.reduce((sum, item) => sum + item.tax, 0),
        average_booking_value: totalBookings > 0 ? Math.round(totalAmount / totalBookings) : 0
      },
      query_info: {
        type: request.type,
        date_type: request.date_type || 'all',
        date_range: {
          from: request.from_date,
          to: request.to_date
        }
      }
    };
  }

  async getChannelInsightSummary(request: any): Promise<any> {
    await this.simulateNetworkDelay();
    
    // Mock summary data for all booking types
    const summary: any = {};
    const types = ['ota', 'property', 'pos'];
    const dateTypes = request.date_types || ['sd', 'cd'];
    
    types.forEach(type => {
      summary[type] = {};
      dateTypes.forEach((dateType: string) => {
        summary[type][dateType] = {
          total_bkgs: Math.floor(Math.random() * 500) + 100,
          total_n: Math.floor(Math.random() * 1000) + 200,
          total_amt: Math.floor(Math.random() * 1000000) + 100000,
          total_tax: Math.floor(Math.random() * 100000) + 10000,
          total_b_bkgs: Math.floor(Math.random() * 50) + 10,
          total_b_n: Math.floor(Math.random() * 100) + 20,
          total_b_amt: Math.floor(Math.random() * 100000) + 10000,
          total_b_tax: Math.floor(Math.random() * 10000) + 1000
        };
      });
    });
    
    return summary;
  }

  async getChannelInsightRecords(recordId: string): Promise<any[]> {
    await this.simulateNetworkDelay();
    
    // Extract information from record ID (e.g., "ota_9_cd_20250716_GBP")
    const parts = recordId.split('_');
    const recordType = parts[0] || 'ota';
    const channelId = parts[1] || '1';
    const dateType = parts[2] || 'cd';
    const currency = parts[4] || 'USD';
    
    // Generate individual booking records
    const recordCount = Math.floor(Math.random() * 50) + 10; // 10-60 records for demo
    const records = [];
    
    for (let i = 0; i < recordCount; i++) {
      const baseAmount = currency === 'USD' ? 150 : currency === 'GBP' ? 120 : 100;
      const amount = Math.floor(baseAmount * (0.8 + Math.random() * 0.4));
      const bookings = Math.floor(Math.random() * 3) + 1;
      const nights = Math.floor(bookings * (1 + Math.random()));
      
      records.push({
        _id: `${recordId}_detail_${i}`,
        booking_id: `BK${currency}${recordType.toUpperCase()}${String(i + 1).padStart(4, '0')}`,
        type: recordType,
        currency: currency,
        channel_id: recordType === 'ota' ? `Channel ${channelId}` : null,
        property_key: `prop_${Math.floor(Math.random() * 1000)}`,
        bookings: bookings,
        nights: nights,
        amount: amount * bookings,
        tax: Math.floor(amount * bookings * 0.1),
        date_type: dateType,
        created_at: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
        stay_date: new Date(Date.now() + Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        guest_name: `Guest ${i + 1}`,
        room_type: ['Standard', 'Deluxe', 'Suite', 'Premium'][Math.floor(Math.random() * 4)],
        status: ['Confirmed', 'Pending', 'Checked-in', 'Checked-out'][Math.floor(Math.random() * 4)]
      });
    }
    
    return records;
  }

  async getGlobalEnvBooking100(request: GlobalEnvBooking100Request): Promise<GlobalEnvBooking100Response> {
    await this.simulateNetworkDelay();
    // Return a mock response
    return {
      success: true,
      filter_type: request.filter_type,
      filter_description: request.filter_type === 'cd' ? 'create date' : 'stay/checkin date',
      date_requested: request.date,
      date_parsed: '2025-07-24',
      date_range: {
        start: '2025-07-24T00:00:00.000Z',
        end: '2025-07-24T23:59:59.999Z',
      },
      total_bookings_found: 2,
      bookings: [
        {
          _id: 'mock1',
          property_id: '10127',
          booking_status: 'C',
          channel_id: 'Booking.com',
          curr: 'USD',
          create_date: '2025-07-24T10:00:00.000Z',
          modified_date: '2025-07-24T12:00:00.000Z',
          first_checkin_date: '2025-07-24',
          last_checkout_date: '2025-07-25',
          rooms: [],
        },
        {
          _id: 'mock2',
          property_id: '10127',
          booking_status: 'M',
          channel_id: 'Expedia',
          curr: 'USD',
          create_date: '2025-07-24T11:00:00.000Z',
          modified_date: '2025-07-24T13:00:00.000Z',
          first_checkin_date: '2025-07-24',
          last_checkout_date: '2025-07-26',
          rooms: [],
        }
      ]
    };
  }

  private generateRooms(checkinDate: Date, checkoutDate: Date): Room[] {
    const roomCount = Math.floor(Math.random() * 3) + 1;
    const rooms: Room[] = [];
    
    for (let i = 0; i < roomCount; i++) {
      const dates: StayDate[] = [];
      const currentDate = new Date(checkinDate);
      
      while (currentDate < checkoutDate) {
        dates.push({
          stay_date: currentDate.toISOString().split('T')[0]
        });
        currentDate.setDate(currentDate.getDate() + 1);
      }
      
      rooms.push({
        checkin_date: checkinDate.toISOString().split('T')[0],
        checkout_date: checkoutDate.toISOString().split('T')[0],
        dates
      });
    }
    
    return rooms;
  }

  async getBookingReport(request: any): Promise<any> {
    await this.simulateNetworkDelay();
    return {
      success: true,
      totalBookings: 150,
      confirmedBookings: 120,
      cancelledBookings: 20,
      pendingBookings: 10,
      bookings: []
    };
  }

  async getAnalyticsData(request: any): Promise<any> {
    await this.simulateNetworkDelay();
    return {
      success: true,
      averageBookingWindow: 7.5,
      totalBookings: 150,
      advanceBookings: 100,
      lastMinuteBookings: 50
    };
  }

  async getAverageBookingWindow(request: any): Promise<any> {
    await this.simulateNetworkDelay();
    return {
      success: true,
      from_date: request.from_date,
      to_date: request.to_date,
      channel_id: request.channel_id,
      total_bookings: 150,
      total_booking_window: 1125,
      avg_booking_window: 7.5,
      min_booking_window: 1,
      max_booking_window: 30,
      calculation: "1125 / 150 = 7.5"
    };
  }

  async getAverageBookingWindowByProperty(request: any): Promise<any> {
    await this.simulateNetworkDelay();
    return {
      success: true,
      from_date: request.from_date,
      to_date: request.to_date,
      channel_id: request.channel_id,
      properties: [
        {
          property_id: "10127",
          total_bookings: 50,
          total_booking_window: 375,
          avg_booking_window: 7.5,
          min_booking_window: 1,
          max_booking_window: 25,
          calculation: "375 / 50 = 7.5"
        },
        {
          property_id: "26136",
          total_bookings: 100,
          total_booking_window: 750,
          avg_booking_window: 7.5,
          min_booking_window: 2,
          max_booking_window: 30,
          calculation: "750 / 100 = 7.5"
        }
      ]
    };
  }

  async getAverageBookingWindowByCountry(request: any): Promise<any> {
    await this.simulateNetworkDelay();
    return {
      success: true,
      from_date: request.from_date,
      to_date: request.to_date,
      channel_id: request.channel_id,
      countries: [
        {
          country: "Malaysia",
          total_bookings: 75,
          total_booking_window: 562.5,
          avg_booking_window: 7.5,
          min_booking_window: 1,
          max_booking_window: 25,
          calculation: "562.5 / 75 = 7.5"
        },
        {
          country: "Indonesia",
          total_bookings: 75,
          total_booking_window: 562.5,
          avg_booking_window: 7.5,
          min_booking_window: 2,
          max_booking_window: 30,
          calculation: "562.5 / 75 = 7.5"
        }
      ]
    };
  }

  async getAverageBookingWindowByRegion(request: any): Promise<any> {
    await this.simulateNetworkDelay();
    return {
      success: true,
      from_date: request.from_date,
      to_date: request.to_date,
      channel_id: request.channel_id,
      regions: [
        {
          region: "Southeast Asia",
          total_bookings: 150,
          total_booking_window: 1125,
          avg_booking_window: 7.5,
          min_booking_window: 1,
          max_booking_window: 30,
          calculation: "1125 / 150 = 7.5"
        }
      ]
    };
  }

  async getAverageBookingWindowDaily(request: any): Promise<any> {
    await this.simulateNetworkDelay();
    
    // Generate daily data for the selected month
    const dailyData = [];
    const daysInMonth = new Date(parseInt(request.year), parseInt(request.month), 0).getDate();
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 
                       'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    // Simulate some days with data and some without
    for (let day = 1; day <= daysInMonth; day++) {
      // Only show data for some days (like Aug-01, Aug-04, Aug-15, etc.)
      const hasData = [1, 4, 15, 20, 25].includes(day);
      
      dailyData.push({
        date: `${monthNames[parseInt(request.month) - 1]}-${day.toString().padStart(2, '0')}`,
        avgBookingWindow: hasData ? Math.floor(Math.random() * 20) + 5 : 0, // 5-25 days or 0
        totalBookings: hasData ? Math.floor(Math.random() * 50) + 10 : 0, // 10-60 bookings or 0
        channelId: request.channel_id
      });
    }
    
    return {
      success: true,
      from_date: request.from_date,
      to_date: request.to_date,
      channel_id: request.channel_id,
      daily_data: dailyData
    };
  }

  async getAverageBookingWindowMonthly(request: any): Promise<any> {
    await this.simulateNetworkDelay();
    
    const fromDate = request.from_date || '2025-08-01';
    const toDate = request.to_date || '2025-08-31';
    const channelId = request.channel_id || '275';
    
    // Generate mock monthly data based on date range
    const startDate = new Date(fromDate);
    const endDate = new Date(toDate);
    const monthlyData = [];
    
    const currentDate = new Date(startDate.getFullYear(), startDate.getMonth(), 1);
    while (currentDate <= endDate) {
      const monthNum = String(currentDate.getMonth() + 1).padStart(2, '0');
      const monthName = currentDate.toLocaleString('default', { month: 'short' });
      monthlyData.push({
        month: monthNum,
        monthName: monthName,
        totalBookings: Math.floor(Math.random() * 100) + 10,
        avgBookingWindow: Math.floor(Math.random() * 30) + 5
    });
      
      currentDate.setMonth(currentDate.getMonth() + 1);
    }
    
    return {
      success: true,
      from_date: fromDate,
      to_date: toDate,
      channel_id: channelId,
      monthly_data: monthlyData
    };
  }

  async getPropertyInfo(): Promise<any> {
    await this.simulateNetworkDelay();
    
    // Mock property info data based on the structure you provided
    const mockPropertyInfo = [
      {
        "_id": "5669",
        "affiliate_id": 0,
        "deleted_at": null,
        "extra": "1",
        "group_id": "100",
        "is_test": "n",
        "product": {
          "product_id": 787,
          "product_name": "max",
          "product_type": "M"
        },
        "property_city": "Auckland",
        "property_country": "NZL",
        "property_name": "Quantum Hotel NZ",
        "property_options": [
          {
            "option_id": 107,
            "option_name": "Metachannel",
            "option_type": "channel",
            "priority": 1,
            "table_code": 275
          }
        ],
        "property_state": "Auckland",
        "region": "Oceania",
        "status": "Live"
      },
      {
        "_id": "500001",
        "affiliate_id": 0,
        "deleted_at": null,
        "extra": "1",
        "group_id": "200",
        "is_test": "n",
        "product": {
          "product_id": 788,
          "product_name": "su",
          "product_type": "S"
        },
        "property_city": "Sydney",
        "property_country": "AUS",
        "property_name": "SU Hotel Sydney",
        "property_options": [
          {
            "option_id": 107,
            "option_name": "Metachannel",
            "option_type": "channel",
            "priority": 1,
            "table_code": 275
          }
        ],
        "property_state": "NSW",
        "region": "Oceania",
        "status": "Live"
      }
    ];
    
    return {
      success: true,
      properties: mockPropertyInfo
    };
  }

  async getPropertiesByProduct(product: string): Promise<any> {
    await this.simulateNetworkDelay();
    
    // Mock properties based on product type
    let mockProperties = [];
    
    if (product === 'max') {
      // Generate ~7217 MAX properties (showing sample of 20 for demo)
      mockProperties = Array.from({ length: 20 }, (_, i) => ({
        "_id": String(1000 + i),
        "property_name": `MAX Hotel ${1000 + i} - ${['Auckland', 'Sydney', 'Melbourne', 'Brisbane', 'Perth'][i % 5]}`,
        "product": {
          "product_name": "max"
        }
      }));
    } else if (product === 'su') {
      // Generate SU properties with IDs between 500000-600000 (showing sample of 20 for demo)
      mockProperties = Array.from({ length: 20 }, (_, i) => ({
        "_id": String(500000 + i),
        "property_name": `SU Hotel ${500000 + i} - ${['Singapore', 'Kuala Lumpur', 'Bangkok', 'Jakarta', 'Manila'][i % 5]}`,
        "product": {
          "product_name": "su"
        }
      }));
    } else {
      // All products - combine both (showing sample for demo)
      mockProperties = [
        ...Array.from({ length: 10 }, (_, i) => ({
          "_id": String(1000 + i),
          "property_name": `MAX Hotel ${1000 + i} - ${['Auckland', 'Sydney', 'Melbourne', 'Brisbane', 'Perth'][i % 5]}`,
          "product": {
            "product_name": "max"
          }
        })),
        ...Array.from({ length: 10 }, (_, i) => ({
          "_id": String(500000 + i),
          "property_name": `SU Hotel ${500000 + i} - ${['Singapore', 'Kuala Lumpur', 'Bangkok', 'Jakarta', 'Manila'][i % 5]}`,
          "product": {
            "product_name": "su"
          }
        }))
      ];
    }
    
    return {
      success: true,
      product: product,
      properties: mockProperties,
      count: mockProperties.length
    };
  }

  // New comparison methods for channel 275 vs other channels
  async getAverageBookingWindowCompareChannels(request: any): Promise<any> {
    await this.simulateNetworkDelay();
    
    return {
      success: true,
      from_date: request.from_date,
      to_date: request.to_date,
      comparison_data: [
        {
          category: "Channel 275",
          total_bookings: 150,
          total_booking_window: 2250,
          avg_booking_window: 15.0,
          min_booking_window: 1,
          max_booking_window: 30,
          unique_channels: ["275"],
          channel_count: 1,
          calculation: "2250 / 150 = 15.0"
        },
        {
          category: "Other Channels",
          total_bookings: 300,
          total_booking_window: 3600,
          avg_booking_window: 12.0,
          min_booking_window: 1,
          max_booking_window: 25,
          unique_channels: ["100", "200", "300", "400"],
          channel_count: 4,
          calculation: "3600 / 300 = 12.0"
        }
      ]
    };
  }

  async getAverageBookingWindowCompareChannelsByProperty(request: any): Promise<any> {
    await this.simulateNetworkDelay();
    
    return {
      success: true,
      from_date: request.from_date,
      to_date: request.to_date,
      properties: [
        {
          property_id: "10127",
          property_name: "MAX Hotel Auckland",
          channel_275: {
            total_bookings: 25,
            total_booking_window: 375,
            avg_booking_window: 15.0,
            min_booking_window: 5,
            max_booking_window: 25
          },
          other_channels: {
            total_bookings: 50,
            total_booking_window: 600,
            avg_booking_window: 12.0,
            min_booking_window: 3,
            max_booking_window: 20
          }
        },
        {
          property_id: "26136",
          property_name: "SU Hotel Singapore",
          channel_275: {
            total_bookings: 30,
            total_booking_window: 450,
            avg_booking_window: 15.0,
            min_booking_window: 7,
            max_booking_window: 28
          },
          other_channels: {
            total_bookings: 60,
            total_booking_window: 720,
            avg_booking_window: 12.0,
            min_booking_window: 4,
            max_booking_window: 22
          }
        }
      ]
    };
  }

  async getAverageBookingWindowCompareChannelsDaily(request: any): Promise<any> {
    await this.simulateNetworkDelay();
    
    // Generate daily data based on date range
    const fromDate = new Date(request.from_date);
    const toDate = new Date(request.to_date);
    const daily_data = [];
    
    const currentDate = new Date(fromDate);
    while (currentDate <= toDate) {
      const monthName = currentDate.toLocaleDateString('en-US', { month: 'short' });
      const day = currentDate.getDate();
      
      daily_data.push({
        date: `${monthName}-${day.toString().padStart(2, '0')}`,
        channel_275: {
          avgBookingWindow: Math.floor(Math.random() * 10) + 10,
          totalBookings: Math.floor(Math.random() * 20) + 5
        },
        other_channels: {
          avgBookingWindow: Math.floor(Math.random() * 8) + 8,
          totalBookings: Math.floor(Math.random() * 30) + 10
        }
      });
      
      currentDate.setDate(currentDate.getDate() + 1);
    }
    
    return {
      success: true,
      from_date: request.from_date,
      to_date: request.to_date,
      daily_data: daily_data
    };
  }

  async getAverageBookingWindowCompareChannelsSummary(request: any): Promise<any> {
    console.log('📊 Mock: Average Booking Window Compare Channels Summary API call:', request);
    
    // Mock data for comparison summary
    return {
      success: true,
      summary: {
        channel_275: {
          total_bookings: 1250,
          avg_booking_window: 3.2,
          growth_percent: 15.5
        },
        other_channels: {
          total_bookings: 890,
          avg_booking_window: 2.8,
          growth_percent: 8.2
        }
      },
      comparison: {
        total_growth: 12.3,
        be_vs_other_growth: 7.3,
        market_share_difference: 8.5
      }
    };
  }

  // Growth Direct Booking vs CRS API methods
  async getGrowthOverview(request: any): Promise<any> {
    console.log('📈 Mock: Growth Overview API call:', request);
    
    return {
      success: true,
      from_date: request.from_date,
      to_date: request.to_date,
      previous_period: {
        from_date: "2025-07-01",
        to_date: "2025-07-31"
      },
      booking_engine: {
        channel_id: "275",
        channel_name: "Direct Booking Engine",
        growth_metrics: {
          current_period: { total_bookings: 1250 },
          previous_period: { total_bookings: 1080 },
          growth_metrics: { booking_growth_percent: 15.7 }
        }
      },
      crs: {
        channel_id: "134",
        channel_name: "CRS (Central Reservation System)",
        growth_metrics: {
          current_period: { total_bookings: 890 },
          previous_period: { total_bookings: 820 },
          growth_metrics: { booking_growth_percent: 8.5 }
        }
      },
      daily_comparison: [
        { date: "2025-08-01", booking_engine: { bookings: 45 }, crs: { bookings: 32 } },
        { date: "2025-08-02", booking_engine: { bookings: 52 }, crs: { bookings: 38 } },
        { date: "2025-08-03", booking_engine: { bookings: 48 }, crs: { bookings: 35 } }
      ],
      summary: {
        total_be_bookings: 1250,
        total_crs_bookings: 890,
        be_vs_crs_growth: 7.2
      }
    };
  }

  async getGrowthByProperty(request: any): Promise<any> {
    console.log('📈 Mock: Growth By Property API call:', request);
    
    return {
      success: true,
      from_date: request.from_date,
      to_date: request.to_date,
      properties: [
        {
          property_id: "PROP001",
          property_name: "Luxury Resort & Spa",
          booking_engine: { total_bookings: 156 },
          crs: { total_bookings: 89 },
          total_bookings: 245,
          booking_difference: 67,
          booking_percentage: 63.7
        },
        {
          property_id: "PROP002",
          property_name: "City Center Hotel",
          booking_engine: { total_bookings: 134 },
          crs: { total_bookings: 112 },
          total_bookings: 246,
          booking_difference: 22,
          booking_percentage: 54.5
        }
      ],
      summary: {
        total_properties: 2,
        total_be_bookings: 290,
        total_crs_bookings: 201
      }
    };
  }

  async getGrowthByCountry(request: any): Promise<any> {
    console.log('📈 Mock: Growth By Country API call:', request);
    
    return {
      success: true,
      from_date: request.from_date,
      to_date: request.to_date,
      countries: [
        {
          country: "US",
          country_name: "United States",
          booking_engine: { total_bookings: 456, unique_properties: 12 },
          crs: { total_bookings: 234, unique_properties: 8 },
          total_bookings: 690,
          booking_difference: 222,
          booking_percentage: 66.1
        },
        {
          country: "UK",
          country_name: "United Kingdom",
          booking_engine: { total_bookings: 234, unique_properties: 8 },
          crs: { total_bookings: 156, unique_properties: 6 },
          total_bookings: 390,
          booking_difference: 78,
          booking_percentage: 60.0
        }
      ],
      summary: {
        total_countries: 2,
        total_be_bookings: 690,
        total_crs_bookings: 390
      }
    };
  }

  async getGrowthByRegion(request: any): Promise<any> {
    console.log('📈 Mock: Growth By Region API call:', request);
    
    return {
      success: true,
      from_date: request.from_date,
      to_date: request.to_date,
      regions: [
        {
          region: "North America",
          booking_engine: { total_bookings: 567, unique_properties: 15, unique_countries: 3 },
          crs: { total_bookings: 289, unique_properties: 10, unique_countries: 2 },
          total_bookings: 856,
          booking_difference: 278,
          booking_percentage: 66.2
        },
        {
          region: "Europe",
          booking_engine: { total_bookings: 345, unique_properties: 12, unique_countries: 5 },
          crs: { total_bookings: 234, unique_properties: 8, unique_countries: 4 },
          total_bookings: 579,
          booking_difference: 111,
          booking_percentage: 59.6
        }
      ],
      summary: {
        total_regions: 2,
        total_be_bookings: 912,
        total_crs_bookings: 523
      }
    };
  }

  async getGrowthSummary(request: any): Promise<any> {
    console.log('📈 Mock: Growth Summary API call:', request);
    
    return {
      success: true,
      from_date: request.from_date,
      to_date: request.to_date,
      previous_period: {
        from_date: "2025-07-01",
        to_date: "2025-07-31"
      },
      current_period: {
        total_bookings: 2140,
        booking_engine: {
          channel_id: "275",
          channel_name: "Direct Booking Engine",
          bookings: 1250,
          market_share: 58.4,
          growth_percent: 15.7
        },
        crs: {
          channel_id: "134",
          channel_name: "CRS (Central Reservation System)",
          bookings: 890,
          market_share: 41.6,
          growth_percent: 8.5
        }
      },
      comparison: {
        be_vs_crs_growth: 7.2,
        be_vs_crs_market_share: 16.8,
        total_growth: 12.6
      }
    };
  }
}

export const mockApiService = new EnhancedMockApiService();