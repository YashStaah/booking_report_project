// Exchange Rate API Service
// Uses free exchange rate API to get historical rates

export interface ExchangeRateResponse {
  success: boolean;
  timestamp: number;
  base: string;
  date: string;
  rates: Record<string, number>;
}

export interface HistoricalRateResponse {
  success: boolean;
  historical: boolean;
  date: string;
  timestamp: number;
  base: string;
  rates: Record<string, number>;
}

class ExchangeRateService {
  private baseUrl = 'https://api.exchangerate-api.com/v4/latest';
  private historicalUrl = 'https://api.exchangerate-api.com/v4/latest';

  // Cache for exchange rates to avoid repeated API calls
  private rateCache: Map<string, Record<string, number>> = new Map();

  // Get current exchange rates
  async getCurrentRates(baseCurrency: string = 'USD'): Promise<Record<string, number>> {
    const cacheKey = `current_${baseCurrency}`;
    
    if (this.rateCache.has(cacheKey)) {
      return this.rateCache.get(cacheKey)!;
    }

    try {
      const response = await fetch(`${this.baseUrl}/${baseCurrency}`);
      const data: ExchangeRateResponse = await response.json();
      
      if (data.success) {
        this.rateCache.set(cacheKey, data.rates);
        return data.rates;
      } else {
        throw new Error('Failed to fetch exchange rates');
      }
    } catch (error) {
      console.error('Error fetching current exchange rates:', error);
      // Fallback to approximate rates if API fails
      return this.getFallbackRates();
    }
  }

  // Get historical exchange rates for a specific date
  async getHistoricalRates(date: string, baseCurrency: string = 'USD'): Promise<Record<string, number>> {
    const cacheKey = `historical_${date}_${baseCurrency}`;
    
    if (this.rateCache.has(cacheKey)) {
      return this.rateCache.get(cacheKey)!;
    }

    try {
      const response = await fetch(`${this.baseUrl}/${baseCurrency}?date=${date}`);
      const data: HistoricalRateResponse = await response.json();
      
      if (data.success) {
        this.rateCache.set(cacheKey, data.rates);
        return data.rates;
      } else {
        throw new Error('Failed to fetch historical exchange rates');
      }
    } catch (error) {
      console.error('Error fetching historical exchange rates:', error);
      // Fallback to current rates if historical API fails
      return this.getCurrentRates(baseCurrency);
    }
  }

  // Get average exchange rates for a date range
  async getAverageRatesForDateRange(fromDate: string, toDate: string, baseCurrency: string = 'USD'): Promise<Record<string, number>> {
    const cacheKey = `average_${fromDate}_${toDate}_${baseCurrency}`;
    
    if (this.rateCache.has(cacheKey)) {
      return this.rateCache.get(cacheKey)!;
    }

    try {
      // For date ranges, we'll use the middle date or current rates
      const fromDateObj = new Date(fromDate);
      const toDateObj = new Date(toDate);
      const middleDate = new Date((fromDateObj.getTime() + toDateObj.getTime()) / 2);
      const middleDateStr = middleDate.toISOString().split('T')[0];
      
      const rates = await this.getHistoricalRates(middleDateStr, baseCurrency);
      this.rateCache.set(cacheKey, rates);
      return rates;
    } catch (error) {
      console.error('Error fetching average exchange rates:', error);
      return this.getCurrentRates(baseCurrency);
    }
  }

  // Fallback rates if API fails - Comprehensive world currency support
  private getFallbackRates(): Record<string, number> {
    return {
      'USD': 1.0,
      'AED': 0.272277,
      'AFN': 0.013842,
      'ALL': 0.010924,
      'AMD': 0.002539,
      'ANG': 0.555556,
      'AOA': 0.001093,
      'ARS': 0.000939,
      'AUD': 0.6317,
      'AWG': 0.555556,
      'AZN': 0.578338,
      'BAM': 0.554896,
      'BBD': 0.495433,
      'BDT': 0.008233,
      'BGN': 0.554884,
      'BHD': 2.65312,
      'BIF': 0.000338,
      'BND': 0.751728,
      'BOB': 0.14476,
      'BRL': 0.172405,
      'BSD': 1.000378,
      'BTN': 0.01151,
      'BWP': 0.073571,
      'BYN': 0.305665,
      'BZD': 0.498002,
      'CAD': 0.696064,
      'CDF': 0.000348,
      'CHF': 1.138025,
      'CLP': 0.001078,
      'CNY': 0.138231,
      'COP': 0.000244,
      'CRC': 0.001978,
      'CUP': 0.037736,
      'CZK': 0.043437,
      'DJF': 0.005618,
      'DKK': 0.145308,
      'DOP': 0.015991,
      'DZD': 0.007504,
      'EGP': 0.019751,
      'ERN': 0.066667,
      'ETB': 0.007651,
      'EUR': 1.08377,
      'FJD': 0.435986,
      'GBP': 1.291681,
      'GEL': 0.360365,
      'GHS': 0.064533,
      'GIP': 1.291508,
      'GMD': 0.013986,
      'GNF': 0.000116,
      'GTQ': 0.129691,
      'GYD': 0.004781,
      'HKD': 0.128716,
      'HNL': 0.039119,
      'HRK': 0.143875,
      'HTG': 0.007619,
      'HUF': 0.002721,
      'IDR': 6.1120024e-05,
      'ILS': 0.276171,
      'INR': 0.011466,
      'IQD': 0.000764,
      'IRR': 2.3752969e-05,
      'ISK': 0.007369,
      'JMD': 0.006381,
      'JOD': 1.409641,
      'JPY': 0.006767,
      'KES': 0.007737,
      'KGS': 0.011435,
      'KHR': 0.00025,
      'KMF': 0.002198,
      'KPW': 0.001111,
      'KRW': 0.000688,
      'KWD': 3.24612,
      'KYD': 1.200415,
      'KZT': 0.002038,
      'LAK': 4.620046e-05,
      'LBP': 1.1164266e-05,
      'LKR': 0.003386,
      'LRD': 0.005002,
      'LSL': 0.055187,
      'LVL': 1.653194,
      'LYD': 0.207239,
      'MAD': 0.102873,
      'MGA': 0.000214,
      'MKD': 0.017619,
      'MMK': 0.000476,
      'MNT': 0.000288,
      'MOP': 0.124975,
      'MRO': 0.002801,
      'MUR': 0.022123,
      'MVR': 0.064893,
      'MWK': 0.000577,
      'MXN': 0.049343,
      'MYR': 0.226372,
      'MZN': 0.01565,
      'NAD': 0.055187,
      'NGN': 0.000661,
      'NIO': 0.027181,
      'NOK': 0.09234,
      'NPR': 0.007194,
      'NZD': 0.572754,
      'OMR': 2.597477,
      'PAB': 1.000336,
      'PEN': 0.273787,
      'PGK': 0.244992,
      'PHP': 0.017429,
      'PKR': 0.003573,
      'PLN': 0.259654,
      'PYG': 0.000126,
      'QAR': 0.274373,
      'RON': 0.217855,
      'RSD': 0.009257,
      'RUB': 0.010948,
      'RWF': 0.000713,
      'SAR': 0.26667,
      'SBD': 0.1189,
      'SCR': 0.066975,
      'SDG': 0.00167,
      'SEK': 0.099164,
      'SHP': 1.272519,
      'SLL': 4.7688296e-05,
      'SOS': 0.00175,
      'SRD': 0.028169,
      'STD': 4.8313891e-05,
      'SYP': 7.6911756e-05,
      'SZL': 0.054919,
      'THB': 0.029756,
      'TJS': 0.091703,
      'TMT': 0.285691,
      'TND': 0.324201,
      'TOP': 0.4189,
      'TRY': 0.027373,
      'TTD': 0.14718,
      'TWD': 0.03042,
      'TZS': 0.000384,
      'UAH': 0.02427,
      'UGX': 0.000273,
      'UYU': 0.023475,
      'UZS': 7.7431864e-05,
      'VEF': 2.76048e-07,
      'VND': 3.917344e-05,
      'VUV': 0.008163,
      'WST': 0.356201,
      'XAF': 0.001655,
      'XCD': 0.370021,
      'XOF': 0.001655,
      'XPF': 0.0091,
      'YER': 0.004052,
      'ZAR': 0.054651,
      'ZMW': 0.03513,
    };
  }

  // Convert amount from one currency to USD
  async convertToUSD(amount: number, fromCurrency: string, date?: string): Promise<number> {
    if (fromCurrency === 'USD') {
      return amount;
    }

    try {
      let rates: Record<string, number>;
      
      if (date) {
        rates = await this.getHistoricalRates(date, 'USD');
      } else {
        rates = await this.getCurrentRates('USD');
      }

      // Get the rate for the fromCurrency to USD
      const rate = rates[fromCurrency];
      if (rate && rate !== 1.0) { // Check if rate exists and is not default 1.0
        return amount * rate;
      } else {
        // Fallback to approximate rate
        const fallbackRates = this.getFallbackRates();
        const fallbackRate = fallbackRates[fromCurrency];
        if (fallbackRate && fallbackRate !== 1.0) {
          console.log(`Using fallback rate for ${fromCurrency}: ${fallbackRate}`);
          return amount * fallbackRate;
        } else {
          console.warn(`No exchange rate found for ${fromCurrency}, using 1.0 as fallback`);
          return amount; // Return original amount if no rate found
        }
      }
    } catch (error) {
      console.error('Error converting currency:', error);
      // Fallback to approximate rate
      const fallbackRates = this.getFallbackRates();
      const fallbackRate = fallbackRates[fromCurrency];
      if (fallbackRate && fallbackRate !== 1.0) {
        return amount * fallbackRate;
      } else {
        console.warn(`No fallback rate found for ${fromCurrency}, using 1.0 as fallback`);
        return amount; // Return original amount if no rate found
      }
    }
  }

  // Clear cache (useful for testing or when rates become stale)
  clearCache(): void {
    this.rateCache.clear();
  }
}

export const exchangeRateService = new ExchangeRateService(); 