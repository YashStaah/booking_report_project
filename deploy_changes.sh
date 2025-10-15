#!/bin/bash

echo "🚀 Starting deployment of Channel Insights and Analytics updates..."

# Create deployment directory
DEPLOY_DIR="deployment_$(date +%Y%m%d_%H%M%S)"
mkdir -p $DEPLOY_DIR

echo "📁 Creating deployment package in: $DEPLOY_DIR"

# Copy updated components
echo "📦 Copying updated components..."
cp -r src/components/Insights/ChannelInsights.tsx $DEPLOY_DIR/
cp -r src/components/UI/OTASelect.tsx $DEPLOY_DIR/
cp -r src/components/UI/PropertySelect.tsx $DEPLOY_DIR/
cp -r src/components/Analytics/AverageBookingWindowReport.tsx $DEPLOY_DIR/

# Copy backend files if they exist
if [ -f "channel_insight_api.py" ]; then
    cp channel_insight_api.py $DEPLOY_DIR/
fi

if [ -f "channel_insight_using_global_summary.py" ]; then
    cp channel_insight_using_global_summary.py $DEPLOY_DIR/
fi

# Create deployment info
echo "📋 Creating deployment info..."
cat > $DEPLOY_DIR/DEPLOYMENT_INFO.md << EOF
# Deployment Information

## Date: $(date)
## Changes Made:

### 1. Channel Insights Component
- ✅ Updated filter layout to show Date Type and Currencies in same row
- ✅ Changed from 4-column to 3-column grid layout
- ✅ All filters now in one clean row

### 2. OTASelect Component
- ✅ Converted from dropdown to modal window
- ✅ Added modal header with close button
- ✅ Click outside to close functionality
- ✅ Keyboard escape support

### 3. PropertySelect Component
- ✅ Converted from dropdown to modal window
- ✅ Added safety checks for large property lists
- ✅ Performance optimizations
- ✅ Consistent modal behavior with OTASelect

### 4. AverageBookingWindowReport Component
- ✅ Added region name transformation (Unknown region → Other)
- ✅ Fixed APA → APAC display
- ✅ Updated XAxis to show country names diagonally (-45° angle)
- ✅ Better chart readability

## Files Updated:
- src/components/Insights/ChannelInsights.tsx
- src/components/UI/OTASelect.tsx
- src/components/UI/PropertySelect.tsx
- src/components/Analytics/AverageBookingWindowReport.tsx

## Deployment Instructions:
1. Upload files to EC2
2. Restart the application
3. Test the new features
EOF

# Create the deployment package
echo "📦 Creating deployment package..."
tar -czf "${DEPLOY_DIR}.tar.gz" $DEPLOY_DIR

echo "✅ Deployment package created: ${DEPLOY_DIR}.tar.gz"
echo "📁 Contents:"
ls -la $DEPLOY_DIR/

echo ""
echo "🚀 Ready to deploy! Next steps:"
echo "1. Upload ${DEPLOY_DIR}.tar.gz to your EC2 instance"
echo "2. Extract and deploy the files"
echo "3. Restart your application"
echo ""
echo "💡 Use: scp ${DEPLOY_DIR}.tar.gz ec2-user@your-ec2-ip:/home/ec2-user/" 