#!/bin/bash

echo "🚀 Starting Flask Backend Server..."
echo "📍 Current directory: $(pwd)"
echo ""

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "❌ Python3 is not installed or not in PATH"
    exit 1
fi

# Check if app.py exists
if [ ! -f "app.py" ]; then
    echo "❌ app.py not found in current directory"
    exit 1
fi

# Set Flask environment variables
export FLASK_APP=app.py
export FLASK_ENV=development
export FLASK_DEBUG=1

echo "✅ Environment variables set:"
echo "   FLASK_APP=app.py"
echo "   FLASK_ENV=development"
echo "   FLASK_DEBUG=1"
echo ""

# Start the Flask server
echo "🌐 Starting server on http://localhost:5000"
echo "📝 Press Ctrl+C to stop the server"
echo ""

python3 -m flask run --host=0.0.0.0 --port=5000 