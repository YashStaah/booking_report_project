#!/bin/bash

echo "🚀 Deploying React Build to EC2"
echo "================================"

# Configuration
EC2_USER="shrey"
EC2_IP="20.0.0.250"
KEY_PATH="/home/adminx/Desktop/key/staah.pem"
REMOTE_DIR="/home/staah/react-frontend"
LOCAL_BUILD="dist"

# Check if dist folder exists
if [ ! -d "$LOCAL_BUILD" ]; then
    echo "❌ Error: $LOCAL_BUILD folder not found. Please run 'npm run build' first."
    exit 1
fi

echo "📦 Uploading build files to EC2..."
echo "🔑 Using key: $KEY_PATH"
echo "🌐 Target: $EC2_USER@$EC2_IP:$REMOTE_DIR"

# Step 1: Upload to home directory first (avoid permission issues)
echo "📤 Step 1: Uploading to home directory..."
scp -i "$KEY_PATH" -r "$LOCAL_BUILD"/* "$EC2_USER@$EC2_IP:/home/$EC2_USER/react-build/"

if [ $? -eq 0 ]; then
    echo "✅ Upload successful!"
    
    echo "🔧 Step 2: Moving files to final location..."
    
    # Step 2: SSH in and move files with proper permissions
    ssh -i "$KEY_PATH" "$EC2_USER@$EC2_IP" << 'EOF'
        echo "Moving files to react-frontend directory..."
        sudo cp -r /home/shrey/react-build/* /home/staah/react-frontend/
        sudo chown -R staah:staah /home/staah/react-frontend
        sudo chmod -R 755 /home/staah/react-frontend
        
        echo "Cleaning up temporary files..."
        rm -rf /home/shrey/react-build
        
        echo "Restarting Apache..."
        sudo systemctl restart httpd
        
        echo "✅ Deployment complete!"
EOF
    
    echo ""
    echo "🎉 React build deployed successfully!"
    echo "🌐 Test your app at: https://staahbookingreport.staah.net"
    
else
    echo "❌ Upload failed! Please check your connection and permissions."
    exit 1
fi 