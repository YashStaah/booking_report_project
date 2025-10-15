#!/bin/bash

echo "🚀 Starting React deployment..."

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "❌ Error: package.json not found. Please run this script from the React project root."
    exit 1
fi

echo "📦 Installing dependencies..."
npm install

echo "🔨 Building React application..."
npm run build

if [ $? -eq 0 ]; then
    echo "✅ Build successful!"
    
    # Create deployment package
    DEPLOY_DIR="react_build_$(date +%Y%m%d_%H%M%S)"
    mkdir -p $DEPLOY_DIR
    
    echo "📁 Creating deployment package: $DEPLOY_DIR"
    cp -r dist/* $DEPLOY_DIR/
    
    # Create deployment info
    cat > $DEPLOY_DIR/DEPLOYMENT_INFO.md << EOF
# React Build Deployment

## Date: $(date)
## Build Status: ✅ Successful

## Changes Included:
- Channel Insights: 3-column filter layout
- OTA Selection: Modal window instead of dropdown
- Property Selection: Modal window with performance optimizations
- Analytics: Region name fixes (Unknown → Other, APA → APAC)
- Charts: Diagonal country names for better readability

## Files to Deploy:
- All files in dist/ folder (HTML, CSS, JS bundles)

## Deployment Steps:
1. Upload $DEPLOY_DIR folder to EC2
2. Replace existing dist/ folder on EC2
3. Restart nginx/application server
4. Test new features

## EC2 Commands:
\`\`\`bash
# On EC2, backup existing dist
sudo cp -r /var/www/html/dist /var/www/html/dist_backup_$(date +%Y%m%d)

# Replace with new build
sudo cp -r $DEPLOY_DIR/* /var/www/html/dist/

# Restart nginx
sudo systemctl restart nginx
\`\`\`
EOF
    
    # Create tar.gz package
    tar -czf "${DEPLOY_DIR}.tar.gz" $DEPLOY_DIR
    
    echo ""
    echo "🎉 React build deployment package ready!"
    echo "📦 Package: ${DEPLOY_DIR}.tar.gz"
    echo "📁 Contents: $DEPLOY_DIR/"
    echo ""
    echo "🚀 Next steps:"
    echo "1. Upload ${DEPLOY_DIR}.tar.gz to your EC2"
    echo "2. Extract and replace dist/ folder"
    echo "3. Restart nginx/application"
    echo ""
    echo "💡 Upload command:"
    echo "scp ${DEPLOY_DIR}.tar.gz ec2-user@YOUR_EC2_IP:/home/ec2-user/"
    
else
    echo "❌ Build failed! Please check for errors."
    exit 1
fi 