import React from 'react';
import { 
  BarChart3, 
  Calendar, 
  Filter, 
  TrendingUp, 
  Home,
  Globe,
  FileText,
  PieChart
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const navigationItems = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'bookings', label: 'Recent Bookings', icon: Calendar },
  { id: 'filters', label: 'Booking Filters', icon: Filter },
  { id: 'insights', label: 'Channel Insights', icon: TrendingUp },
  { id: 'global-booking-summary', label: 'Global Booking Summary', icon: Globe },
  { id: 'analytics-report', label: 'Average Booking Window', icon: TrendingUp },
  { id: 'booking-comparison', label: 'Booking Comparison CRS vs Booking Engine', icon: BarChart3 },
  { id: 'growth', label: 'Growth', icon: TrendingUp },
  { id: 'booking-cancel-info', label: 'Booking Cancel Info', icon: FileText },
];

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, onTabChange }) => {
  return (
    <div className="w-64 bg-white border-r border-gray-200 min-h-screen flex flex-col">
      <div className="p-6">
        <div className="flex items-center space-x-2 mb-8">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <BarChart3 className="h-5 w-5 text-white" />
          </div>
          <h1 className="text-xl font-bold text-gray-900">BookingHub</h1>
        </div>
        
        <nav className="space-y-2">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-all duration-200 ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 border-r-2 border-blue-700 shadow-sm'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="font-medium">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
      
      {/* Company Info at Bottom */}
      <div className="mt-auto p-6">
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
              <BarChart3 className="h-4 w-4 text-blue-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-900">BookingHub Pro</p>
              <p className="text-xs text-gray-600">Analytics Platform</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};