#!/usr/bin/env python3
"""
Test the backend with the current MongoDB data to verify it's working correctly
"""

import requests
import json

def test_backend():
    """Test the backend API with current data"""
    url = "http://localhost:5000/dashboard-summary"
    data = {
        "property_id": "ALL",
        "type": "cd",
        "product": "max",
        "date": "2025-10-07"
    }
    
    try:
        response = requests.post(url, json=data)
        if response.status_code == 200:
            result = response.json()
            print("✅ Backend API Response:")
            print(f"Success: {result.get('success')}")
            print(f"Scenario: {result.get('scenario')}")
            print(f"Property ID: {result.get('property_id')}")
            print(f"Date: {result.get('from_date')} to {result.get('to_date')}")
            print()
            
            # Count currencies
            curr_data = result.get('curr', {})
            print(f"Number of currencies returned: {len(curr_data)}")
            print()
            
            # Calculate totals
            total_bookings = 0
            total_nights = 0
            total_amount = 0
            
            print("Backend response breakdown:")
            print("-" * 60)
            for currency, data in curr_data.items():
                bkgs = data.get('bkgs', 0)
                n = data.get('n', 0)
                amt = data.get('amt', 0)
                
                total_bookings += bkgs
                total_nights += n
                total_amount += amt
                
                print(f"{currency:3}: bkgs={bkgs:6,}, n={n:6,}, amt=${amt:12,.2f}")
            
            print("-" * 60)
            print(f"TOTAL: bkgs={total_bookings:6,}, n={total_nights:6,}, amt=${total_amount:12,.2f}")
            
            print()
            print("Expected from MongoDB:")
            print(f"Total Bookings: 57,639")
            print(f"Total Nights: 125,988")
            print(f"Total Amount: $10,458,037.85")
            print()
            
            if total_bookings == 57639 and total_nights == 125988 and abs(total_amount - 10458037.85) < 0.01:
                print("✅ Backend is working correctly!")
                print("It's returning exactly what's in the MongoDB database.")
                print()
                print("The issue is that the MongoDB data is incomplete.")
                print("You need to fix the data aggregation process to include all bookings.")
            else:
                print("❌ Backend is not working correctly!")
                print(f"Expected: 57,639 bookings, 125,988 nights, $10,458,037.85")
                print(f"Actual: {total_bookings:,} bookings, {total_nights:,} nights, ${total_amount:,.2f}")
            
            return result
        else:
            print(f"❌ API Error: {response.status_code}")
            print(response.text)
            return None
    except Exception as e:
        print(f"❌ Connection Error: {e}")
        print("Make sure the Flask server is running on port 5000")
        return None

if __name__ == "__main__":
    print("🔍 Testing Backend with Current MongoDB Data")
    print("=" * 60)
    print()
    
    result = test_backend()
    
    if result:
        print()
        print("✅ Test completed successfully!")
    else:
        print("❌ Test failed!")
        print("Make sure to start the Flask server first:")
        print("python app_minimal.py")
