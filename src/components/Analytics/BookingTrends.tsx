import React from 'react';
import { TrendingUp, Calendar, BarChart3 } from 'lucide-react';

interface BookingTrendsProps {
  onOpenReport: (reportType: 'average-booking-window' | 'growth-direct-bookings') => void;
}

export const BookingTrends: React.FC<BookingTrendsProps> = ({ onOpenReport }) => {
  const reportOptions = [
    {
      id: 'average-booking-window',
      title: 'Average Booking Window Analytics Report',
      description: 'Advanced analytics and reporting tools for booking window analysis',
      icon: Calendar,
      color: 'from-blue-500 to-blue-600',
      bgColor: 'bg-blue-50',
      textColor: 'text-blue-700',
      borderColor: 'border-blue-200'
    },
    {
      id: 'growth-direct-bookings',
      title: 'Growth Direct Bookings vs CRS',
      description: 'Compare direct booking engine vs CRS channel performance',
      icon: TrendingUp,
      color: 'from-green-500 to-green-600',
      bgColor: 'bg-green-50',
      textColor: 'text-green-700',
      borderColor: 'border-green-200'
    }
  ];

  return (
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">Booking Trends Analysis</h1>
        <p className="text-lg text-gray-600 mb-4">
          Select a report to analyze your booking trends and performance metrics
        </p>
        <div className="bg-blue-50 rounded-lg p-4 inline-block border border-blue-200">
          <div className="flex items-center justify-center space-x-6 text-sm text-gray-700">
            <span className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
              <span className="font-medium">1. Average Booking Window</span>
            </span>
            <span className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <span className="font-medium">2. Growth Direct Bookings</span>
            </span>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {reportOptions.map((option) => {
          const Icon = option.icon;
          
          return (
            <div
              key={option.id}
              className={`${option.bgColor} ${option.borderColor} border-2 rounded-xl p-6 hover:shadow-lg transition-all duration-300 cursor-pointer group`}
              onClick={() => onOpenReport(option.id as 'average-booking-window' | 'growth-direct-bookings')}
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`w-12 h-12 bg-gradient-to-r ${option.color} rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-200`}>
                  <Icon className="h-6 w-6 text-white" />
                </div>
                <div className={`w-8 h-8 ${option.textColor} opacity-0 group-hover:opacity-100 transition-opacity duration-200`}>
                  <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </div>
              
              <h3 className={`text-xl font-bold ${option.textColor} mb-3 group-hover:scale-105 transition-transform duration-200`}>
                {option.title}
              </h3>
              
              <p className="text-gray-600 mb-4 leading-relaxed">
                {option.description}
              </p>
              
              <div className="flex items-center justify-between">
                <span className={`text-sm font-medium ${option.textColor} opacity-75`}>
                  Click to open report
                </span>
                <div className={`w-6 h-6 ${option.textColor} opacity-0 group-hover:opacity-100 transition-all duration-200 transform translate-x-0 group-hover:translate-x-1`}>
                  <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </div>
              </div>
            </div>
          );
        })}
      </div>


    </div>
  );
}; 