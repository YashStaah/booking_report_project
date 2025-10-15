export interface BookingRecord {
  _id: string;
  property_id: string;
  booking_status: string;
  channel_id: string;
  curr: string;
  create_date: string;
  modified_date: string;
  first_checkin_date: string;
  last_checkout_date: string;
  rooms: Room[];
  [key: string]: any;
}

export interface Room {
  checkin_date: string;
  checkout_date: string;
  dates: StayDate[];
  [key: string]: any;
}

export interface StayDate {
  stay_date: string;
  [key: string]: any;
}

export interface DashboardSummaryRequest {
  property_id: string;
  type: 'cd' | 'sd';
  date?: string;
  from_date?: string;
  to_date?: string;
  product?: 'all' | 'max' | 'su';
}

export interface DashboardSummaryResponse {
  property_id: string;
  property_type?: string;
  product?: string;
  type: string;
  date_range: string;
  curr: Record<string, CurrencyData>;
  total_$amt?: number;
  total_bkgs?: number;
  total_n?: number;
  currency_conversion?: string;
}

export interface CurrencyData {
  bkgs: number;
  n: number;
  amt: number;
  tax: number;
  b_bkgs: number;
  b_n: number;
  b_amt: number;
  b_tax: number;
  $amt?: number;
}

export interface Last10BookingsRequest {
  property_id: string;
  type: 'cd' | 'sd';
}

export interface Last10BookingsResponse {
  property_id: string;
  type: string;
  last_10_bookings: BookingRecord[];
}

export interface BookingFilterRequest {
  property_id: string | string[];
  booking_status?: string;
  type?: 'combine' | 'seprate';
  create_date?: string;
  first_checkin_date?: string;
  last_checkout_date?: string;
}

export interface ChannelInsightRequest {
  property_ids: string[];
  channel_ids?: string[];
  curr?: string | string[];
  first_checkin_date: string;
  last_checkout_date: string;
  fields?: string[];
  group_by?: boolean;
  // Additional properties used in mock API
  type?: string;
  date_type?: string;
  from_date?: string;
  to_date?: string;
  group_by_channel_id?: boolean;
  group_by_property_key?: boolean;
  group_by_date?: boolean;
  group_by_date_type?: boolean;
}

export interface GlobalEnvBooking100Request {
  filter_type: 'cd' | 'sd';
  date: string; // DD-MM-YYYY
}

export interface Property {
  id: string;
  name: string;
}

export interface GlobalEnvBooking100Response {
  success: boolean;
  filter_type: string;
  filter_description: string;
  date_requested: string;
  date_parsed: string;
  date_range: {
    start: string;
    end: string;
  };
  total_bookings_found: number;
  bookings: BookingRecord[];
}