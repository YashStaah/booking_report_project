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
import { realApiService } from './realApi';
import { mockApiService } from './mockApi';

// ✅ API routing: real vs mock
const USE_REAL_API = true;

// Centralized API base URL selection (Vite env aware)
// .env.development -> VITE_API_BASE_URL=http://127.0.0.1:5000
// .env.production  -> VITE_API_BASE_URL=https://staahbookingreport.staah.net
// If not set, we will fall back to relative URLs so Apache/Nginx proxy can handle /api routes in prod

// Try multiple ways to get the environment variable
const getApiBaseUrl = () => {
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
};

const BASE = getApiBaseUrl();

// Debug logging
console.log('🔧 Environment Debug:', {
  importMetaEnv: import.meta.env,
  VITE_API_BASE_URL: import.meta.env?.VITE_API_BASE_URL,
  DEV: import.meta.env?.DEV,
  PROD: import.meta.env?.PROD,
  BASE
});

class ApiService {
  private service = USE_REAL_API ? realApiService : mockApiService;

  // Generic POST method for new endpoints
  async post(endpoint: string, data: any): Promise<any> {
    console.log(`📤 POST Request to ${endpoint}:`, data);
    
    try {
      const path = `/${endpoint.replace(/^\/+/, '')}`;
      const url = BASE ? `${BASE}${path}` : path;
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      console.log(`✅ POST Response from ${endpoint}:`, result);
      return result;
    } catch (error) {
      console.error(`❌ POST Error for ${endpoint}:`, error);
      throw error;
    }
  }
  
  // Generic GET method for new endpoints
  async get(endpoint: string): Promise<any> {
    console.log(`📤 GET Request to ${endpoint}`);
    
    try {
      const path = `/${endpoint.replace(/^\/+/, '')}`;
      const url = BASE ? `${BASE}${path}` : path;
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      console.log(`✅ GET Response from ${endpoint}:`, result);
      return result;
    } catch (error) {
      console.error(`❌ GET Error for ${endpoint}:`, error);
      throw error;
    }
  }

  async getDashboardSummary(request: DashboardSummaryRequest): Promise<DashboardSummaryResponse> {
    console.log('📊 Dashboard Summary Request:', {
      property_id: request.property_id,
      type: request.type,
      from_date: request.from_date,
      to_date: request.to_date,
      date: request.date
    });

    try {
      const response = await this.service.getDashboardSummary(request);
      console.log('✅ Dashboard Summary Response:', response);
      return response;
    } catch (error) {
      console.error('❌ Dashboard Summary Error:', error);
      throw error;
    }
  }

  async getLast10Bookings(request: Last10BookingsRequest): Promise<Last10BookingsResponse> {
    console.log('📋 Last 10 Bookings Request:', request);
    
    try {
      const response = await this.service.getLast10Bookings(request);
      console.log('✅ Last 10 Bookings Response:', response);
      return response;
    } catch (error) {
      console.error('❌ Last 10 Bookings Error:', error);
      throw error;
    }
  }

  async getBookingFilter(request: BookingFilterRequest): Promise<BookingRecord[]> {
    console.log('🔍 Booking Filter Request:', request);
    
    try {
      const response = await this.service.getBookingFilter(request);
      console.log('✅ Booking Filter Response:', response);
      return response;
    } catch (error) {
      console.error('❌ Booking Filter Error:', error);
      throw error;
    }
  }

  async getChannelInsight(request: ChannelInsightRequest): Promise<any> {
    console.log('📈 Channel Insight Request:', request);
    
    try {
      const response = await this.service.getChannelInsight(request);
      console.log('✅ Channel Insight Response:', response);
      return response;
    } catch (error) {
      console.error('❌ Channel Insight Error:', error);
      throw error;
    }
  }

  async getChannelInsightSummary(request: any): Promise<any> {
    console.log('📈 Channel Insight Summary Request:', request);
    
    try {
      const response = await this.service.getChannelInsightSummary(request);
      console.log('✅ Channel Insight Summary Response:', response);
      return response;
    } catch (error) {
      console.error('❌ Channel Insight Summary Error:', error);
      throw error;
    }
  }

  async getChannelInsightRecords(recordId: string): Promise<any[]> {
    console.log('📋 Channel Insight Individual Records Request:', recordId);
    
    try {
      const response = await this.service.getChannelInsightRecords(recordId);
      console.log('✅ Channel Insight Records Response:', response);
      return response;
    } catch (error) {
      console.error('❌ Channel Insight Records Error:', error);
      throw error;
    }
  }

  async getGlobalEnvBooking100(request: GlobalEnvBooking100Request): Promise<GlobalEnvBooking100Response> {
    console.log('🌍 Global Environment Booking 100 Request:', request);
    
    try {
      const response = await this.service.getGlobalEnvBooking100(request);
      console.log('✅ Global Environment Booking 100 Response:', response);
      return response;
    } catch (error) {
      console.error('❌ Global Environment Booking 100 Error:', error);
      throw error;
    }
  }

  async getBookingReport(request: any): Promise<any> {
    console.log('📋 Booking Report Request:', request);
    
    try {
      const response = await this.service.getBookingReport(request);
      console.log('✅ Booking Report Response:', response);
      return response;
    } catch (error) {
      console.error('❌ Booking Report Error:', error);
      throw error;
    }
  }

  async getAnalyticsData(request: any): Promise<any> {
    console.log('📊 Analytics Data Request:', request);
    
    try {
      const response = await this.service.getAnalyticsData(request);
      console.log('✅ Analytics Data Response:', response);
      return response;
    } catch (error) {
      console.error('❌ Analytics Data Error:', error);
      throw error;
    }
  }

  async getAverageBookingWindow(request: any): Promise<any> {
    console.log('📊 Average Booking Window Request:', request);
    
    try {
      const response = await this.service.getAverageBookingWindow(request);
      console.log('✅ Average Booking Window Response:', response);
      return response;
    } catch (error) {
      console.error('❌ Average Booking Window Error:', error);
      throw error;
    }
  }

  async getAverageBookingWindowByProperty(request: any): Promise<any> {
    console.log('📊 Average Booking Window By Property Request:', request);
    
    try {
      const response = await this.service.getAverageBookingWindowByProperty(request);
      console.log('✅ Average Booking Window By Property Response:', response);
      return response;
    } catch (error) {
      console.error('❌ Average Booking Window By Property Error:', error);
      throw error;
    }
  }

  async getAverageBookingWindowByCountry(request: any): Promise<any> {
    console.log('📊 Average Booking Window By Country Request:', request);
    
    try {
      const response = await this.service.getAverageBookingWindowByCountry(request);
      console.log('✅ Average Booking Window By Country Response:', response);
      return response;
    } catch (error) {
      console.error('❌ Average Booking Window By Country Error:', error);
      throw error;
    }
  }

  async getAverageBookingWindowByRegion(request: any): Promise<any> {
    console.log('📊 Average Booking Window By Region Request:', request);
    
    try {
      const response = await this.service.getAverageBookingWindowByRegion(request);
      console.log('✅ Average Booking Window By Region Response:', response);
      return response;
    } catch (error) {
      console.error('❌ Average Booking Window By Region Error:', error);
      throw error;
    }
  }

  async getAverageBookingWindowDaily(request: any): Promise<any> {
    console.log('📊 Average Booking Window Daily Request:', request);
    
    try {
      const response = await this.service.getAverageBookingWindowDaily(request);
      console.log('✅ Average Booking Window Daily Response:', response);
      return response;
    } catch (error) {
      console.error('❌ Average Booking Window Daily Error:', error);
      throw error;
    }
  }

  async getAverageBookingWindowMonthly(request: any): Promise<any> {
    console.log('📊 Average Booking Window Monthly Request:', request);
    
    try {
      const response = await this.service.getAverageBookingWindowMonthly(request);
      console.log('✅ Average Booking Window Monthly Response:', response);
      return response;
    } catch (error) {
      console.error('❌ Average Booking Window Monthly Error:', error);
      throw error;
    }
  }

  async getPropertyInfo(): Promise<any> {
    console.log('🏢 Property Info Request');
    
    try {
      const response = await this.service.getPropertyInfo();
      console.log('✅ Property Info Response:', response);
      return response;
    } catch (error) {
      console.error('❌ Property Info Error:', error);
      throw error;
    }
  }

  async getPropertiesByProduct(product: string): Promise<any> {
    console.log('🏢 Properties By Product Request:', product);
    
    try {
      const response = await this.service.getPropertiesByProduct(product);
      console.log('✅ Properties By Product Response:', response);
      return response;
    } catch (error) {
      console.error('❌ Properties By Product Error:', error);
      throw error;
    }
  }

  // New comparison methods for channel 275 vs other channels
  async getAverageBookingWindowCompareChannels(request: any): Promise<any> {
    console.log('📊 Average Booking Window Compare Channels Request:', request);
    
    try {
      const response = await this.service.getAverageBookingWindowCompareChannels(request);
      console.log('✅ Average Booking Window Compare Channels Response:', response);
      return response;
    } catch (error) {
      console.error('❌ Average Booking Window Compare Channels Error:', error);
      throw error;
    }
  }

  async getAverageBookingWindowCompareChannelsByProperty(request: any): Promise<any> {
    console.log('📊 Average Booking Window Compare Channels By Property Request:', request);
    
    try {
      const response = await this.service.getAverageBookingWindowCompareChannelsByProperty(request);
      console.log('✅ Average Booking Window Compare Channels By Property Response:', response);
      return response;
    } catch (error) {
      console.error('❌ Average Booking Window Compare Channels By Property Error:', error);
      throw error;
    }
  }

  async getAverageBookingWindowCompareChannelsDaily(request: any): Promise<any> {
    console.log('📊 Average Booking Window Compare Channels Daily Request:', request);
    
    try {
      const response = await this.service.getAverageBookingWindowCompareChannelsDaily(request);
      console.log('✅ Average Booking Window Compare Channels Daily Response:', response);
      return response;
    } catch (error) {
      console.error('❌ Average Booking Window Compare Channels Daily Error:', error);
      throw error;
    }
  }

  async getAverageBookingWindowCompareChannelsSummary(request: any): Promise<any> {
    console.log('📊 Average Booking Window Compare Channels Summary Request:', request);
    
    try {
      const response = await this.service.getAverageBookingWindowCompareChannelsSummary(request);
      console.log('✅ Average Booking Window Compare Channels Summary Response:', response);
      return response;
    } catch (error) {
      console.error('❌ Average Booking Window Compare Channels Summary Error:', error);
      throw error;
    }
  }

  // Growth Direct Booking vs CRS API methods
  async getGrowthOverview(request: any): Promise<any> {
    console.log('📈 Growth Overview Request:', request);
    
    try {
      const response = await this.service.getGrowthOverview(request);
      console.log('✅ Growth Overview Response:', response);
      return response;
    } catch (error) {
      console.error('❌ Growth Overview Error:', error);
      throw error;
    }
  }

  async getGrowthByProperty(request: any): Promise<any> {
    console.log('📈 Growth By Property Request:', request);
    
    try {
      const response = await this.service.getGrowthByProperty(request);
      console.log('✅ Growth By Property Response:', response);
      return response;
    } catch (error) {
      console.error('❌ Growth By Property Error:', error);
      throw error;
    }
  }

  async getGrowthByCountry(request: any): Promise<any> {
    console.log('📈 Growth By Country Request:', request);
    
    try {
      const response = await this.service.getGrowthByCountry(request);
      console.log('✅ Growth By Country Response:', response);
      return response;
    } catch (error) {
      console.error('❌ Growth By Country Error:', error);
      throw error;
    }
  }

  async getGrowthByRegion(request: any): Promise<any> {
    console.log('📈 Growth By Region Request:', request);
    
    try {
      const response = await this.service.getGrowthByRegion(request);
      console.log('✅ Growth By Region Response:', response);
      return response;
    } catch (error) {
      console.error('❌ Growth By Region Error:', error);
      throw error;
    }
  }

  async getGrowthSummary(request: any): Promise<any> {
    console.log('📈 Growth Summary Request:', request);
    
    try {
      const response = await this.service.getGrowthSummary(request);
      console.log('✅ Growth Summary Response:', response);
      return response;
    } catch (error) {
      console.error('❌ Growth Summary Error:', error);
      throw error;
    }
  }

  // Development Booking Analysis methods
  async getDevelopmentBookingDayWise(request: any): Promise<any> {
    console.log('📊 Development Booking Day Wise Request:', request);
    
    try {
      const response = await (this.service as any).getDevelopmentBookingDayWise(request);
      console.log('✅ Development Booking Day Wise Response:', response);
      return response;
    } catch (error) {
      console.error('❌ Development Booking Day Wise Error:', error);
      throw error;
    }
  }

  async getDevelopmentBookingMonthWise(request: any): Promise<any> {
    console.log('📊 Development Booking Month Wise Request:', request);
    
    try {
      const response = await (this.service as any).getDevelopmentBookingMonthWise(request);
      console.log('✅ Development Booking Month Wise Response:', response);
      return response;
    } catch (error) {
      console.error('❌ Development Booking Month Wise Error:', error);
      throw error;
    }
  }
}

export const apiService = new ApiService();