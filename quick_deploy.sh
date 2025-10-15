#!/bin/bash

echo "🚀 Quick React Deployment to EC2"
echo "=================================="

# Check if dist folder exists
if [ ! -d "dist" ]; then
    echo "❌ Error: dist/ folder not found. Please build your React app first with 'npm run build'"
    exit 1
fi

# Create deployment package
DEPLOY_NAME="react_deploy_$(date +%Y%m%d_%H%M%S)"
echo "📦 Creating deployment package: $DEPLOY_NAME"

mkdir -p $DEPLOY_NAME
cp -r dist/* $DEPLOY_NAME/
tar -czf "${DEPLOY_NAME}.tar.gz" $DEPLOY_NAME

echo ""
echo "✅ Deployment package created: ${DEPLOY_NAME}.tar.gz"
echo ""
echo "🚀 Upload to EC2:"
echo "scp ${DEPLOY_NAME}.tar.gz ec2-user@YOUR_EC2_IP:/home/ec2-user/"
echo ""
echo "🔧 Deploy on EC2:"
echo "ssh ec2-user@YOUR_EC2_IP"
echo "cd /home/ec2-user"
echo "tar -xzf ${DEPLOY_NAME}.tar.gz"
echo "sudo cp -r ${DEPLOY_NAME}/* /home/staah/react-frontend/"
echo "sudo chown -R staah:staah /home/staah/react-frontend"
echo "sudo systemctl restart httpd"
echo ""
echo "🌐 Test your deployment at: https://staahbookingreport.staah.net" 