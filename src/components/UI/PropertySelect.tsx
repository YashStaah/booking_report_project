import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { ChevronDown, Search, CheckSquare, Square, X } from 'lucide-react';
import { Property } from '../../types/api';

interface PropertySelectProps {
  properties: Property[];
  value: string | string[];
  onChange: (propertyId: string | string[]) => void;
  placeholder?: string;
  multiple?: boolean;
  showSelectAll?: boolean;
  groupMode?: boolean;
  groupName?: string;
}

// Virtual scrolling constants
const ITEM_HEIGHT = 48; // Height of each property item
const VISIBLE_ITEMS = 15; // Number of items visible at once
const BUFFER_ITEMS = 5; // Extra items to render for smooth scrolling

export const PropertySelect: React.FC<PropertySelectProps> = ({
  properties,
  value,
  onChange,
  placeholder = "Select a property...",
  multiple = false,
  showSelectAll = false,
  groupMode = false,
  groupName = ""
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [scrollTop, setScrollTop] = useState(0);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Add safety check for properties array
  const safeProperties = properties || [];
  const hasProperties = safeProperties.length > 0;

  // Function to extract base property ID (remove _1, _2, etc. suffixes)
  const getBasePropertyId = useCallback((propertyId: string): string => {
    // Remove suffix like _1, _2, _3, etc. from property ID
    return propertyId.replace(/_\d+$/, '');
  }, []);

  // Deduplicate properties by base ID - keep only the first occurrence of each base ID
  const deduplicatedProperties = useMemo(() => {
    if (!hasProperties) return [];
    
    const seen = new Set<string>();
    const deduplicated: Property[] = [];
    
    for (const property of safeProperties) {
      const baseId = getBasePropertyId(property.id);
      if (!seen.has(baseId)) {
        seen.add(baseId);
        // Use the base ID as the property ID for display
        deduplicated.push({
          ...property,
          id: baseId,
          name: property.name.replace(/_\d+$/, '') // Also clean the name
        });
      }
    }
    
    console.log(`📊 PropertySelect: Deduplicated ${safeProperties.length} properties to ${deduplicated.length} unique base properties`);
    return deduplicated;
  }, [safeProperties, hasProperties, getBasePropertyId]);

  // Debounce search term to improve performance
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Memoize selected properties to prevent unnecessary recalculations
  const selectedProperties = useMemo(() => {
    if (!hasProperties) return [];
    return multiple 
      ? deduplicatedProperties.filter(p => Array.isArray(value) ? value.includes(p.id) : false)
      : deduplicatedProperties.filter(p => p.id === value);
  }, [deduplicatedProperties, value, multiple, hasProperties]);
  
  // Memoize filtered properties with debounced search
  const filteredProperties = useMemo(() => {
    if (!hasProperties) return [];
    if (!debouncedSearchTerm.trim()) {
      return deduplicatedProperties;
    }
    const lowerSearchTerm = debouncedSearchTerm.toLowerCase();
    const filtered = deduplicatedProperties.filter(property =>
      property.name.toLowerCase().includes(lowerSearchTerm) ||
      property.id.toLowerCase().includes(lowerSearchTerm)
    );
    return filtered;
  }, [deduplicatedProperties, debouncedSearchTerm, hasProperties]);

  // Virtual scrolling calculations
  const totalHeight = filteredProperties.length * ITEM_HEIGHT;
  const startIndex = Math.max(0, Math.floor(scrollTop / ITEM_HEIGHT) - BUFFER_ITEMS);
  const endIndex = Math.min(
    filteredProperties.length,
    Math.ceil((scrollTop + (VISIBLE_ITEMS * ITEM_HEIGHT)) / ITEM_HEIGHT) + BUFFER_ITEMS
  );
  
  const visibleProperties = filteredProperties.slice(startIndex, endIndex);
  const offsetY = startIndex * ITEM_HEIGHT;

  // Handle scroll event
  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  // Reset search when properties change (e.g., when switching groups)
  useEffect(() => {
    setSearchTerm('');
    setDebouncedSearchTerm('');
    setIsModalOpen(false);
    setScrollTop(0);
  }, [hasProperties]);

  // Keyboard handler
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsModalOpen(false);
        setSearchTerm('');
        setDebouncedSearchTerm('');
        setScrollTop(0);
      }
    };

    if (isModalOpen) {
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [isModalOpen]);

  const handleSelect = useCallback((propertyId: string) => {
    if (multiple) {
      const currentValues = Array.isArray(value) ? value : [];
      if (currentValues.includes(propertyId)) {
        onChange(currentValues.filter(id => id !== propertyId));
      } else {
        onChange([...currentValues, propertyId]);
      }
    } else {
      onChange(propertyId);
      setIsModalOpen(false);
      setSearchTerm('');
      setDebouncedSearchTerm('');
      setScrollTop(0);
    }
  }, [multiple, value, onChange]);

  const handleSelectAll = useCallback(() => {
    if (multiple) {
      const currentValues = Array.isArray(value) ? value : [];
      if (currentValues.length === deduplicatedProperties.length) {
        onChange([]);
      } else {
        onChange(deduplicatedProperties.map(p => p.id));
      }
    } else {
      if (value === "ALL") {
        onChange("");
      } else {
        onChange("ALL");
      }
    }
    setSearchTerm('');
    setDebouncedSearchTerm('');
  }, [multiple, value, onChange, deduplicatedProperties]);

  const handleApply = useCallback(() => {
    setIsModalOpen(false);
    setSearchTerm('');
    setDebouncedSearchTerm('');
    setScrollTop(0);
  }, []);

  const handleCancel = useCallback(() => {
    setIsModalOpen(false);
    setSearchTerm('');
    setDebouncedSearchTerm('');
    setScrollTop(0);
  }, []);

  const isSelected = useCallback((propertyId: string) => {
    return multiple 
      ? Array.isArray(value) && value.includes(propertyId)
      : value === propertyId;
  }, [multiple, value]);

  const getSelectAllText = useCallback(() => {
    if (groupMode && groupName) {
      return `Select All ${groupName} Properties`;
    }
    return "Select All Properties";
  }, [groupMode, groupName]);

  const getDisplayValue = useCallback(() => {
    if (!multiple && value === "ALL") {
      if (groupMode && groupName) {
        return `All ${groupName} Properties`;
      }
      return "All Properties";
    }
    
    if (selectedProperties.length === 0) {
      return placeholder;
    }
    
    if (multiple) {
      if (selectedProperties.length === 1) {
        const selected = selectedProperties[0];
        return `${selected.id} - ${selected.name}`;
      }
      if (selectedProperties.length === deduplicatedProperties.length) {
        return "All Properties";
      }
      return `${selectedProperties.length} Properties`;
    }
    
    const selected = selectedProperties[0];
    return `${selected.id} - ${selected.name}`;
  }, [multiple, value, selectedProperties, placeholder, groupMode, groupName, deduplicatedProperties.length]);

  // Show all filtered properties
  const displayProperties = useMemo(() => {
    return filteredProperties;
  }, [filteredProperties]);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsModalOpen(true)}
        className="w-full px-1 py-1 text-left bg-white border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-transparent transition-all duration-200 flex items-center justify-between hover:border-gray-400 text-xs"
        disabled={!hasProperties}
      >
        <div className="flex items-center space-x-1 min-w-0 flex-1">
          <span className="truncate text-xs font-medium text-gray-900">
            {!hasProperties ? 'No properties available' : getDisplayValue()}
          </span>
          {multiple && selectedProperties.length > 0 && (
            <span className="inline-flex items-center px-1 py-0.5 rounded-full text-[10px] font-medium bg-blue-100 text-blue-800 flex-shrink-0">
              {selectedProperties.length}
            </span>
          )}
        </div>
        <ChevronDown className="h-3 w-3 text-gray-400 flex-shrink-0" />
      </button>

      {/* Modal */}
      {isModalOpen && hasProperties && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black bg-opacity-50" onClick={() => setIsModalOpen(false)}>
          <div className="bg-white border border-gray-300 rounded-lg shadow-xl overflow-hidden w-full max-w-2xl max-h-[80vh] mx-4" onClick={(e) => e.stopPropagation()}>
            {/* Modal Header */}
            <div className="p-3 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
              <h3 className="text-lg font-medium text-gray-900">Select Properties</h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Search */}
            <div className="p-3 border-b border-gray-200">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search properties... (type to search all 28k+ properties)"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                  autoFocus
                />
              </div>
              <div className="mt-2 text-xs text-gray-500">
                {searchTerm ? (
                  <>
                    Showing {filteredProperties.length} of {safeProperties.length} properties
                  </>
                ) : (
                  <>
                    Showing all {safeProperties.length} properties
                  </>
                )}
              </div>
            </div>

            {/* Select All Option */}
            {showSelectAll && (
              <div className="p-3 border-b border-gray-200 bg-gray-50">
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="w-full text-left hover:bg-blue-50 transition-colors flex items-center space-x-3 py-2"
                >
                  <div className="flex items-center">
                    {multiple ? (
                      Array.isArray(value) && value.length === deduplicatedProperties.length ? (
                        <CheckSquare className="h-4 w-4 text-blue-600" />
                      ) : (
                        <Square className="h-4 w-4 text-gray-400" />
                      )
                    ) : (
                      value === "ALL" ? (
                        <CheckSquare className="h-4 w-4 text-blue-600" />
                      ) : (
                        <Square className="h-4 w-4 text-gray-400" />
                      )
                    )}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-blue-600">
                      {getSelectAllText()}
                    </div>
                    <div className="text-xs text-gray-500">
                      ({safeProperties.length} total)
                    </div>
                  </div>
                </button>
              </div>
            )}

            {/* Property Options */}
            <div 
              ref={scrollContainerRef}
              className="max-h-64 overflow-y-auto"
              onScroll={handleScroll}
            >
              {filteredProperties.length === 0 ? (
                <div className="p-4 text-center text-gray-500">
                  <div className="text-sm">No properties found</div>
                  {searchTerm && (
                    <div className="text-xs mt-1">Try a different search term</div>
                  )}
                </div>
              ) : (
                <div style={{ height: `${totalHeight}px`, position: 'relative' }}>
                  <div style={{ transform: `translateY(${offsetY}px)` }}>
                    {visibleProperties.map((property) => (
                      <button
                        key={property.id}
                        type="button"
                        onClick={() => handleSelect(property.id)}
                        className={`w-full px-3 py-2 text-left hover:bg-blue-50 transition-colors flex items-center space-x-3 ${
                          isSelected(property.id) ? 'bg-blue-50 border-r-2 border-blue-500' : ''
                        }`}
                        style={{ height: `${ITEM_HEIGHT}px` }}
                      >
                        <div className="flex items-center">
                          {isSelected(property.id) ? (
                            <CheckSquare className="h-4 w-4 text-blue-600" />
                          ) : (
                            <Square className="h-4 w-4 text-gray-400" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2">
                            <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-gray-100 text-gray-800 min-w-0 flex-shrink-0">
                              {property.id}
                            </span>
                            <span className="text-sm text-gray-900 truncate">
                              {property.name}
                            </span>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="bg-gray-50 p-3 flex justify-end space-x-3 border-t border-gray-200">
              <button
                type="button"
                onClick={handleCancel}
                className="px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApply}
                className="px-3 py-1.5 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};