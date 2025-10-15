import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { ChevronDown, Search, CheckSquare, Square, X } from 'lucide-react';
import { OTA, otas } from '../../data/otas';

interface OTASelectProps {
  value: number[];
  onChange: (otaIds: number[]) => void;
  placeholder?: string;
  showSelectAll?: boolean;
}

export const OTASelect: React.FC<OTASelectProps> = ({
  value,
  onChange,
  placeholder = "Select OTA channels...",
  showSelectAll = true
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const selectedOTAs = useMemo(() => {
    return otas.filter((ota: OTA) => value.includes(ota.id));
  }, [value, otas]);
  
  const filteredOTAs = useMemo(() => {
    if (!searchTerm.trim()) return otas;
    const lowerSearchTerm = searchTerm.toLowerCase();
    return otas.filter((ota: OTA) =>
      ota.name.toLowerCase().includes(lowerSearchTerm) ||
      ota.id.toString().includes(lowerSearchTerm)
    );
  }, [searchTerm, otas]);

  // Keyboard and click outside handlers
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsModalOpen(false);
        setSearchTerm('');
      }
    };

    if (isModalOpen) {
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [isModalOpen]);

  const handleSelect = useCallback((otaId: number) => {
    if (value.includes(otaId)) {
      onChange(value.filter(id => id !== otaId));
    } else {
      onChange([...value, otaId]);
    }
  }, [value, onChange]);

  const handleSelectAll = useCallback(() => {
    if (value.length === otas.length) {
      onChange([]);
    } else {
      onChange(otas.map((ota: OTA) => ota.id));
    }
    setSearchTerm('');
  }, [value, onChange, otas]);

  const handleApply = useCallback(() => {
    setIsModalOpen(false);
    setSearchTerm('');
  }, []);

  const handleCancel = useCallback(() => {
    setIsModalOpen(false);
    setSearchTerm('');
  }, []);

  const isSelected = useCallback((otaId: number) => {
    return value.includes(otaId);
  }, [value]);

  const getDisplayValue = useCallback(() => {
    if (value.length === 0) {
      return placeholder;
    }
    if (value.length === otas.length) {
      return "All OTA Channels";
    }
    if (value.length === 1) {
      const selectedOTA = otas.find((ota: OTA) => ota.id === value[0]);
      return selectedOTA ? selectedOTA.name : `OTA ${value[0]}`;
    }
    return `${value.length} OTA channels selected`;
  }, [value, placeholder, otas.length]);

  return (
    <div className="relative">
              <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="w-full px-4 py-3 text-left bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-200 flex items-center justify-between hover:border-gray-400"
          disabled={otas.length === 0}
        >
        <div className="flex items-center space-x-2 min-w-0 flex-1">
          <span className="truncate text-sm font-medium text-gray-900">
            {otas.length === 0 ? 'No OTA channels available' : getDisplayValue()}
          </span>
          {value.length > 0 && (
            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800 flex-shrink-0">
              {value.length}
            </span>
          )}
        </div>
        <ChevronDown className="h-4 w-4 text-gray-400 flex-shrink-0" />
      </button>

      {/* Modal */}
      {isModalOpen && otas.length > 0 && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black bg-opacity-50" onClick={() => setIsModalOpen(false)}>
          <div className="bg-white border border-gray-300 rounded-lg shadow-xl overflow-hidden w-full max-w-2xl max-h-[80vh] mx-4" onClick={(e) => e.stopPropagation()}>
            {/* Modal Header */}
            <div className="p-3 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
              <h3 className="text-lg font-medium text-gray-900">Select OTA Channels</h3>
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
                  placeholder="Search OTA channels..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-orange-500 focus:border-transparent text-sm"
                  autoFocus
                />
              </div>
              {searchTerm && (
                <div className="mt-2 text-xs text-gray-500">
                  Showing {filteredOTAs.length} of {otas.length} OTA channels
                </div>
              )}
            </div>

            {/* Select All Option */}
            {showSelectAll && (
              <div className="p-3 border-b border-gray-200 bg-gray-50">
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="w-full text-left hover:bg-orange-50 transition-colors flex items-center space-x-3 py-2"
                >
                  <div className="flex items-center">
                    {value.length === otas.length ? (
                      <CheckSquare className="h-4 w-4 text-orange-600" />
                    ) : (
                      <Square className="h-4 w-4 text-gray-400" />
                    )}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-orange-600">
                      {value.length === otas.length ? 'Deselect All' : 'Select All'} OTA Channels
                    </div>
                    <div className="text-xs text-gray-500">
                      ({otas.length} total)
                    </div>
                  </div>
                </button>
              </div>
            )}

            {/* OTA Options */}
            <div className="max-h-64 overflow-y-auto">
              {filteredOTAs.length === 0 ? (
                <div className="p-4 text-center text-gray-500">
                  <div className="text-sm">No OTA channels found</div>
                  {searchTerm && (
                    <div className="text-xs mt-1">Try a different search term</div>
                  )}
                </div>
              ) : (
                <>
                  {filteredOTAs.map((ota: OTA) => (
                    <button
                      key={ota.id}
                      type="button"
                      onClick={() => handleSelect(ota.id)}
                      className={`w-full px-3 py-2 text-left hover:bg-orange-50 transition-colors flex items-center space-x-3 ${
                        isSelected(ota.id) ? 'bg-orange-50 border-r-2 border-orange-500' : ''
                      }`}
                    >
                      <div className="flex items-center">
                        {isSelected(ota.id) ? (
                          <CheckSquare className="h-4 w-4 text-orange-600" />
                        ) : (
                          <Square className="h-4 w-4 text-gray-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2">
                          <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-gray-100 text-gray-800 min-w-0 flex-shrink-0">
                            {ota.id}
                          </span>
                          <span className="text-sm text-gray-900 truncate">
                            {ota.name}
                          </span>
                        </div>
                      </div>
                    </button>
                  ))}
                </>
              )}
            </div>
            
            {/* Footer */}
            <div className="bg-gray-50 p-3 flex justify-end space-x-3 border-t border-gray-200">
              <button
                type="button"
                onClick={handleCancel}
                className="px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApply}
                className="px-3 py-1.5 text-sm font-medium text-white bg-orange-600 border border-transparent rounded-md hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2"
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