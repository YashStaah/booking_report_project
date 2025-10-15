import React, { createContext, useContext, useState, ReactNode } from 'react';

interface ChannelInsightsData {
  type: 'ota' | 'property' | 'pos';
  from_date: string;
  to_date: string;
  date_type: string;
  curr: string[];
  channel_ids: string[];
  property_ids: string[];
  pos_ids: number[];
  property_keys: string[];
  results: any;
  loading: boolean;
  error: string | null;
  lastUpdated: Date;
}

// New interface for Dashboard data
interface DashboardData {
  propertyId: string | string[];
  type: 'cd' | 'sd';
  product: string;
  dateRange: {
    from_date: string;
    to_date: string;
  };
  selectionMode: 'all' | 'group';
  selectedGroupId: string;
  data: any; // Dashboard API response
  stats: {
    bookings: number;
    nights: number;
    amount: number;
  };
  propertyCount: number; // Number of properties for the selected product
  filteredProperties: Property[]; // Actual properties array (same as dashboard uses)
  lastUpdated: Date;
}

interface DataContextType {
  channelInsightsData: ChannelInsightsData | null;
  setChannelInsightsData: (data: ChannelInsightsData | null) => void;
  isChannelInsightsPreloaded: boolean;
  setIsChannelInsightsPreloaded: (loaded: boolean) => void;
  
  // New dashboard data context
  dashboardData: DashboardData | null;
  setDashboardData: (data: DashboardData | null) => void;
  isDashboardDataLoaded: boolean;
  setIsDashboardDataLoaded: (loaded: boolean) => void;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const useDataContext = () => {
  const context = useContext(DataContext);
  if (context === undefined) {
    throw new Error('useDataContext must be used within a DataProvider');
  }
  return context;
};

interface DataProviderProps {
  children: ReactNode;
}

export const DataProvider: React.FC<DataProviderProps> = ({ children }) => {
  const [channelInsightsData, setChannelInsightsData] = useState<ChannelInsightsData | null>(null);
  const [isChannelInsightsPreloaded, setIsChannelInsightsPreloaded] = useState(false);
  
  // New dashboard state
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [isDashboardDataLoaded, setIsDashboardDataLoaded] = useState(false);

  const value: DataContextType = {
    channelInsightsData,
    setChannelInsightsData,
    isChannelInsightsPreloaded,
    setIsChannelInsightsPreloaded,
    
    // New dashboard data
    dashboardData,
    setDashboardData,
    isDashboardDataLoaded,
    setIsDashboardDataLoaded,
  };

  return (
    <DataContext.Provider value={value}>
      {children}
    </DataContext.Provider>
  );
}; 