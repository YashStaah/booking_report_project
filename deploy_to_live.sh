#!/bin/bash

# Deploy React App to staahbookingreport.staah.net
# This script uploads the built React app to the production server

echo "🚀 Starting deployment to staahbookingreport.staah.net..."

# Configuration
SERVER_IP="20.0.0.250"
SERVER_USER="shrey"
KEY_PATH="/home/adminx/Desktop/key/staah.pem"
LOCAL_DIST_PATH="./dist"
REMOTE_PATH="/home/shrey/"
FINAL_PATH="/home/staah/react-frontend"

# Check if dist folder exists
if [ ! -d "$LOCAL_DIST_PATH" ]; then
    echo "❌ Error: dist folder not found. Please run 'npm run build' first."
    exit 1
fi

echo "📦 Building React application..."
npm run build

if [ $? -ne 0 ]; then
    echo "❌ Error: Build failed. Please fix build errors and try again."
    exit 1
fi

echo "✅ Build completed successfully!"

echo "📤 Uploading files to server..."
# Upload dist contents to server
scp -i "$KEY_PATH" -r "$LOCAL_DIST_PATH"/* "$SERVER_USER@$SERVER_IP:$REMOTE_PATH"

if [ $? -ne 0 ]; then
    echo "❌ Error: Upload failed. Please check your connection and credentials."
    exit 1
fi

echo "✅ Files uploaded successfully!"

echo "🔧 Deploying to production directory..."
# SSH into server and move files to production directory
ssh -i "$KEY_PATH" "$SERVER_USER@$SERVER_IP" << EOF
    echo "📁 Moving files to production directory..."
    sudo rm -rf $FINAL_PATH/*
    sudo mv $REMOTE_PATH/dist/* $FINAL_PATH/
    
    echo "🔐 Setting proper permissions..."
    sudo chown -R www-data:www-data $FINAL_PATH
    sudo chmod -R 755 $FINAL_PATH
    
    echo "🧹 Cleaning up temporary files..."
    rm -rf $REMOTE_PATH/dist
    
    echo "🔄 Restarting Apache service..."
    sudo systemctl reload apache2
    
    echo "✅ Deployment completed successfully!"
    echo "🌐 Your app is now live at: https://staahbookingreport.staah.net"
EOF

if [ $? -eq 0 ]; then
    echo "🎉 Deployment completed successfully!"
    echo "🌐 Your React app is now live at: https://staahbookingreport.staah.net"
    echo "📊 Backend API is running on port 5002"
else
    echo "❌ Error: Deployment failed. Please check the server logs."
    exit 1
fi
