# Existing React + Flask EC2 Setup Documentation

## 🏗️ Current System Architecture

**Project**: Booking Management Dashboard  
**Domain**: https://staahbookingreport.staah.net  
**EC2 Instance**: 20.0.0.250 (Private) / 52.205.221.160 (Public)  
**Deployment Date**: July 28, 2025  
**Version**: 1.0.0

---

## 📋 Table of Contents

1. [System Architecture](#system-architecture)
2. [Current File Structure](#current-file-structure)
3. [Frontend Setup](#frontend-setup)
4. [Backend Setup](#backend-setup)
5. [Apache Configuration](#apache-configuration)
6. [Deployment Process](#deployment-process)
7. [API Integration](#api-integration)
8. [Troubleshooting](#troubleshooting)
9. [Maintenance](#maintenance)

---

## 🏗️ System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    User Browser                              │
│  https://staahbookingreport.staah.net                      │
└─────────────────────┬───────────────────────────────────────┘
                       │ HTTPS (443)
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                    Apache Web Server                        │
│  - Serves React Static Files                               │
│  - Proxies API calls to Flask                              │
└─────────────────────┬───────────────────────────────────────┘
                       │ Proxy (8001)
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                    Flask Backend                            │
│  - API Endpoints                                            │
│  - Database Operations                                      │
└─────────────────────┬───────────────────────────────────────┘
                       │ MongoDB
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                    MongoDB Database                         │
│  - Booking Data                                             │
│  - Analytics Data                                           │
└─────────────────────────────────────────────────────────────┘
```

### **Network Flow**
1. **User Request**: Browser → `https://staahbookingreport.staah.net`
2. **Static Files**: Apache serves React files from `/home/staah/react-frontend/`
3. **API Requests**: Apache proxies to Flask backend on `localhost:8001`
4. **Data Processing**: Flask processes requests and queries MongoDB
5. **Response**: Data flows back through the same path

---

## 📁 Current File Structure

```
EC2 Server (/home/staah/)
├── react-frontend/                    # React Production Build
│   ├── index.html                     # Main HTML file
│   └── assets/                        # Compiled CSS/JS
│       ├── index-DgoTTxOW.js          # React JavaScript
│       └── index-0oHGJ0bt.css         # Tailwind CSS
│
├── staah_report/                      # Flask Backend
│   ├── app.py                         # Main Flask app
│   ├── config.py                      # Configuration
│   ├── requirements.txt               # Python dependencies
│   ├── report.wsgi                    # WSGI config
│   ├── report/                        # Virtual environment
│   │   ├── bin/                       # Python binaries
│   │   ├── lib/                       # Python libraries
│   │   └── pyvenv.cfg                 # Virtual env config
│   ├── dashboard_summary_api.py       # Dashboard API
│   ├── last_10_bookings_api.py        # Bookings API
│   ├── booking_filter_api.py          # Filter API
│   ├── channel_insight_api.py         # Insights API
│   └── global_env_booking_100.py      # Global API
│
└── ssl/                               # SSL Certificates
    ├── common.staah.net.crt           # Certificate
    ├── common.staah.net.key           # Private key
    └── intermediate.crt               # Chain certificate
```

### **📁 Detailed File Structure Explanation**

#### **🎨 React Frontend Directory (`/home/staah/react-frontend/`)**

**Purpose**: Contains the production build of your React application that serves the user interface.

**Why Created**: 
- **Separation of Concerns**: Keeps frontend code separate from backend logic
- **Performance**: Pre-built, optimized files for faster loading
- **Security**: No source code exposed, only compiled assets
- **Scalability**: Can be served by any web server (Apache in your case)

**Files Explained**:

**`index.html`**
- **Purpose**: Entry point HTML file that loads your React application
- **Why Created**: Required by all web applications to bootstrap the React app
- **Contains**: Root div element where React mounts, meta tags, title, and script references

**`assets/` Directory**
- **Purpose**: Contains all compiled and optimized static assets
- **Why Created**: Vite bundles all CSS, JS, and other assets into optimized files

**`index-DgoTTxOW.js`**
- **Purpose**: Main JavaScript bundle containing your entire React application
- **Why Created**: Vite compiles all TypeScript/JavaScript code into a single optimized file
- **Contains**: React components, business logic, API calls, and all application functionality
- **Naming**: Hash in filename enables cache busting when code changes

**`index-0oHGJ0bt.css`**
- **Purpose**: Compiled CSS file containing all styles (Tailwind + custom CSS)
- **Why Created**: Vite processes and optimizes all CSS into a single file
- **Contains**: Tailwind utility classes, custom component styles, and responsive design
- **Naming**: Hash in filename enables cache busting when styles change

---

#### **🐍 Flask Backend Directory (`/home/staah/staah_report/`)**

**Purpose**: Contains the Python Flask application that handles API requests and database operations.

**Why Created**:
- **API Layer**: Provides RESTful endpoints for frontend to consume
- **Database Access**: Handles MongoDB connections and queries
- **Business Logic**: Processes booking data and analytics
- **Security**: Validates requests and manages authentication

**Files Explained**:

**`app.py`**
- **Purpose**: Main Flask application entry point
- **Why Created**: Central file that initializes Flask, registers blueprints, and starts the server
- **Contains**: Flask app configuration, CORS setup, blueprint registration, and server startup

**`config.py`**
- **Purpose**: Configuration settings for the Flask application
- **Why Created**: Centralizes all configuration (database URLs, API keys, environment variables)
- **Contains**: MongoDB connection strings, API configurations, and environment-specific settings

**`requirements.txt`**
- **Purpose**: Lists all Python dependencies needed for the application
- **Why Created**: Ensures consistent environment across development and production
- **Contains**: Flask, PyMongo, datetime, and other required Python packages

**`report.wsgi`**
- **Purpose**: WSGI (Web Server Gateway Interface) configuration file
- **Why Created**: Standard interface between web server and Python application
- **Contains**: WSGI application object that web servers can communicate with

**`report/` Directory (Virtual Environment)**
- **Purpose**: Isolated Python environment with specific package versions
- **Why Created**: Prevents conflicts between project dependencies and system Python packages
- **Contains**:
  - **`bin/`**: Python executable and installed packages
  - **`lib/`**: Python libraries and dependencies
  - **`pyvenv.cfg`**: Virtual environment configuration

**API Files**:

**`dashboard_summary_api.py`**
- **Purpose**: Handles dashboard summary data requests
- **Why Created**: Provides aggregated booking statistics and metrics
- **Contains**: API endpoints for total bookings, revenue, channel performance

**`last_10_bookings_api.py`**
- **Purpose**: Retrieves recent booking transactions
- **Why Created**: Shows latest booking activity for monitoring
- **Contains**: API endpoint that fetches the most recent 10 bookings

**`booking_filter_api.py`**
- **Purpose**: Advanced booking search and filtering
- **Why Created**: Allows complex queries based on date, property, status, etc.
- **Contains**: Filtering logic, pagination, and search functionality

**`channel_insight_api.py`**
- **Purpose**: Channel performance analytics
- **Why Created**: Provides insights into OTA (Online Travel Agency) performance
- **Contains**: Channel-wise booking analysis and performance metrics

**`global_env_booking_100.py`**
- **Purpose**: Global booking data across multiple properties
- **Why Created**: Provides overview of booking activity across the entire system
- **Contains**: Cross-property booking statistics and trends

---

#### **🔒 SSL Certificates Directory (`/home/staah/ssl/`)**

**Purpose**: Contains SSL/TLS certificates for secure HTTPS communication.

**Why Created**:
- **Security**: Encrypts data transmission between browser and server
- **Trust**: Provides browser security indicators (padlock icon)
- **SEO**: HTTPS is preferred by search engines
- **Compliance**: Required for handling sensitive booking data

**Files Explained**:

**`common.staah.net.crt`**
- **Purpose**: SSL certificate file (public key)
- **Why Created**: Proves your domain identity to browsers
- **Contains**: Digital certificate with domain information and public key
- **Usage**: Referenced in Apache configuration for SSL setup

**`common.staah.net.key`**
- **Purpose**: Private key file for SSL certificate
- **Why Created**: Used to decrypt data encrypted with the public key
- **Contains**: Private cryptographic key (must be kept secure)
- **Security**: Should have restricted permissions (600) and never be shared

**`intermediate.crt`**
- **Purpose**: Certificate chain file
- **Why Created**: Links your certificate to a trusted Certificate Authority
- **Contains**: Intermediate certificates that establish trust chain
- **Usage**: Helps browsers verify certificate authenticity

---

### **🔗 How These Components Work Together**

1. **User Request**: Browser makes HTTPS request to `https://staahbookingreport.staah.net`
2. **Apache Web Server**: 
   - Serves React files from `/home/staah/react-frontend/`
   - Proxies API requests to Flask backend
   - Uses SSL certificates from `/home/staah/ssl/`
3. **Flask Backend**: 
   - Receives API requests on port 8001
   - Processes requests using files in `/home/staah/staah_report/`
   - Queries MongoDB database
   - Returns JSON responses
4. **React Frontend**: 
   - Receives data from Flask APIs
   - Updates UI with booking information
   - Provides interactive dashboard experience

### **📊 File Dependencies and Relationships**

```
React Frontend (react-frontend/)
    ↓ (makes API calls)
Apache Web Server
    ↓ (proxies to)
Flask Backend (staah_report/)
    ↓ (queries)
MongoDB Database
    ↓ (returns data)
Flask Backend
    ↓ (JSON response)
Apache Web Server
    ↓ (serves to)
React Frontend
    ↓ (updates UI)
User Browser
```

### **🛠️ Maintenance Considerations**

**React Frontend**:
- **Updates**: Rebuild and redeploy when code changes
- **Caching**: Browser caches assets based on filename hashes
- **Performance**: Optimized for production with minification

**Flask Backend**:
- **Dependencies**: Update `requirements.txt` when adding new packages
- **Virtual Environment**: Always activate before making changes
- **Logs**: Monitor application logs for errors and performance

**SSL Certificates**:
- **Expiration**: Monitor certificate expiration dates
- **Renewal**: Plan for certificate renewal before expiration
- **Security**: Regularly audit certificate permissions and access

---

## 🎨 Frontend Setup

### **Technology Stack**
- **Framework**: React 18.3.1
- **Build Tool**: Vite 5.4.19
- **Styling**: Tailwind CSS 3.4.1
- **Charts**: Recharts 3.1.0
- **Icons**: Lucide React 0.344.0
- **Language**: TypeScript

### **Local Development Environment**
```bash
# Local Development
npm run dev          # Start development server (localhost:5173)
npm run build        # Create production build
npm run preview      # Preview production build
```

### **Key Files & Their Purpose**

#### **📁 Root Configuration Files**
```
final_react_dev/
├── package.json              # Dependencies and scripts
├── vite.config.ts           # Vite build configuration
├── tailwind.config.js       # Tailwind CSS configuration
├── tsconfig.json           # TypeScript configuration
└── index.html              # Entry HTML file
```

#### **📁 Source Code Structure**
```
src/
├── main.tsx                # React app entry point
├── App.tsx                 # Main application component
├── Login.tsx               # Authentication component
├── index.css               # Global styles
│
├── components/             # React components
│   ├── Dashboard/          # Dashboard components
│   │   └── DashboardSummary.tsx
│   ├── Bookings/           # Booking management
│   │   ├── GlobalBookingSummary.tsx
│   │   └── RecentBookings.tsx
│   ├── Filters/            # Data filtering
│   │   └── BookingFilters.tsx
│   ├── Insights/           # Analytics insights
│   │   └── ChannelInsights.tsx
│   ├── Layout/             # UI layout components
│   │   ├── Header.tsx
│   │   └── Sidebar.tsx
│   ├── UI/                 # Reusable UI components
│   │   ├── BookingDetailsModal.tsx
│   │   ├── LoadingSpinner.tsx
│   │   ├── MultiSelect.tsx
│   │   ├── PropertySelect.tsx
│   │   ├── RecordsDetailModal.tsx
│   │   └── StatsCard.tsx
│   └── Visualization/      # Chart components
│       └── VisualizationDashboard.tsx
│
├── services/               # API services
│   ├── api.ts              # Main API service
│   ├── realApi.ts          # Production API calls
│   └── mockApi.ts          # Mock data for development
│
├── types/                  # TypeScript type definitions
│   └── api.ts              # API request/response types
│
└── data/                   # Static data
    ├── otas.ts             # OTA (Online Travel Agency) data
    ├── properties.ts       # Property data
    └── propertyGroups.ts   # Property group data
```

---

## 🐍 Backend Setup

### **Technology Stack**
- **Framework**: Flask (Python)
- **Database**: MongoDB
- **WSGI Server**: Development server (port 8001)
- **Process Manager**: systemd
- **Virtual Environment**: Python venv

### **Backend Structure**
```
/home/staah/staah_report/
├── app.py                          # Main Flask application
├── config.py                       # Configuration settings
├── requirements.txt                # Python dependencies
├── report.wsgi                     # WSGI configuration
│
├── report/                         # Virtual environment
│   ├── bin/                        # Python binaries
│   ├── lib/                        # Python libraries
│   └── pyvenv.cfg                  # Virtual env config
│
├── dashboard_summary_api.py        # Dashboard API endpoints
├── last_10_bookings_api.py         # Recent bookings API
├── booking_filter_api.py           # Booking filter API
├── channel_insight_api.py          # Channel insights API
├── global_env_booking_100.py       # Global booking API
└── channel_insight_using_global_summary.py
```

### **API Endpoints Documentation**

| Endpoint | Method | Purpose | Request Body | Response |
|----------|--------|---------|--------------|----------|
| `/last-10-bookings` | POST | Get recent bookings | `{"property_id": "18814", "type": "cd"}` | Recent booking data |
| `/dashboard-summary` | POST | Get dashboard data | `{"property_id": "18814", "type": "cd"}` | Dashboard metrics |
| `/channel-insight-summary` | POST | Get channel insights | `{"property_ids": ["26136"]}` | Channel performance |
| `/booking-filter` | POST | Filter bookings | `{"property_id": "18814"}` | Filtered booking data |
| `/global-env-booking-100` | POST | Global booking data | `{"filter_type": "cd", "date": "27-07-2025"}` | Global booking stats |

### **Production Deployment**

#### **systemd Service Configuration**
```ini
# /etc/systemd/system/staah_flask.service
[Unit]
Description=Staah Flask Backend
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory=/home/staah/staah_report
Environment=PATH=/home/staah/staah_report/report/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
ExecStart=/home/staah/staah_report/report/bin/python3 /home/staah/staah_report/app.py
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

#### **Service Management Commands**
```bash
# Start service
sudo systemctl start staah_flask

# Enable auto-start
sudo systemctl enable staah_flask

# Check status
sudo systemctl status staah_flask

# View logs
journalctl -u staah_flask -f

# Restart service
sudo systemctl restart staah_flask
```

---

## 🌐 Apache Configuration & Domain Setup

### **🔌 Port 443 Explained**

**Port 443** is the standard port for HTTPS (HTTP Secure) communication.

**Why Port 443?**
- **Standard HTTPS Port**: Browsers automatically use port 443 for HTTPS requests
- **Security**: Encrypts all data transmission between browser and server
- **Trust**: Users see the padlock icon indicating secure connection
- **SEO**: Search engines prefer HTTPS over HTTP
- **Compliance**: Required for handling sensitive booking data

**How It Works:**
```
User Browser → Port 443 (HTTPS) → Apache Server → React App
```

**Port Configuration:**
- **Port 80**: HTTP (unencrypted) - automatically redirects to 443
- **Port 443**: HTTPS (encrypted) - serves your React application
- **Port 8001**: Flask backend (internal communication only)

---

### **🌐 Domain Configuration: `staahbookingreport.staah.net`**

#### **Domain Setup Process**

**1. DNS Configuration**
```
Domain: staahbookingreport.staah.net
Type: A Record
Value: 52.205.221.160 (Your EC2 Public IP)
TTL: 300 seconds
```

**2. Apache Virtual Host Configuration**
```apache
# /etc/apache2/sites-available/staahbookingreport.staah.net-ssl.conf
<VirtualHost *:443>
    # Domain Configuration
    ServerName staahbookingreport.staah.net
    ServerAlias www.staahbookingreport.staah.net
    
    # Document Root - Where React files are served from
    DocumentRoot /home/staah/react-frontend
    
    # React App Configuration
    <Directory /home/staah/react-frontend>
        Options -Indexes +FollowSymLinks
        AllowOverride All
        Require all granted
        DirectoryIndex index.html
        
        # React Router Support - Handles client-side routing
        RewriteEngine On
        RewriteCond %{REQUEST_FILENAME} !-f
        RewriteCond %{REQUEST_FILENAME} !-d
        RewriteRule ^(.*)$ /index.html [QSA,L]
    </Directory>
    
    # API Proxy Configuration - Routes API calls to Flask backend
    ProxyPreserveHost On
    ProxyPass /last-10-bookings http://localhost:8001/last-10-bookings
    ProxyPassReverse /last-10-bookings http://localhost:8001/last-10-bookings
    
    ProxyPass /dashboard-summary http://localhost:8001/dashboard-summary
    ProxyPassReverse /dashboard-summary http://localhost:8001/dashboard-summary
    
    ProxyPass /channel-insight-summary http://localhost:8001/channel-insight-summary
    ProxyPassReverse /channel-insight-summary http://localhost:8001/channel-insight-summary
    
    ProxyPass /booking-filter http://localhost:8001/booking-filter
    ProxyPassReverse /booking-filter http://localhost:8001/booking-filter
    
    ProxyPass /global-env-booking-100 http://localhost:8001/global-env-booking-100
    ProxyPassReverse /global-env-booking-100 http://localhost:8001/global-env-booking-100
    
    # SSL Configuration
    SSLEngine on
    SSLCertificateFile /home/staah/ssl/common.staah.net.crt
    SSLCertificateKeyFile /home/staah/ssl/common.staah.net.key
    SSLCertificateChainFile /home/staah/ssl/intermediate.crt
    
    # Logging
    ErrorLog ${APACHE_LOG_DIR}/staahbookingreport_ssl_error.log
    CustomLog ${APACHE_LOG_DIR}/staahbookingreport_ssl_access.log combined
</VirtualHost>
```

#### **🔧 How Domain Routing Works**

**Step-by-Step Process:**

1. **DNS Resolution**
   ```
   User types: staahbookingreport.staah.net
   DNS lookup: staahbookingreport.staah.net → 52.205.221.160
   ```

2. **HTTPS Request**
   ```
   Browser → Port 443 → Apache Server
   ```

3. **Apache Virtual Host Matching**
   ```
   Apache checks ServerName: staahbookingreport.staah.net
   Matches VirtualHost configuration
   ```

4. **Request Routing**
   ```
   Static Files (React): /home/staah/react-frontend/
   API Requests: Proxy to localhost:8001 (Flask)
   ```

5. **Response**
   ```
   React Files: Served directly by Apache
   API Data: Flask → Apache → Browser
   ```

#### **🎯 React Application Serving**

**How React Files Are Served:**

**`DocumentRoot /home/staah/react-frontend`**
- **Purpose**: Tells Apache where to find your React files
- **Why**: Apache serves files from this directory when users visit your domain
- **Result**: `https://staahbookingreport.staah.net` loads `index.html`

**`DirectoryIndex index.html`**
- **Purpose**: Specifies which file to serve when accessing the root directory
- **Why**: When users visit `https://staahbookingreport.staah.net/`, Apache serves `index.html`
- **Result**: React application loads automatically

**React Router Support:**
```apache
RewriteEngine On
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^(.*)$ /index.html [QSA,L]
```
- **Purpose**: Handles client-side routing in React
- **Why**: React Router manages URLs like `/dashboard`, `/bookings`, etc.
- **How**: All non-file requests are redirected to `index.html`, letting React handle routing

#### **🔗 API Proxy Configuration**

**How API Calls Are Routed:**

**ProxyPass Directive:**
```apache
ProxyPass /dashboard-summary http://localhost:8001/dashboard-summary
```
- **Purpose**: Routes API requests to Flask backend
- **How**: When frontend calls `/dashboard-summary`, Apache forwards to `localhost:8001/dashboard-summary`
- **Why**: Flask runs on port 8001, but users access via port 443

**ProxyPreserveHost On:**
- **Purpose**: Preserves the original host header
- **Why**: Flask can identify the original request source
- **Benefit**: Better logging and security

#### **🔒 SSL/HTTPS Configuration**

**SSL Engine:**
```apache
SSLEngine on
SSLCertificateFile /home/staah/ssl/common.staah.net.crt
SSLCertificateKeyFile /home/staah/ssl/common.staah.net.key
SSLCertificateChainFile /home/staah/ssl/intermediate.crt
```

**How SSL Works:**
1. **Certificate Verification**: Browser checks certificate authenticity
2. **Encryption**: All data is encrypted between browser and server
3. **Trust**: Browser shows padlock icon indicating secure connection

---

### **🌐 Complete Request Flow**

```
1. User Browser
   ↓ (HTTPS request to port 443)
2. DNS Resolution: staahbookingreport.staah.net → 52.205.221.160
   ↓
3. Apache Server (Port 443)
   ↓ (Virtual Host matching)
4. Request Type Check:
   ├── Static Files (React) → /home/staah/react-frontend/
   └── API Requests → Proxy to localhost:8001 (Flask)
   ↓
5. Response:
   ├── React Files → Served directly by Apache
   └── API Data → Flask → Apache → Browser
   ↓
6. User Browser displays React application
```

### **🔧 Configuration Commands**

**Enable the Site:**
```bash
# Enable the virtual host
sudo a2ensite staahbookingreport.staah.net-ssl.conf

# Disable default site (optional)
sudo a2dissite 000-default.conf

# Test configuration
sudo apache2ctl configtest

# Reload Apache
sudo systemctl reload apache2
```

**Check Configuration:**
```bash
# Check if site is enabled
ls -la /etc/apache2/sites-enabled/

# Check Apache status
sudo systemctl status apache2

# Check port 443
sudo netstat -tlnp | grep :443

# Test SSL certificate
openssl s_client -connect staahbookingreport.staah.net:443 -servername staahbookingreport.staah.net
```

### **🚨 Troubleshooting Domain Issues**

**Common Issues:**

1. **DNS Not Resolving**
   ```bash
   # Check DNS resolution
   nslookup staahbookingreport.staah.net
   dig staahbookingreport.staah.net
   ```

2. **SSL Certificate Issues**
   ```bash
   # Check certificate validity
   openssl x509 -in /home/staah/ssl/common.staah.net.crt -text -noout
   
   # Check certificate dates
   openssl x509 -in /home/staah/ssl/common.staah.net.crt -noout -dates
   ```

3. **Apache Configuration Errors**
   ```bash
   # Test Apache configuration
   sudo apache2ctl configtest
   
   # Check Apache error logs
   sudo tail -f /var/log/apache2/error.log
   sudo tail -f /var/log/apache2/staahbookingreport_ssl_error.log
   ```

4. **Port 443 Not Accessible**
   ```bash
   # Check if port 443 is listening
   sudo netstat -tlnp | grep :443
   
   # Check firewall rules
   sudo ufw status
   ```

### **📊 Domain Performance Monitoring**

**Key Metrics to Monitor:**
- **SSL Certificate Expiration**: Check monthly
- **DNS Resolution Time**: Should be under 100ms
- **HTTPS Response Time**: Should be under 2 seconds
- **SSL Handshake Time**: Should be under 500ms

**Monitoring Commands:**
```bash
# Check SSL certificate expiration
echo | openssl s_client -connect staahbookingreport.staah.net:443 2>/dev/null | openssl x509 -noout -dates

# Test response time
curl -w "@curl-format.txt" -o /dev/null -s "https://staahbookingreport.staah.net"

# Check SSL grade
curl -s "https://api.ssllabs.com/api/v3/analyze?host=staahbookingreport.staah.net"
```

### **Required Apache Modules**
```bash
# Enable required modules
a2enmod ssl
a2enmod proxy
a2enmod proxy_http
a2enmod rewrite

# Reload Apache
systemctl reload apache2
```

### **SSL Certificate Setup**
```
/home/staah/ssl/
├── common.staah.net.crt     # SSL Certificate
├── common.staah.net.key     # Private Key
└── intermediate.crt         # Certificate Chain
```

---

## 🔌 API Integration

### **Frontend API Service Configuration**

#### **Production API Service** (`src/services/realApi.ts`)
```typescript
class RealApiService {
  private baseUrl = 'https://staahbookingreport.staah.net';

  async getDashboardSummary(request: DashboardSummaryRequest): Promise<DashboardSummaryResponse> {
    return this.makeRequest<DashboardSummaryResponse>('/dashboard-summary', request);
  }

  async getLast10Bookings(request: Last10BookingsRequest): Promise<Last10BookingsResponse> {
    return this.makeRequest<Last10BookingsResponse>('/last-10-bookings', request);
  }

  async getChannelInsights(request: ChannelInsightsRequest): Promise<ChannelInsightsResponse> {
    return this.makeRequest<ChannelInsightsResponse>('/channel-insight-summary', request);
  }

  async getBookingFilter(request: BookingFilterRequest): Promise<BookingFilterResponse> {
    return this.makeRequest<BookingFilterResponse>('/booking-filter', request);
  }

  async getGlobalBookings(request: GlobalBookingsRequest): Promise<GlobalBookingsResponse> {
    return this.makeRequest<GlobalBookingsResponse>('/global-env-booking-100', request);
  }
}
```

#### **API Service Selection** (`src/services/api.ts`)
```typescript
const USE_REAL_API = true; // Toggle between real and mock API

class ApiService {
  private service = USE_REAL_API ? realApiService : mockApiService;
  
  // API methods delegate to selected service
  async getDashboardSummary(request: DashboardSummaryRequest) {
    return this.service.getDashboardSummary(request);
  }
}
```

---

## 🔧 Deployment Commands

### **Frontend Deployment**
```bash
# 1. Local build
cd /home/adminx/Desktop/final_react_dev\ \(copy\)
npm run build

# 2. Transfer to server
scp -i /home/adminx/Desktop/key/staah.pem -r dist/ shrey@20.0.0.250:/home/shrey/

# 3. Server setup
ssh -i /home/adminx/Desktop/key/staah.pem shrey@20.0.0.250
sudo su
sudo rm -rf /home/staah/react-frontend/*
sudo mv /home/shrey/dist/* /home/staah/react-frontend/
sudo chown -R www-data:www-data /home/staah/react-frontend
sudo chmod -R 755 /home/staah/react-frontend
```

### **Backend Deployment**
```bash
# 1. Start Flask service
sudo systemctl start staah_flask
sudo systemctl enable staah_flask

# 2. Check status
sudo systemctl status staah_flask

# 3. View logs
journalctl -u staah_flask -f
```

### **Apache Configuration**
```bash
# 1. Enable site
a2ensite staahbookingreport.staah.net-ssl.conf

# 2. Reload Apache
systemctl reload apache2

# 3. Check status
systemctl status apache2
```

---

## 🐛 Troubleshooting

### **Common Issues & Solutions**

| Issue | Symptoms | Solution |
|-------|----------|----------|
| **503 Service Unavailable** | API calls fail | Check if Flask is running: `systemctl status staah_flask` |
| **404 Not Found** | API endpoint not found | Add missing endpoint to Apache proxy configuration |
| **403 Forbidden** | Can't access files | Fix permissions: `chown -R www-data:www-data /path` |
| **SSL Certificate Error** | Browser security warning | Check certificate paths in Apache config |
| **React Router Issues** | Page refresh shows 404 | Ensure Apache rewrite rules are configured |
| **CORS Errors** | Cross-origin requests blocked | Configure CORS in Flask backend |
| **Database Connection** | MongoDB connection failed | Check MongoDB service and connection string |

### **Debug Commands**
```bash
# Check Flask status
systemctl status staah_flask
journalctl -u staah_flask -f

# Check Apache status
systemctl status apache2
tail -f /var/log/apache2/error.log
tail -f /var/log/apache2/staahbookingreport_ssl_error.log

# Test API endpoints
curl -k https://staahbookingreport.staah.net/last-10-bookings
curl http://localhost:8001/last-10-bookings

# Check ports
ss -tlnp | grep :8001
ss -tlnp | grep :443

# Check file permissions
ls -la /home/staah/react-frontend/
ls -la /home/staah/staah_report/
```

### **Log Analysis**
```bash
# Apache access logs
tail -f /var/log/apache2/staahbookingreport_ssl_access.log

# Apache error logs
tail -f /var/log/apache2/staahbookingreport_ssl_error.log

# Flask application logs
journalctl -u staah_flask -f --since "1 hour ago"
```

---

## 🔄 Maintenance

### **Regular Maintenance Tasks**

#### **Daily**
- Check service status: `systemctl status staah_flask apache2`
- Monitor error logs for issues
- Verify API endpoints are responding

#### **Weekly**
- Review Apache access logs for unusual traffic
- Check disk space usage
- Update SSL certificates if needed

#### **Monthly**
- Update system packages: `apt update && apt upgrade`
- Review and rotate log files
- Backup configuration files

### **Backup Procedures**
```bash
# Backup Apache configuration
cp /etc/apache2/sites-available/staahbookingreport.staah.net-ssl.conf /backup/

# Backup Flask application
tar -czf /backup/flask-app-$(date +%Y%m%d).tar.gz /home/staah/staah_report/

# Backup SSL certificates
cp -r /home/staah/ssl/ /backup/ssl-$(date +%Y%m%d)/
```

### **Monitoring Commands**
```bash
# Check system resources
htop
df -h
free -h

# Check service status
systemctl status apache2 staah_flask

# Check network connections
netstat -tlnp | grep :8001
netstat -tlnp | grep :443
```

---

## 🌐 Final URLs & Access

### **Production URLs**
- **Main Application**: `https://staahbookingreport.staah.net`
- **Frontend**: React Dashboard (served by Apache)
- **Backend API**: Flask endpoints (proxied through Apache)
- **Database**: MongoDB (accessed via Flask)

### **Development URLs**
- **Local Frontend**: `http://localhost:5173`
- **Local Backend**: `http://localhost:8001`

### **Server Information**
- **EC2 Instance**: 20.0.0.250 (Private) / 52.205.221.160 (Public)
- **Domain**: staahbookingreport.staah.net
- **SSL**: Enabled with custom certificates

---

## 📞 Support & Contact

### **Emergency Contacts**
- **System Administrator**: [Your Contact]
- **Developer**: [Your Contact]
- **Hosting Provider**: AWS EC2

### **Quick Reference**
- **Flask Service**: `staah_flask`
- **Apache Site**: `staahbookingreport.staah.net-ssl.conf`
- **Document Root**: `/home/staah/react-frontend/`
- **Backend Directory**: `/home/staah/staah_report/`

### **Useful Commands**
```bash
# Restart everything
sudo systemctl restart staah_flask apache2

# Check all services
sudo systemctl status staah_flask apache2 mongodb

# View real-time logs
journalctl -u staah_flask -f & tail -f /var/log/apache2/error.log
```

---

## 📋 Checklist

### **Deployment Checklist**
- [x] React frontend built and deployed
- [x] Flask backend running on port 8001
- [x] Apache configured with SSL
- [x] API proxy rules configured
- [x] SSL certificates installed
- [x] File permissions set correctly
- [x] Services enabled and running
- [x] Domain DNS configured
- [x] Firewall rules configured
- [x] Monitoring setup

### **Testing Checklist**
- [x] Frontend loads correctly
- [x] API endpoints respond
- [x] SSL certificate valid
- [x] React Router works
- [x] All dashboard features functional
- [x] Error handling works
- [x] Mobile responsiveness
- [x] Performance acceptable

---

**🎉 Your existing React + Flask application is fully deployed and production-ready!**

**Document Version**: 1.0.0  
**Last Updated**: July 28, 2025  
**Next Review**: August 28, 2025 