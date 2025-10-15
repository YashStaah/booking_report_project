#!/bin/bash

# Generate PDF from Markdown Documentation
# This script converts the deployment documentation to PDF

echo "🚀 Generating PDF Documentation..."

# Check if pandoc is installed
if ! command -v pandoc &> /dev/null; then
    echo "❌ Pandoc is not installed. Installing pandoc..."
    sudo apt update
    sudo apt install -y pandoc texlive-xetex texlive-fonts-recommended texlive-extra-utils texlive-latex-extra
fi

# Check if the markdown file exists
if [ ! -f "deployment_documentation.md" ]; then
    echo "❌ deployment_documentation.md not found!"
    exit 1
fi

# Create PDF with custom styling
echo "📄 Converting markdown to PDF..."

pandoc deployment_documentation.md \
    --pdf-engine=xelatex \
    --variable mainfont="DejaVu Sans" \
    --variable monofont="DejaVu Sans Mono" \
    --variable fontsize=11pt \
    --variable geometry:margin=1in \
    --variable geometry:a4paper \
    --variable colorlinks=true \
    --variable linkcolor=blue \
    --variable urlcolor=blue \
    --variable toccolor=gray \
    --toc \
    --number-sections \
    --highlight-style=tango \
    -o "React_Flask_Deployment_Documentation.pdf"

if [ $? -eq 0 ]; then
    echo "✅ PDF generated successfully!"
    echo "📁 File: React_Flask_Deployment_Documentation.pdf"
    echo "📏 Size: $(du -h React_Flask_Deployment_Documentation.pdf | cut -f1)"
    
    # Open the PDF if possible
    if command -v xdg-open &> /dev/null; then
        echo "🔍 Opening PDF..."
        xdg-open "React_Flask_Deployment_Documentation.pdf"
    elif command -v open &> /dev/null; then
        echo "🔍 Opening PDF..."
        open "React_Flask_Deployment_Documentation.pdf"
    fi
else
    echo "❌ Failed to generate PDF"
    exit 1
fi

echo "🎉 Documentation generation complete!" 