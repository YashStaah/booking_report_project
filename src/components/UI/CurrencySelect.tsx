import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { ChevronDown, Search, CheckSquare, X } from 'lucide-react';

const currencies = ['USD', 'GBP']; // Assuming these are the only currencies

interface CurrencySelectProps {
  value: string[];
  onChange: (currencies: string[]) => void;
  placeholder?: string;
  showSelectAll?: boolean;
}

export const CurrencySelect: React.FC<CurrencySelectProps> = ({
  value,
  onChange,
  placeholder = "Select currencies...",
  showSelectAll = true
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const selectedCurrencies = useMemo(() => {
    return currencies.filter(currency => value.includes(currency));
  }, [value]);
  
  const filteredCurrencies = useMemo(() => {
    if (!searchTerm.trim()) return currencies;
    const lowerSearchTerm = searchTerm.toLowerCase();
    return currencies.filter(currency =>
      currency.toLowerCase().includes(lowerSearchTerm)
    );
  }, [searchTerm]);

  const handleSelect = useCallback((currency: string) => {
    if (value.includes(currency)) {
      onChange(value.filter(c => c !== currency));
    } else {
      onChange([...value, currency]);
    }
  }, [value, onChange]);

  const handleSelectAll = useCallback(() => {
    if (value.length === currencies.length) {
      onChange([]);
    } else {
      onChange([...currencies]);
    }
    setSearchTerm('');
  }, [value, onChange]);

  const handleApply = useCallback(() => {
    setIsModalOpen(false);
    setSearchTerm('');
  }, []);

  const handleCancel = useCallback(() => {
    setIsModalOpen(false);
    setSearchTerm('');
  }, []);

  const getDisplayText = () => {
    if (value.length === 0) {
      return placeholder;
    }
    if (value.length === currencies.length) {
      return "All Currencies";
    }
    if (value.length === 1) {
      return value[0];
    }
    return selectedCurrencies.join(', ');
  };

  const allSelected = value.length === currencies.length;
  const someSelected = value.length > 0 && value.length < currencies.length;

  return (
    <>
      <button
        type="button"
        onClick={() => setIsModalOpen(true)}
        className="w-full px-4 py-3 text-left bg-white border border-gray-300 rounded-lg hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors duration-200"
      >
        <div className="flex items-center justify-between">
          <span className={`block truncate ${value.length === 0 ? 'text-gray-500' : 'text-gray-900'}`}>
            {getDisplayText()}
          </span>
          <ChevronDown className="h-5 w-5 text-gray-400" />
        </div>
      </button>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[9999] overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            {/* Background overlay */}
            <div 
              className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity"
              onClick={handleCancel}
            ></div>

            {/* Modal content */}
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
              {/* Header */}
              <div className="bg-white px-6 py-4 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-medium text-gray-900">Select Currencies</h3>
                  <button
                    onClick={handleCancel}
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <X className="h-6 w-6" />
                  </button>
                </div>
              </div>

              {/* Search */}
              <div className="px-6 py-4 border-b border-gray-200">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search currencies..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    autoFocus
                  />
                </div>
              </div>

              {/* Select All */}
              {showSelectAll && (
                <div className="px-6 py-3 border-b border-gray-200 bg-gray-50">
                  <button
                    type="button"
                    onClick={handleSelectAll}
                    className="flex items-center text-sm text-blue-600 hover:text-blue-800 transition-colors duration-150 w-full py-2"
                  >
                    <div className={`w-4 h-4 border-2 rounded mr-2 flex items-center justify-center ${
                      allSelected 
                        ? 'bg-blue-600 border-blue-600' 
                        : someSelected 
                          ? 'bg-blue-200 border-blue-600' 
                          : 'border-gray-300'
                    }`}>
                      {allSelected && <CheckSquare className="h-3 w-3 text-white" />}
                      {someSelected && !allSelected && <div className="w-2 h-2 bg-blue-600 rounded"></div>}
                    </div>
                    Select All Currencies ({currencies.length} total)
                  </button>
                </div>
              )}

              {/* Currency List */}
              <div className="max-h-96 overflow-y-auto">
                {filteredCurrencies.map((currency) => (
                  <button
                    key={currency}
                    onClick={() => handleSelect(currency)}
                    className={`w-full text-left px-6 py-3 hover:bg-blue-50 transition-colors duration-150 border-b border-gray-100 last:border-b-0 ${
                      value.includes(currency) ? 'bg-blue-50 text-blue-700' : 'text-gray-900'
                    }`}
                  >
                    <div className="flex items-center">
                      <div className={`w-4 h-4 border-2 rounded mr-3 flex items-center justify-center ${
                        value.includes(currency) 
                          ? 'bg-blue-600 border-blue-600' 
                          : 'border-gray-300'
                      }`}>
                        {value.includes(currency) && <CheckSquare className="h-3 w-3 text-white" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm truncate">{currency}</div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              {/* Footer */}
              <div className="bg-gray-50 px-6 py-4 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={handleCancel}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleApply}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                >
                  Apply
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}; 