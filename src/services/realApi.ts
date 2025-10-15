import { 
  DashboardSummaryRequest, 
  DashboardSummaryResponse, 
  Last10BookingsRequest, 
  Last10BookingsResponse,
  BookingFilterRequest,
  BookingRecord,
  ChannelInsightRequest,
  GlobalEnvBooking100Request,
  GlobalEnvBooking100Response
} from '../types/api';

// Real API service that connects to your Flask backend
class RealApiService {
  // Use environment-based API base URL (same as main api.ts)
  private getApiBaseUrl() {
    // Method 1: Direct import.meta.env access
    if (import.meta.env?.VITE_API_BASE_URL) {
      return String(import.meta.env.VITE_API_BASE_URL).replace(/\/+$/, '');
    }
    
    // Method 2: Check if we're in development mode and use localhost
    if (import.meta.env?.DEV) {
      return 'http://127.0.0.1:5000';
    }
    
    // Method 3: Check if we're in production mode
    if (import.meta.env?.PROD) {
      return 'https://staahbookingreport.staah.net';
    }
    
    // Fallback: empty string for relative URLs
    return '';
  }

  private baseUrl = this.getApiBaseUrl();

  constructor() {
    // Debug logging
    console.log('🔧 RealApiService Environment Debug:', {
      importMetaEnv: import.meta.env,
      VITE_API_BASE_URL: import.meta.env?.VITE_API_BASE_URL,
      DEV: import.meta.env?.DEV,
      PROD: import.meta.env?.PROD,
      baseUrl: this.baseUrl
    });
  }

  private async makeRequest<T>(endpoint: string, data: any): Promise<T> {
    const path = `/${endpoint.replace(/^\/+/, '')}`;
    const url = this.baseUrl ? `${this.baseUrl}${path}` : path;
    
    try {
      console.log(`🚀 Making API request to ${url}`);
      console.log('📤 Request payload:', JSON.stringify(data, null, 2));
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(data)
      });

      console.log(`📡 Response status: ${response.status} ${response.statusText}`);

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`❌ API Error Response:`, errorText);
        throw new Error(`API Error: ${response.status} - ${response.statusText}`);
      }

      const result = await response.json();
      console.log(`✅ API Success Response:`, result);
      return result;
    } catch (error) {
      console.error(`❌ API Request failed for ${endpoint}:`, error);
      
      if (error instanceof TypeError && error.message.includes('fetch')) {
        throw new Error(`❌ Cannot connect to API server at ${url}. Please check your connection.`);
      }
      
      throw new Error(`Failed to fetch data from ${endpoint}. ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private async makeGetRequest<T>(endpoint: string): Promise<T> {
    const path = `/${endpoint.replace(/^\/+/, '')}`;
    const url = this.baseUrl ? `${this.baseUrl}${path}` : path;
    
    try {
      console.log(`🚀 Making GET request to ${url}`);
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        }
      });

      console.log(`📡 Response status: ${response.status} ${response.statusText}`);

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`❌ API Error Response:`, errorText);
        throw new Error(`API Error: ${response.status} - ${response.statusText}`);
      }

      const result = await response.json();
      console.log(`✅ API Success Response:`, result);
      return result;
    } catch (error) {
      console.error(`❌ API Request failed for ${endpoint}:`, error);
      
      if (error instanceof TypeError && error.message.includes('fetch')) {
        throw new Error(`❌ Cannot connect to API server at ${url}. Please check your connection.`);
      }
      
      throw new Error(`Failed to fetch data from ${endpoint}. ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async getDashboardSummary(request: DashboardSummaryRequest): Promise<DashboardSummaryResponse> {
    console.log('🎯 Dashboard Summary API call:', request);
    return this.makeRequest<DashboardSummaryResponse>('/dashboard-summary', request);
  }

  async getLast10Bookings(request: Last10BookingsRequest): Promise<Last10BookingsResponse> {
    console.log('🎯 Last 10 Bookings API call:', request);
    return this.makeRequest<Last10BookingsResponse>('/last-10-bookings', request);
  }

  async getBookingFilter(request: BookingFilterRequest): Promise<BookingRecord[]> {
    console.log('🎯 Booking Filter API call:', request);
    return this.makeRequest<BookingRecord[]>('/booking-filter', request);
  }

  async getChannelInsight(request: ChannelInsightRequest): Promise<any> {
    console.log('🎯 Channel Insight API call:', request);
    return this.makeRequest<any>('/channel-insight-summary', request);
  }

  async getChannelInsightSummary(request: any): Promise<any> {
    console.log('🎯 Channel Insight Summary API call:', request);
    return this.makeRequest<any>('/channel-insight-summary', request);
  }

  async getChannelInsightRecords(recordId: string): Promise<any[]> {
    console.log('🎯 Channel Insight Records API call:', recordId);
    return this.makeRequest<any[]>('/channel-insight-records', { record_id: recordId });
  }

  async getGlobalEnvBooking100(request: GlobalEnvBooking100Request): Promise<GlobalEnvBooking100Response> {
    console.log('🌍 Global Env Booking 100 API call:', request);
    return this.makeRequest<GlobalEnvBooking100Response>('/global-env-booking-100', request);
  }

  async getBookingReport(request: any): Promise<any> {
    console.log('📋 Booking Report API call:', request);
    return this.makeRequest<any>('/booking-report', request);
  }

  async getAnalyticsData(request: any): Promise<any> {
    console.log('📊 Analytics Data API call:', request);
    return this.makeRequest<any>('/analytics-data', request);
  }

  async getAverageBookingWindow(request: any): Promise<any> {
    console.log('📊 Average Booking Window API call:', request);
    const params = new URLSearchParams({
      channel_id: request.channel_id
    });
    
    // Use new date parameters if provided, otherwise fallback to old format
    if (request.from_date && request.to_date) {
      params.append('from_date', request.from_date);
      params.append('to_date', request.to_date);
    } else if (request.month && request.year) {
      params.append('month', request.month);
      params.append('year', request.year);
    }
    
    return this.makeGetRequest<any>(`/api/avg-booking-window?${params}`);
  }

  async getAverageBookingWindowByProperty(request: any): Promise<any> {
    console.log('📊 Average Booking Window By Property API call:', request);
    const params = new URLSearchParams({
      channel_id: request.channel_id
    });
    
    // Use new date parameters if provided, otherwise fallback to old format
    if (request.from_date && request.to_date) {
      params.append('from_date', request.from_date);
      params.append('to_date', request.to_date);
    } else if (request.month && request.year) {
      params.append('month', request.month);
      params.append('year', request.year);
    }
    
    return this.makeGetRequest<any>(`/api/avg-booking-window-by-property?${params}`);
  }

  async getAverageBookingWindowByCountry(request: any): Promise<any> {
    console.log('📊 Average Booking Window By Country API call:', request);
    const params = new URLSearchParams({
      channel_id: request.channel_id
    });
    
    // Use new date parameters if provided, otherwise fallback to old format
    if (request.from_date && request.to_date) {
      params.append('from_date', request.from_date);
      params.append('to_date', request.to_date);
    } else if (request.month && request.year) {
      params.append('month', request.month);
      params.append('year', request.year);
    }
    
    return this.makeGetRequest<any>(`/api/avg-booking-window-by-country?${params}`);
  }

  async getAverageBookingWindowByRegion(request: any): Promise<any> {
    console.log('📊 Average Booking Window By Region API call:', request);
    const params = new URLSearchParams({
      channel_id: request.channel_id
    });
    
    // Use new date parameters if provided, otherwise fallback to old format
    if (request.from_date && request.to_date) {
      params.append('from_date', request.from_date);
      params.append('to_date', request.to_date);
    } else if (request.month && request.year) {
      params.append('month', request.month);
      params.append('year', request.year);
    }
    
    return this.makeGetRequest<any>(`/api/avg-booking-window-by-region?${params}`);
  }

  async getAverageBookingWindowDaily(request: any): Promise<any> {
    console.log('📊 Average Booking Window Daily API call:', request);
    const params = new URLSearchParams({
      channel_id: request.channel_id
    });
    
    // Use new date parameters if provided, otherwise fallback to old format
    if (request.from_date && request.to_date) {
      params.append('from_date', request.from_date);
      params.append('to_date', request.to_date);
    } else if (request.month && request.year) {
      params.append('month', request.month);
      params.append('year', request.year);
    }
    
    return this.makeGetRequest<any>(`/api/avg-booking-window-daily?${params}`);
  }

  async getAverageBookingWindowMonthly(request: any): Promise<any> {
    console.log('📊 Average Booking Window Monthly API call:', request);
    const params = new URLSearchParams({
      channel_id: request.channel_id
    });
    
    // Use new date parameters if provided, otherwise fallback to old format
    if (request.from_date && request.to_date) {
      params.append('from_date', request.from_date);
      params.append('to_date', request.to_date);
    } else if (request.month && request.year) {
      params.append('month', request.month);
      params.append('year', request.year);
    }
    
    return this.makeGetRequest<any>(`/api/avg-booking-window-monthly?${params}`);
  }

  async getPropertyInfo(): Promise<any> {
    console.log('🏢 Property Info API call');
    return this.makeGetRequest<any>('/api/property-info');
  }

  async getPropertiesByProduct(product: string): Promise<any> {
    console.log('🏢 Properties By Product API call:', product);
    const params = new URLSearchParams({
      product: product
    });
    return this.makeGetRequest<any>(`/api/properties-by-product?${params}`);
  }

  // Growth Direct Booking vs CRS API methods
  async getGrowthOverview(request: any): Promise<any> {
    console.log('📈 Growth Overview API call:', request);
    return this.makeRequest<any>('/growth-direct-booking/overview', request);
  }

  async getGrowthByProperty(request: any): Promise<any> {
    console.log('📈 Growth By Property API call:', request);
    return this.makeRequest<any>('/growth-direct-booking/by-property', request);
  }

  async getGrowthByCountry(request: any): Promise<any> {
    console.log('📈 Growth By Country API call:', request);
    return this.makeRequest<any>('/growth-direct-booking/by-country', request);
  }

  async getGrowthByRegion(request: any): Promise<any> {
    console.log('📈 Growth By Region API call:', request);
    return this.makeRequest<any>('/growth-direct-booking/by-region', request);
  }

  async getGrowthSummary(request: any): Promise<any> {
    console.log('📈 Growth Summary API call:', request);
    return this.makeRequest<any>('/growth-direct-booking/summary', request);
  }

  // New comparison methods for channel 275 vs other channels
  async getAverageBookingWindowCompareChannels(request: any): Promise<any> {
    console.log('📊 Average Booking Window Compare Channels API call:', request);
    const params = new URLSearchParams();
    
    // Use new date parameters if provided, otherwise fallback to old format
    if (request.from_date && request.to_date) {
      params.append('from_date', request.from_date);
      params.append('to_date', request.to_date);
    } else if (request.month && request.year) {
      params.append('month', request.month);
      params.append('year', request.year);
    }
    
    return this.makeGetRequest<any>(`/api/avg-booking-window-compare-channels?${params}`);
  }

  async getAverageBookingWindowCompareChannelsByProperty(request: any): Promise<any> {
    console.log('📊 Average Booking Window Compare Channels By Property API call:', request);
    const params = new URLSearchParams();
    
    // Use new date parameters if provided, otherwise fallback to old format
    if (request.from_date && request.to_date) {
      params.append('from_date', request.from_date);
      params.append('to_date', request.to_date);
    } else if (request.month && request.year) {
      params.append('month', request.month);
      params.append('year', request.year);
    }
    
    return this.makeGetRequest<any>(`/api/avg-booking-window-compare-channels-by-property?${params}`);
  }

  async getAverageBookingWindowCompareChannelsDaily(request: any): Promise<any> {
    console.log('📊 Average Booking Window Compare Channels Daily API call:', request);
    const params = new URLSearchParams();
    
    // Use new date parameters if provided, otherwise fallback to old format
    if (request.from_date && request.to_date) {
      params.append('from_date', request.from_date);
      params.append('to_date', request.to_date);
    } else if (request.month && request.year) {
      params.append('month', request.month);
      params.append('year', request.year);
    }
    
    return this.makeGetRequest<any>(`/api/avg-booking-window-compare-channels-daily?${params}`);
  }

  async getAverageBookingWindowCompareChannelsSummary(request: any): Promise<any> {
    console.log('📊 Average Booking Window Compare Channels Summary API call:', request);
    const params = new URLSearchParams();
    
    // Use new date parameters if provided, otherwise fallback to old format
    if (request.from_date && request.to_date) {
      params.append('from_date', request.from_date);
      params.append('to_date', request.to_date);
    } else if (request.month && request.year) {
      params.append('month', request.month);
      params.append('year', request.year);
    }
    
    return this.makeGetRequest<any>(`/api/avg-booking-window-compare-channels-summary?${params}`);
  }

  // Development Booking Analysis API methods
  async getDevelopmentBookingDayWise(request: any): Promise<any> {
    console.log('📊 Development Booking Day Wise API call:', request);
    return this.makeRequest<any>('/api/development-booking/day-wise', request);
  }

  async getDevelopmentBookingMonthWise(request: any): Promise<any> {
    console.log('📊 Development Booking Month Wise API call:', request);
    return this.makeRequest<any>('/api/development-booking/month-wise', request);
  }
}

export const realApiService = new RealApiService();