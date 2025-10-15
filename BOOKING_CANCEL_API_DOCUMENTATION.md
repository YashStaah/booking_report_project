# Booking Cancel Report API Documentation

## Overview
This API provides endpoints to retrieve and analyze booking cancellation data from the `booking_summary` collection in the `reports` database. The API handles data with the `cx` (cancel) prefix in document IDs.

## Database Structure
- **Database**: `reports`
- **Collection**: `booking_summary`
- **Document ID Format**: `{property_id}_cx_{date}` (e.g., `3302_cx_20250225`)

### Sample Document Structure
```json
{
  "_id": "3302_cx_20250225",
  "date": {
    "$date": "2025-02-25T00:00:00.000Z"
  },
  "property_id": "3302",
  "curr": {
    "MYR": {
      "bkgs": 1,
      "n": 3,
      "amt": 1374.8,
      "tax": 101.84,
      "ota": {
        "19": {
          "bkgs": 1,
          "n": 3,
          "amt": 1374.8,
          "tax": 101.84
        }
      },
      "pos": {
        "Booking.com": {
          "bkgs": 1,
          "n": 3,
          "amt": 1374.8,
          "tax": 101.84
        }
      },
      "rgn": {
        "RU": {
          "bkgs": 1,
          "n": 3,
          "amt": 1374.8,
          "tax": 101.84
        }
      }
    }
  }
}
```

## API Endpoints

### 1. Get Properties with Cancel Data
**Endpoint**: `GET /api/booking-cancel/properties`

**Description**: Retrieves all property IDs that have cancellation data.

**Response**:
```json
{
  "success": true,
  "message": "Properties with cancel data retrieved successfully",
  "data": {
    "properties": ["3302", "3303", "3304"],
    "count": 3
  }
}
```

### 2. Get Currencies in Cancel Data
**Endpoint**: `GET /api/booking-cancel/currencies`

**Description**: Retrieves all currency codes present in cancellation data.

**Response**:
```json
{
  "success": true,
  "message": "Currencies in cancel data retrieved successfully",
  "data": {
    "currencies": ["MYR", "USD", "EUR"],
    "count": 3
  }
}
```

### 3. Get Booking Cancel Summary
**Endpoint**: `POST /api/booking-cancel/summary`

**Description**: Retrieves summary statistics for booking cancellations.

**Request Body**:
```json
{
  "property_ids": ["3302", "3303"],  // Optional: List of property IDs
  "from_date": "2025-01-01",         // Optional: Start date (YYYY-MM-DD or DD-MM-YYYY)
  "to_date": "2025-01-31"            // Optional: End date (YYYY-MM-DD or DD-MM-YYYY)
}
```

**Response**:
```json
{
  "success": true,
  "message": "Booking cancel summary retrieved successfully",
  "data": {
    "summary": {
      "currencies": [
        {
          "currency": "MYR",
          "bookings": 15,
          "nights": 45,
          "amount": 20622.0,
          "tax": 1526.4
        }
      ],
      "total_bookings": 15,
      "total_nights": 45,
      "total_amount": 20622.0,
      "total_tax": 1526.4,
      "unique_properties": 2
    },
    "filters_applied": {
      "property_ids": ["3302", "3303"],
      "from_date": "2025-01-01",
      "to_date": "2025-01-31"
    }
  }
}
```

### 4. Get Booking Cancel Data
**Endpoint**: `POST /api/booking-cancel/data`

**Description**: Retrieves detailed booking cancellation data with optional filters.

**Request Body**:
```json
{
  "property_ids": ["3302"],          // Optional: List of property IDs
  "from_date": "2025-01-01",         // Optional: Start date (YYYY-MM-DD or DD-MM-YYYY)
  "to_date": "2025-01-31",           // Optional: End date (YYYY-MM-DD or DD-MM-YYYY)
  "currency": "MYR",                 // Optional: Currency code filter
  "ota_id": "19",                    // Optional: OTA ID filter
  "region": "RU"                     // Optional: Region code filter
}
```

**Response**:
```json
{
  "success": true,
  "message": "Booking cancel data retrieved successfully",
  "data": {
    "total_records": 5,
    "total_cancellations": 15,
    "total_amount": 20622.0,
    "total_tax": 1526.4,
    "filters_applied": {
      "property_ids": ["3302"],
      "from_date": "2025-01-01",
      "to_date": "2025-01-31",
      "currency": "MYR",
      "ota_id": "19",
      "region": "RU"
    },
    "cancel_bookings": [
      {
        "id": "3302_cx_20250115",
        "property_id": "3302",
        "date": "2025-01-15T00:00:00",
        "currency_breakdown": {
          "MYR": {
            "bookings": 3,
            "nights": 9,
            "amount": 4124.4,
            "tax": 305.28,
            "ota_breakdown": {
              "19": {
                "bookings": 3,
                "nights": 9,
                "amount": 4124.4,
                "tax": 305.28
              }
            },
            "region_breakdown": {
              "RU": {
                "bookings": 3,
                "nights": 9,
                "amount": 4124.4,
                "tax": 305.28
              }
            },
            "pos_breakdown": {
              "Booking.com": {
                "bookings": 3,
                "nights": 9,
                "amount": 4124.4,
                "tax": 305.28
              }
            }
          }
        }
      }
    ]
  }
}
```

## Usage Examples

### Python Example
```python
import requests

# Get all properties with cancel data
response = requests.get("http://localhost:5000/api/booking-cancel/properties")
properties = response.json()["data"]["properties"]

# Get cancel data for specific property and date range
data = {
    "property_ids": ["3302"],
    "from_date": "2025-01-01",
    "to_date": "2025-01-31",
    "currency": "MYR"
}

response = requests.post("http://localhost:5000/api/booking-cancel/data", json=data)
cancel_data = response.json()
```

### JavaScript Example
```javascript
// Get cancel summary
const summaryData = {
    from_date: "2025-01-01",
    to_date: "2025-01-31"
};

fetch("http://localhost:5000/api/booking-cancel/summary", {
    method: "POST",
    headers: {
        "Content-Type": "application/json"
    },
    body: JSON.stringify(summaryData)
})
.then(response => response.json())
.then(data => console.log(data));
```

## Error Handling

All endpoints return appropriate HTTP status codes:
- `200`: Success
- `400`: Bad Request (missing or invalid parameters)
- `500`: Internal Server Error

Error responses follow this format:
```json
{
  "success": false,
  "message": "Error description",
  "data": null
}
```

## Testing

Run the test script to verify all endpoints:
```bash
python test_booking_cancel_api.py
```

Make sure the Flask server is running on `localhost:5000` before running tests.

## Notes

1. **Date Formats**: The API accepts both `YYYY-MM-DD` and `DD-MM-YYYY` date formats.
2. **Property IDs**: Must be strings, not integers.
3. **Currency Codes**: Use standard 3-letter currency codes (e.g., "MYR", "USD", "EUR").
4. **Performance**: The API uses MongoDB aggregation pipelines for efficient data processing.
5. **Filtering**: All filters are optional. If not provided, all data matching the basic criteria will be returned.

## Integration with Frontend

This API is designed to work with the existing React frontend. The response format is consistent with other APIs in the system, making it easy to integrate with existing components and data contexts.

