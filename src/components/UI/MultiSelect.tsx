import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Search, X, Check } from 'lucide-react';

interface Option {
  id: string | number;
  name: string;
}

interface MultiSelectProps {
  options: Option[];
  selectedValues: (string | number)[];
  onChange: (values: (string | number)[]) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  maxDisplayItems?: number;
  className?: string;
  selectAllLabel?: string;
}

export const MultiSelect: React.FC<MultiSelectProps> = ({
  options,
  selectedValues,
  onChange,
  placeholder = "Select items...",
  searchPlaceholder = "Search...",
  maxDisplayItems = 3,
  className = "",
  selectAllLabel = "Select All"
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  const filteredOptions = options.filter(option =>
    option.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    option.id.toString().includes(searchTerm)
  );

  // Limit displayed options to prevent UI glitches with large datasets
  const displayOptions = filteredOptions.slice(0, 100); // Show only first 100 results
  const hasMoreOptions = filteredOptions.length > 100;

  const selectedOptions = options.filter(option => 
    selectedValues.includes(option.id)
  );

  const handleSelect = (optionId: string | number) => {
    if (selectedValues.includes(optionId)) {
      onChange(selectedValues.filter(id => id !== optionId));
    } else {
      onChange([...selectedValues, optionId]);
    }
  };

  const handleSelectAll = () => {
    const filteredIds = displayOptions.map(option => option.id);
    const newSelectedValues = [...new Set([...selectedValues, ...filteredIds])];
    onChange(newSelectedValues);
  };

  const handleClearAll = () => {
    const filteredIds = displayOptions.map(option => option.id);
    const newSelectedValues = selectedValues.filter(id => !filteredIds.includes(id));
    onChange(newSelectedValues);
  };

  const handleSelectAllToggle = () => {
    if (allFilteredSelected) {
      // If all are selected, unchecking "Select All" should clear all filtered items
      handleClearAll();
    } else {
      // If not all are selected, checking "Select All" should select all filtered options
      handleSelectAll();
    }
  };

  const handleRemove = (optionId: string | number) => {
    onChange(selectedValues.filter(id => id !== optionId));
  };

  const clearAll = () => {
    onChange([]);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const getDisplayText = () => {
    if (selectedOptions.length === 0) {
      return placeholder;
    }
    if (selectedOptions.length === 1) {
      return selectedOptions[0].name;
    }
    if (selectedOptions.length <= maxDisplayItems) {
      return selectedOptions.map(option => option.name).join(', ');
    }
    // If all options are selected, show the custom label or "All Items"
    if (selectedOptions.length === options.length) {
      return selectAllLabel === "Select All" ? "All Items" : selectAllLabel;
    }
    // When many items are selected but not all, show a summary
    return `${selectedOptions.length} selected`;
  };

  // Debug logging
  console.log(`🔍 MultiSelect ${placeholder}:`, {
    optionsCount: options.length,
    selectedCount: selectedValues.length,
    selectedValues: selectedValues,
    displayText: getDisplayText()
  });

  // Check if all filtered options are selected
  const allFilteredSelected = displayOptions.length > 0 && 
    displayOptions.every(option => selectedValues.includes(option.id));
  
  // Check if some filtered options are selected
  const someFilteredSelected = displayOptions.some(option => selectedValues.includes(option.id));

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-4 py-3 text-left bg-white border border-gray-300 rounded-lg hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-colors duration-200"
      >
        <div className="flex items-center justify-between">
          <span className={`block truncate ${selectedOptions.length === 0 ? 'text-gray-500' : 'text-gray-900'}`}>
            {getDisplayText()}
          </span>
          <ChevronDown className={`h-5 w-5 text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
        </div>
      </button>

      {isOpen && (
        <div className="absolute z-50 w-full mt-2 bg-white border border-gray-300 rounded-lg shadow-lg max-h-[500px] overflow-hidden">
          <div className="p-3 border-b border-gray-200">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder={searchPlaceholder}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                autoFocus
              />
            </div>
          </div>
          
          {/* Select All / Clear All for filtered options */}
          {displayOptions.length > 0 && (
            <div className="px-3 py-2 border-b border-gray-200 bg-gray-50">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={handleSelectAllToggle}
                  className="flex items-center text-sm text-blue-600 hover:text-blue-800 transition-colors duration-150"
                >
                  <div className={`w-4 h-4 border-2 rounded mr-2 flex items-center justify-center ${
                    allFilteredSelected 
                      ? 'bg-blue-600 border-blue-600' 
                      : someFilteredSelected 
                        ? 'bg-blue-200 border-blue-600' 
                        : 'border-gray-300'
                  }`}>
                    {allFilteredSelected && <Check className="h-3 w-3 text-white" />}
                    {someFilteredSelected && !allFilteredSelected && <div className="w-2 h-2 bg-blue-600 rounded"></div>}
                  </div>
                  {selectAllLabel}
                </button>
                {someFilteredSelected && (
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="text-sm text-orange-600 hover:text-orange-800 transition-colors duration-150 font-medium"
                  >
                    Clear All
                  </button>
                )}
              </div>
            </div>
          )}
          
          <div className="max-h-80 overflow-y-auto">
            {displayOptions.length > 0 ? (
              <>
                {displayOptions.map((option) => (
                  <button
                    key={option.id}
                    onClick={() => handleSelect(option.id)}
                    className={`w-full text-left px-4 py-4 hover:bg-orange-50 transition-colors duration-150 border-b border-gray-100 last:border-b-0 ${
                      selectedValues.includes(option.id) ? 'bg-orange-50 text-orange-700' : 'text-gray-900'
                    }`}
                  >
                    <div className="flex items-center">
                      <div className={`w-4 h-4 border-2 rounded mr-3 flex items-center justify-center ${
                        selectedValues.includes(option.id) 
                          ? 'bg-orange-600 border-orange-600' 
                          : 'border-gray-300'
                      }`}>
                        {selectedValues.includes(option.id) && <Check className="h-3 w-3 text-white" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm truncate">{option.name}</div>
                      </div>
                    </div>
                  </button>
                ))}
                {hasMoreOptions && (
                  <div className="px-4 py-3 text-center text-gray-500 bg-gray-50 border-t">
                    <div className="text-xs">
                      Showing first 100 of {filteredOptions.length} results
                    </div>
                    <div className="text-xs mt-1 text-gray-400">
                      Use search to filter results
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="px-4 py-6 text-center text-gray-500">
                No options found matching "{searchTerm}"
              </div>
            )}
          </div>
          
          {selectedOptions.length > 0 && (
            <div className="p-3 border-t border-gray-200 bg-gray-50">
              <div className="text-xs text-gray-600 mb-2">
                Selected ({selectedOptions.length}):
              </div>
              <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
                {selectedOptions.slice(0, 10).map((option) => (
                  <span
                    key={option.id}
                    className="inline-flex items-center px-2 py-1 bg-orange-100 text-orange-800 text-xs rounded-md"
                  >
                    <span className="mr-1 truncate max-w-[120px]">{option.name}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemove(option.id);
                      }}
                      className="text-orange-600 hover:text-orange-800 transition-colors duration-150"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
                {selectedOptions.length > 10 && (
                  <span className="inline-flex items-center px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-md">
                    +{selectedOptions.length - 10} more
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  clearAll();
                }}
                className="mt-2 text-xs text-orange-600 hover:text-orange-800 transition-colors duration-150"
              >
                Clear All ({selectedOptions.length})
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}; 