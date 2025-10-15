# Domain & Port Configuration Guide
## React Application on EC2 with Apache

**Domain**: `staahbookingreport.staah.net`  
**Port**: 443 (HTTPS)  
**Server**: EC2 Instance (52.205.221.160)  
**Web Server**: Apache  
**Application**: React + Flask Backend

---

## Table of Contents

1. [Port 443 Overview](#port-443-overview)
2. [Domain Configuration](#domain-configuration)
3. [Apache Virtual Host Setup](#apache-virtual-host-setup)
4. [SSL Certificate Configuration](#ssl-certificate-configuration)
5. [Request Flow](#request-flow)
6. [Configuration Commands](#configuration-commands)
7. [Troubleshooting](#troubleshooting)
8. [Monitoring](#monitoring)

---

## 🔌 Port 443 Overview

### What is Port 443?

**Port 443** is the standard port for HTTPS (HTTP Secure) communication. It's the default port that browsers use when accessing secure websites.

### Why Use Port 443?

| Aspect | Benefit |
|--------|---------|
| **Security** | Encrypts all data transmission between browser and server |
| **Trust** | Users see padlock icon indicating secure connection |
| **SEO** | Search engines prefer HTTPS over HTTP |
| **Compliance** | Required for handling sensitive booking data |
| **Standard** | Browsers automatically use port 443 for HTTPS |

### Port Configuration in Your Setup

```
┌─────────────────────────────────────────────────────────────┐
│                    Port Configuration                        │
├─────────────────────────────────────────────────────────────┤
│ Port 80   │ HTTP (unencrypted) - redirects to 443          │
│ Port 443  │ HTTPS (encrypted) - serves React application   │
│ Port 8001 │ Flask backend (internal communication only)    │
└─────────────────────────────────────────────────────────────┘
```

### How Port 443 Works

```
User Browser → Port 443 (HTTPS) → Apache Server → React App
```

1. **Browser Request**: User types `https://staahbookingreport.staah.net`
2. **Port 443**: Browser automatically connects to port 443
3. **SSL Handshake**: Secure connection established
4. **Apache Server**: Receives request on port 443
5. **React App**: Served to user with encryption

---

## 🌐 Domain Configuration

### Domain Setup: `staahbookingreport.staah.net`

#### DNS Configuration

```
Domain: staahbookingreport.staah.net
Type: A Record
Value: 52.205.221.160 (EC2 Public IP)
TTL: 300 seconds
```

#### Domain Resolution Process

```
1. User types: staahbookingreport.staah.net
2. DNS lookup: staahbookingreport.staah.net → 52.205.221.160
3. Browser connects: 52.205.221.160:443
4. Apache receives: Request on port 443
5. Virtual Host: Matches staahbookingreport.staah.net
6. Response: React application served
```

#### Domain Benefits

- **Professional URL**: Easy to remember and share
- **SSL Certificate**: Domain-specific security
- **Branding**: Matches your company domain
- **SEO**: Better search engine ranking
- **Trust**: Users trust branded domains

---

## 🏗️ Apache Virtual Host Setup

### Virtual Host Configuration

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

### Key Configuration Elements

#### Document Root
```apache
DocumentRoot /home/staah/react-frontend
```
- **Purpose**: Tells Apache where to find React files
- **Result**: `https://staahbookingreport.staah.net` loads files from this directory

#### Directory Index
```apache
DirectoryIndex index.html
```
- **Purpose**: Specifies default file to serve
- **Result**: Root URL automatically serves `index.html`

#### React Router Support
```apache
RewriteEngine On
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^(.*)$ /index.html [QSA,L]
```
- **Purpose**: Handles client-side routing
- **How**: All non-file requests redirect to `index.html`
- **Result**: React Router can handle URLs like `/dashboard`, `/bookings`

#### API Proxy
```apache
ProxyPass /dashboard-summary http://localhost:8001/dashboard-summary
```
- **Purpose**: Routes API requests to Flask backend
- **How**: Frontend calls `/dashboard-summary` → Apache forwards to Flask
- **Result**: Seamless API communication

---

## 🔒 SSL Certificate Configuration

### SSL Files Location

```
/home/staah/ssl/
├── common.staah.net.crt     # Public certificate
├── common.staah.net.key     # Private key
└── intermediate.crt         # Certificate chain
```

### SSL Configuration in Apache

```apache
SSLEngine on
SSLCertificateFile /home/staah/ssl/common.staah.net.crt
SSLCertificateKeyFile /home/staah/ssl/common.staah.net.key
SSLCertificateChainFile /home/staah/ssl/intermediate.crt
```

### How SSL Works

1. **Certificate Verification**: Browser checks certificate authenticity
2. **Encryption**: All data encrypted between browser and server
3. **Trust**: Browser shows padlock icon
4. **Security**: Data cannot be intercepted

### SSL Benefits

- **Data Encryption**: All communication is encrypted
- **User Trust**: Padlock icon in browser
- **SEO Advantage**: Search engines prefer HTTPS
- **Compliance**: Meets security requirements
- **Professional**: Shows security commitment

---

## 🔄 Request Flow

### Complete Request Journey

```
┌─────────────────────────────────────────────────────────────┐
│                    Complete Request Flow                     │
├─────────────────────────────────────────────────────────────┤
│ 1. User Browser                                             │
│    ↓ (HTTPS request to port 443)                           │
│ 2. DNS Resolution: staahbookingreport.staah.net → 52.205.221.160 │
│    ↓                                                        │
│ 3. Apache Server (Port 443)                                │
│    ↓ (Virtual Host matching)                               │
│ 4. Request Type Check:                                      │
│    ├── Static Files (React) → /home/staah/react-frontend/  │
│    └── API Requests → Proxy to localhost:8001 (Flask)      │
│    ↓                                                        │
│ 5. Response:                                                │
│    ├── React Files → Served directly by Apache             │
│    └── API Data → Flask → Apache → Browser                 │
│    ↓                                                        │
│ 6. User Browser displays React application                  │
└─────────────────────────────────────────────────────────────┘
```

### Step-by-Step Process

#### 1. User Request
```
User types: https://staahbookingreport.staah.net
Browser connects to: 52.205.221.160:443
```

#### 2. DNS Resolution
```
staahbookingreport.staah.net → 52.205.221.160
```

#### 3. Apache Virtual Host Matching
```
Apache checks ServerName: staahbookingreport.staah.net
Matches VirtualHost configuration
```

#### 4. Request Routing
```
Static Files: /home/staah/react-frontend/
API Requests: localhost:8001 (Flask backend)
```

#### 5. Response Delivery
```
React Files: Directly served by Apache
API Data: Flask → Apache → Browser
```

---

## 🔧 Configuration Commands

### Enable the Site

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

### Enable Required Apache Modules

```bash
# Enable SSL module
sudo a2enmod ssl

# Enable proxy modules
sudo a2enmod proxy
sudo a2enmod proxy_http

# Enable rewrite module
sudo a2enmod rewrite

# Reload Apache
sudo systemctl reload apache2
```

### Check Configuration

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

### File Permissions

```bash
# Set correct permissions for SSL files
sudo chmod 600 /home/staah/ssl/common.staah.net.key
sudo chmod 644 /home/staah/ssl/common.staah.net.crt
sudo chmod 644 /home/staah/ssl/intermediate.crt

# Set ownership
sudo chown www-data:www-data /home/staah/ssl/
```

---

## 🚨 Troubleshooting

### Common Issues and Solutions

#### 1. DNS Not Resolving

**Symptoms**: Domain doesn't load, browser shows "cannot find server"

**Check Commands**:
```bash
# Check DNS resolution
nslookup staahbookingreport.staah.net
dig staahbookingreport.staah.net

# Check from different location
curl -I https://staahbookingreport.staah.net
```

**Solutions**:
- Verify DNS A record points to correct IP
- Check TTL settings
- Wait for DNS propagation (up to 24 hours)

#### 2. SSL Certificate Issues

**Symptoms**: Browser shows security warnings, "not secure" message

**Check Commands**:
```bash
# Check certificate validity
openssl x509 -in /home/staah/ssl/common.staah.net.crt -text -noout

# Check certificate dates
openssl x509 -in /home/staah/ssl/common.staah.net.crt -noout -dates

# Test SSL connection
openssl s_client -connect staahbookingreport.staah.net:443 -servername staahbookingreport.staah.net
```

**Solutions**:
- Verify certificate files exist and are readable
- Check certificate expiration date
- Ensure private key permissions are correct (600)
- Verify certificate chain is complete

#### 3. Apache Configuration Errors

**Symptoms**: Apache won't start, configuration errors

**Check Commands**:
```bash
# Test Apache configuration
sudo apache2ctl configtest

# Check Apache error logs
sudo tail -f /var/log/apache2/error.log
sudo tail -f /var/log/apache2/staahbookingreport_ssl_error.log

# Check Apache status
sudo systemctl status apache2
```

**Solutions**:
- Fix syntax errors in configuration file
- Ensure all required modules are enabled
- Check file paths and permissions
- Verify SSL certificate paths

#### 4. Port 443 Not Accessible

**Symptoms**: Connection refused, timeout errors

**Check Commands**:
```bash
# Check if port 443 is listening
sudo netstat -tlnp | grep :443

# Check firewall rules
sudo ufw status

# Check security groups (EC2)
# Verify port 443 is open in AWS security group
```

**Solutions**:
- Ensure Apache is running
- Check firewall settings
- Verify EC2 security group allows port 443
- Check if another service is using port 443

#### 5. React App Not Loading

**Symptoms**: Page loads but React app doesn't appear

**Check Commands**:
```bash
# Check React files exist
ls -la /home/staah/react-frontend/

# Check file permissions
ls -la /home/staah/react-frontend/index.html

# Check Apache access logs
sudo tail -f /var/log/apache2/staahbookingreport_ssl_access.log
```

**Solutions**:
- Verify React files are deployed correctly
- Check file permissions (should be 755)
- Ensure index.html exists and is readable
- Check browser console for JavaScript errors

---

## 📊 Monitoring

### Key Metrics to Monitor

| Metric | Target | Check Command |
|--------|--------|---------------|
| **SSL Certificate Expiration** | > 30 days | `openssl x509 -in /home/staah/ssl/common.staah.net.crt -noout -dates` |
| **DNS Resolution Time** | < 100ms | `dig staahbookingreport.staah.net` |
| **HTTPS Response Time** | < 2 seconds | `curl -w "@curl-format.txt" -o /dev/null -s "https://staahbookingreport.staah.net"` |
| **SSL Handshake Time** | < 500ms | `openssl s_client -connect staahbookingreport.staah.net:443` |
| **Apache Status** | Active | `sudo systemctl status apache2` |

### Monitoring Commands

#### SSL Certificate Monitoring
```bash
# Check certificate expiration
echo | openssl s_client -connect staahbookingreport.staah.net:443 2>/dev/null | openssl x509 -noout -dates

# Check SSL grade
curl -s "https://api.ssllabs.com/api/v3/analyze?host=staahbookingreport.staah.net"
```

#### Performance Monitoring
```bash
# Test response time
curl -w "@curl-format.txt" -o /dev/null -s "https://staahbookingreport.staah.net"

# Check DNS resolution
dig staahbookingreport.staah.net

# Monitor Apache logs
sudo tail -f /var/log/apache2/staahbookingreport_ssl_access.log
```

#### System Monitoring
```bash
# Check Apache status
sudo systemctl status apache2

# Check port 443
sudo netstat -tlnp | grep :443

# Check SSL certificate
openssl s_client -connect staahbookingreport.staah.net:443 -servername staahbookingreport.staah.net
```

### Automated Monitoring Script

```bash
#!/bin/bash
# monitoring_script.sh

DOMAIN="staahbookingreport.staah.net"
SSL_CERT="/home/staah/ssl/common.staah.net.crt"

echo "=== Domain & Port Monitoring Report ==="
echo "Date: $(date)"
echo "Domain: $DOMAIN"
echo ""

# Check Apache status
echo "1. Apache Status:"
if systemctl is-active --quiet apache2; then
    echo "   ✅ Apache is running"
else
    echo "   ❌ Apache is not running"
fi

# Check port 443
echo ""
echo "2. Port 443 Status:"
if netstat -tlnp | grep -q ":443 "; then
    echo "   ✅ Port 443 is listening"
else
    echo "   ❌ Port 443 is not listening"
fi

# Check SSL certificate
echo ""
echo "3. SSL Certificate:"
if [ -f "$SSL_CERT" ]; then
    EXPIRY=$(openssl x509 -in "$SSL_CERT" -noout -enddate | cut -d= -f2)
    echo "   ✅ Certificate expires: $EXPIRY"
else
    echo "   ❌ Certificate file not found"
fi

# Check DNS resolution
echo ""
echo "4. DNS Resolution:"
if nslookup "$DOMAIN" >/dev/null 2>&1; then
    echo "   ✅ DNS resolves correctly"
else
    echo "   ❌ DNS resolution failed"
fi

echo ""
echo "=== End Report ==="
```

### curl-format.txt for Performance Testing

Create this file for detailed performance metrics:

```bash
# curl-format.txt
     time_namelookup:  %{time_namelookup}\n
        time_connect:  %{time_connect}\n
     time_appconnect:  %{time_appconnect}\n
    time_pretransfer:  %{time_pretransfer}\n
       time_redirect:  %{time_redirect}\n
  time_starttransfer:  %{time_starttransfer}\n
                     ----------\n
          time_total:  %{time_total}\n
```

---

## 📋 Quick Reference

### Essential Commands

```bash
# Check if everything is working
curl -I https://staahbookingreport.staah.net

# Restart Apache
sudo systemctl restart apache2

# Check SSL certificate
openssl s_client -connect staahbookingreport.staah.net:443

# View Apache logs
sudo tail -f /var/log/apache2/staahbookingreport_ssl_error.log

# Test DNS
nslookup staahbookingreport.staah.net
```

### Configuration Files

| File | Purpose | Location |
|------|---------|----------|
| Virtual Host Config | Apache site configuration | `/etc/apache2/sites-available/staahbookingreport.staah.net-ssl.conf` |
| SSL Certificate | Public certificate | `/home/staah/ssl/common.staah.net.crt` |
| SSL Private Key | Private key | `/home/staah/ssl/common.staah.net.key` |
| SSL Chain | Certificate chain | `/home/staah/ssl/intermediate.crt` |

### Port Summary

| Port | Service | Purpose |
|------|---------|---------|
| 80 | HTTP | Redirects to 443 |
| 443 | HTTPS | Serves React application |
| 8001 | Flask | Backend API (internal) |

---

**Document Version**: 1.0.0  
**Last Updated**: July 28, 2025  
**Next Review**: August 28, 2025

---

**🎉 Your domain `staahbookingreport.staah.net` is properly configured on port 443 with SSL encryption!** 