#!/bin/bash

echo "🚀 Production Deployment Script"
echo "================================"

# Configuration
EC2_USER="shrey"
EC2_IP="20.0.0.250"
KEY_PATH="/home/adminx/Desktop/key/staah.pem"
REMOTE_DIR="/home/staah/react-frontend"

echo "📦 Step 1: Building React app..."
npm run build

if [ $? -eq 0 ]; then
    echo "✅ Build successful!"
    
    echo "📤 Step 2: Uploading to EC2..."
    scp -i "$KEY_PATH" -r dist/* "$EC2_USER@$EC2_IP:$REMOTE_DIR/"
    
    if [ $? -eq 0 ]; then
        echo "✅ Upload successful!"
        
        echo "🔧 Step 3: Deploying on EC2..."
        ssh -i "$KEY_PATH" "$EC2_USER@$EC2_IP" << 'EOF'
            echo "Setting permissions..."
            sudo chown -R staah:staah /home/staah/react-frontend
            sudo chmod -R 755 /home/staah/react-frontend
            
            echo "Restarting Apache2..."
            sudo systemctl restart apache2
            
            echo "Checking status..."
            sudo systemctl status apache2 --no-pager
            
            echo "✅ Deployment complete on EC2!"
EOF
        
        echo ""
        echo "🎉 Production deployment successful!"
        echo "🌐 Test your app at: https://staahbookingreport.staah.net"
        echo ""
        echo "💡 Next time you make changes, just run: ./deploy_production.sh"
        
    else
        echo "❌ Upload failed!"
        exit 1
    fi
    
else
    echo "❌ Build failed! Please check for errors."
    exit 1
fi 