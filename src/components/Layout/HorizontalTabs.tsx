import React, { useState, useEffect, useRef } from 'react';
import { 
  BarChart3, 
  Calendar, 
  Filter, 
  TrendingUp, 
  Home,
  Globe,
  FileText,
  PieChart,
  Menu,
  X
} from 'lucide-react';

interface HorizontalTabsProps {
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
  { id: 'booking-comparison', label: 'Booking Comparison', icon: BarChart3 },
  { id: 'growth', label: 'Growth', icon: TrendingUp },
  { id: 'booking-cancel-info', label: 'Booking Cancel Info', icon: FileText },
];

export const HorizontalTabs: React.FC<HorizontalTabsProps> = ({ activeTab, onTabChange }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const handleMenuToggle = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const handleTabSelect = (tabId: string) => {
    onTabChange(tabId);
    setIsMenuOpen(false);
  };

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };

    if (isMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMenuOpen]);

  return (
    <div className="bg-white border-b border-gray-200 shadow-sm">
      <div className="px-4 py-2">
        {/* Compact Header with Logo, Title and Menu Button */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-6 h-6 bg-blue-600 rounded flex items-center justify-center">
              <BarChart3 className="h-4 w-4 text-white" />
            </div>
            <h1 className="text-lg font-bold text-gray-900">BookingHub</h1>
            <div className="flex items-center space-x-2 ml-4">
              <span className="text-xs text-gray-500">Current:</span>
              <div className="flex items-center space-x-1 px-2 py-1 bg-blue-50 text-blue-700 rounded border border-blue-200">
                {(() => {
                  const activeItem = navigationItems.find(item => item.id === activeTab);
                  const Icon = activeItem?.icon;
                  return (
                    <>
                      {Icon && <Icon className="h-3 w-3" />}
                      <span className="text-xs font-medium">{activeItem?.label}</span>
                    </>
                  );
                })()}
              </div>
            </div>
          </div>
          
          {/* Menu Button */}
          <div className="relative" ref={menuRef}>
            <button
              onClick={handleMenuToggle}
              className="flex items-center space-x-1 px-2 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors duration-200"
            >
              <Menu className="h-3 w-3" />
              <span className="text-xs font-medium">Reports</span>
            </button>

            {/* Dropdown Menu */}
            {isMenuOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
                <div className="py-2">
                  <div className="px-4 py-2 border-b border-gray-100">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-gray-900">All Reports</h3>
                      <button
                        onClick={handleMenuToggle}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  
                  <div className="max-h-96 overflow-y-auto">
                    {navigationItems.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeTab === item.id;
                      
                      return (
                        <button
                          key={item.id}
                          onClick={() => handleTabSelect(item.id)}
                          className={`w-full flex items-center space-x-3 px-4 py-3 text-left hover:bg-gray-50 transition-colors duration-150 ${
                            isActive ? 'bg-blue-50 text-blue-700' : 'text-gray-700'
                          }`}
                        >
                          <Icon className={`h-4 w-4 flex-shrink-0 ${isActive ? 'text-blue-600' : 'text-gray-500'}`} />
                          <span className="text-sm font-medium">{item.label}</span>
                          {isActive && (
                            <div className="ml-auto w-2 h-2 bg-blue-600 rounded-full"></div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
