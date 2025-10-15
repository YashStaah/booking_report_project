interface PerformanceMetric {
  endpoint: string;
  startTime: number;
  endTime?: number;
  duration?: number;
  success: boolean;
  error?: string;
  timestamp: Date;
}

class PerformanceMonitor {
  private metrics: PerformanceMetric[] = [];
  private isEnabled: boolean = true;

  constructor() {
    // Only enable in development mode
    this.isEnabled = import.meta.env?.DEV || false;
    
    if (this.isEnabled) {
      this.setupConsoleLogging();
    }
  }

  private setupConsoleLogging() {
    // Log performance summary every 30 seconds
    setInterval(() => {
      this.logPerformanceSummary();
    }, 30000);
  }

  startRequest(endpoint: string): string {
    if (!this.isEnabled) return '';

    const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const metric: PerformanceMetric = {
      endpoint,
      startTime: performance.now(),
      success: false,
      timestamp: new Date()
    };

    this.metrics.push(metric);
    
    if (this.isEnabled) {
      console.log(`🚀 API Request Started: ${endpoint} [${requestId}]`);
    }

    return requestId;
  }

  endRequest(requestId: string, success: boolean, error?: string) {
    if (!this.isEnabled) return;

    const metric = this.metrics.find(m => 
      m.endpoint && m.startTime && !m.endTime
    );

    if (metric) {
      metric.endTime = performance.now();
      metric.duration = metric.endTime - metric.startTime;
      metric.success = success;
      metric.error = error;

      if (this.isEnabled) {
        const status = success ? '✅' : '❌';
        const duration = metric.duration.toFixed(2);
        console.log(`${status} API Request Completed: ${metric.endpoint} [${duration}ms]`);
        
        if (!success && error) {
          console.error(`   Error: ${error}`);
        }
      }
    }
  }

  getPerformanceSummary() {
    if (this.metrics.length === 0) {
      return { message: 'No performance data available' };
    }

    const successfulRequests = this.metrics.filter(m => m.success);
    const failedRequests = this.metrics.filter(m => !m.success);
    
    const totalDuration = this.metrics
      .filter(m => m.duration)
      .reduce((sum, m) => sum + (m.duration || 0), 0);
    
    const avgDuration = successfulRequests.length > 0 
      ? totalDuration / successfulRequests.length 
      : 0;

    const slowRequests = this.metrics
      .filter(m => m.duration && m.duration > 1000) // Requests taking more than 1 second
      .sort((a, b) => (b.duration || 0) - (a.duration || 0))
      .slice(0, 5);

    return {
      totalRequests: this.metrics.length,
      successfulRequests: successfulRequests.length,
      failedRequests: failedRequests.length,
      successRate: `${((successfulRequests.length / this.metrics.length) * 100).toFixed(1)}%`,
      averageDuration: `${avgDuration.toFixed(2)}ms`,
      slowRequests: slowRequests.map(m => ({
        endpoint: m.endpoint,
        duration: `${m.duration?.toFixed(2)}ms`,
        timestamp: m.timestamp.toISOString()
      })),
      recentErrors: failedRequests
        .slice(-5)
        .map(m => ({
          endpoint: m.endpoint,
          error: m.error,
          timestamp: m.timestamp.toISOString()
        }))
    };
  }

  logPerformanceSummary() {
    if (!this.isEnabled) return;

    const summary = this.getPerformanceSummary();
    
    console.group('📊 Performance Summary (Last 30s)');
    console.log(`Total Requests: ${summary.totalRequests}`);
    console.log(`Success Rate: ${summary.successRate}`);
    console.log(`Average Duration: ${summary.averageDuration}`);
    
    if ('slowRequests' in summary && summary.slowRequests && summary.slowRequests.length > 0) {
      console.group('🐌 Slow Requests (>1s)');
      summary.slowRequests.forEach(req => {
        console.log(`${req.endpoint}: ${req.duration}`);
      });
      console.groupEnd();
    }
    
    if ('recentErrors' in summary && summary.recentErrors && summary.recentErrors.length > 0) {
      console.group('❌ Recent Errors');
      summary.recentErrors.forEach(err => {
        console.log(`${err.endpoint}: ${err.error}`);
      });
      console.groupEnd();
    }
    
    console.groupEnd();
  }

  clearMetrics() {
    this.metrics = [];
    if (this.isEnabled) {
      console.log('🧹 Performance metrics cleared');
    }
  }

  enable() {
    this.isEnabled = true;
    console.log('📊 Performance monitoring enabled');
  }

  disable() {
    this.isEnabled = false;
    console.log('📊 Performance monitoring disabled');
  }

  // Method to get metrics for external analysis
  getMetrics() {
    return [...this.metrics];
  }

  // Method to export metrics as JSON
  exportMetrics() {
    return JSON.stringify(this.metrics, null, 2);
  }
}

// Create a singleton instance
export const performanceMonitor = new PerformanceMonitor();

// Export individual methods for convenience
export const startRequest = (endpoint: string) => performanceMonitor.startRequest(endpoint);
export const endRequest = (requestId: string, success: boolean, error?: string) => 
  performanceMonitor.endRequest(requestId, success, error);
export const getPerformanceSummary = () => performanceMonitor.getPerformanceSummary();
export const clearMetrics = () => performanceMonitor.clearMetrics();
export const enableMonitoring = () => performanceMonitor.enable();
export const disableMonitoring = () => performanceMonitor.disable(); 