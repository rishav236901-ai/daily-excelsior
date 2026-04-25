#!/bin/bash

# GitHub Repository Setup Script
# This script helps you push your code to GitHub

REPO_NAME="daily-excelsior"
DEFAULT_USERNAME="rishavthappa"

echo "🚀 Daily Excelsior - GitHub Repository Setup"
echo "=============================================="
echo ""

# Get GitHub username
echo -n "Enter your GitHub username [$DEFAULT_USERNAME]: "
read USERNAME
if [ -z "$USERNAME" ]; then
    USERNAME=$DEFAULT_USERNAME
fi

REPO_URL="https://github.com/$USERNAME/$REPO_NAME"

echo ""
echo "📦 Repository URL will be: $REPO_URL"
echo ""

# Check if git is initialized
if [ ! -d .git ]; then
    echo "🔧 Initializing git repository..."
    git init
fi

# Configure git
echo "🔧 Configuring git..."
if [ -z "$(git config user.email)" ]; then
    git config user.email "$USERNAME@users.noreply.github.com"
    git config user.name "$USERNAME"
fi

# Create .gitignore if not exists
if [ ! -f .gitignore ]; then
    echo "📝 Creating .gitignore..."
    cat > .gitignore << 'EOF'
# Dependencies
node_modules/
client/node_modules/

# Build outputs
dist/
build/
client/dist/

# Environment variables
.env
.env.local
.env.*.local

# Uploads and temp files
uploads/*
temp/*

# Logs
*.log
npm-debug.log*

# Editor directories
.vscode/
.idea/
*.swp

# OS files
.DS_Store
Thumbs.db

# Coverage
coverage/
EOF
fi

# Add all files
echo "📁 Adding files to git..."
git add .

# Check if there are changes to commit
if git diff --cached --quiet; then
    echo "✅ No changes to commit"
else
    echo "💾 Committing changes..."
    git commit -m "Initial commit: Daily Excelsior Proofing System

AI-powered newspaper analysis featuring:
- PDF upload and processing with OCR
- Gemini AI duplicate news detection
- Advertisement categorization (13+ categories)
- Dateline validation for newspapers
- Visual dashboard with charts
- Export reports in JSON/CSV

Built with React + TypeScript + Node.js + Express
Copyright Rishav Thappa"
fi

# Check if remote exists
if git remote | grep -q "origin"; then
    echo "🔄 Remote 'origin' already exists. Updating..."
    git remote set-url origin "$REPO_URL.git"
else
    echo "🔗 Adding remote origin..."
    git remote add origin "$REPO_URL.git"
fi

# Set main branch
git branch -M main

echo ""
echo "=============================================="
echo "✅ Local repository ready!"
echo "=============================================="
echo ""
echo "📝 Next steps:"
echo ""
echo "1. Create the repository on GitHub:"
echo "   👉 https://github.com/new"
echo ""
echo "2. Repository details:"
echo "   - Name: $REPO_NAME"
echo "   - Description: AI-powered newspaper proofing system"
echo "   - Visibility: Public or Private"
echo ""
echo "3. After creating on GitHub, run:"
echo "   git push -u origin main"
echo ""
echo "🌐 Your repository will be at:"
echo "   $REPO_URL"
echo ""

# Ask if they want to push now
echo -n "Have you created the repository on GitHub? (y/n): "
read READY

if [ "$READY" = "y" ] || [ "$READY" = "Y" ]; then
    echo "🚀 Pushing to GitHub..."
    git push -u origin main
    if [ $? -eq 0 ]; then
        echo ""
        echo "=============================================="
        echo "🎉 SUCCESS! Repository pushed to GitHub!"
        echo "=============================================="
        echo ""
        echo "🌐 Repository URL: $REPO_URL"
        echo ""
        echo "📋 Next: Deploy to Render and Netlify"
        echo "   See DEPLOYMENT.md for instructions"
    else
        echo ""
        echo "❌ Push failed. Common issues:"
        echo "   - Repository doesn't exist on GitHub yet"
        echo "   - Wrong username"
        echo "   - Authentication required"
        echo ""
        echo "🔧 To fix: Create repo at https://github.com/new"
        echo "   Then run: git push -u origin main"
    fi
else
    echo ""
    echo "⏳ Push skipped. When ready, run:"
    echo "   git push -u origin main"
fi

echo ""
echo "Copyright Rishav Thappa"
