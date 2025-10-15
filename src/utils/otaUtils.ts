import { otas } from '../data/otas';

/**
 * Get OTA name from channel ID
 * @param channelId - The channel ID (can be string or number)
 * @returns The OTA name or the original channel ID if not found
 */
export const getOTAName = (channelId: string | number): string => {
  // Convert to number for comparison
  const numericId = typeof channelId === 'string' ? parseInt(channelId, 10) : channelId;
  
  // Find the OTA by ID
  const ota = otas.find(ota => ota.id === numericId);
  
  // Return the OTA name if found, otherwise return the original channel ID
  return ota ? ota.name : String(channelId);
};

/**
 * Get OTA name with fallback display
 * @param channelId - The channel ID
 * @returns Object with name and display text
 */
export const getOTADisplay = (channelId: string | number) => {
  const otaName = getOTAName(channelId);
  const isFound = otas.some(ota => ota.id === (typeof channelId === 'string' ? parseInt(channelId, 10) : channelId));
  
  return {
    name: otaName,
    displayText: isFound ? otaName : `${channelId} (Unknown)`,
    isKnown: isFound
  };
}; 