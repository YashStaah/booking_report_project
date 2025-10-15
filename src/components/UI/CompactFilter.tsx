import React from 'react';
import { Filter, Calendar, Building2 } from 'lucide-react';

interface CompactFilterProps {
  product: string;
  onProductChange: (value: string) => void;
  type: 'cd' | 'sd';
  onTypeChange: (value: 'cd' | 'sd') => void;
  fromDate: string;
  onFromDateChange: (value: string) => void;
  toDate: string;
  onToDateChange: (value: string) => void;
  onSubmit: () => void;
  loading?: boolean;
}

export const CompactFilter: React.FC<CompactFilterProps> = ({
  product,
  onProductChange,
  type,
  onTypeChange,
  fromDate,
  onFromDateChange,
  toDate,
  onToDateChange,
  onSubmit,
  loading = false
}) => {
  return (
    <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm">
      <div className="flex items-center space-x-3">
        <div className="flex items-center space-x-2 text-gray-600">
          <Filter className="h-4 w-4" />
          <span className="text-sm font-medium">Quick Filters</span>
        </div>
        
        <div className="flex items-center space-x-2">
          <select
            value={product}
            onChange={(e) => onProductChange(e.target.value)}
            className="text-xs px-2 py-1 border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="all">All Products</option>
            <option value="max">Product Max</option>
            <option value="su">Product SU</option>
          </select>
          
          <select
            value={type}
            onChange={(e) => onTypeChange(e.target.value as 'cd' | 'sd')}
            className="text-xs px-2 py-1 border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="cd">Booking Date</option>
            <option value="sd">Stay Date</option>
          </select>
          
          <input
            type="date"
            value={fromDate}
            onChange={(e) => onFromDateChange(e.target.value)}
            className="text-xs px-2 py-1 border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          />
          
          <input
            type="date"
            value={toDate}
            onChange={(e) => onToDateChange(e.target.value)}
            className="text-xs px-2 py-1 border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          />
          
          <button
            onClick={onSubmit}
            disabled={loading}
            className="bg-blue-600 text-white px-3 py-1 rounded text-xs hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-1"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-3 w-3 border border-white border-t-transparent"></div>
                <span>Loading</span>
              </>
            ) : (
              <>
                <Calendar className="h-3 w-3" />
                <span>Apply</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
