#!/bin/bash

echo "📦 Pushing Daily Excelsior to GitHub..."
echo ""

# Check if git is initialized
if [ ! -d .git ]; then
    echo "🔧 Initializing git repository..."
    git init
fi

# Configure git if not already done
if [ -z "$(git config user.email)" ]; then
    echo "🔧 Configuring git user..."
    git config user.email "rishavthappa@example.com"
    git config user.name "Rishav Thappa"
fi

# Add all files
echo "📁 Adding files to git..."
git add .

# Commit
echo "💾 Committing changes..."
git commit -m "Daily Excelsior Proofing System - AI-powered newspaper analysis

Features:
- PDF upload and processing
- AI-powered duplicate news detection (Gemini AI)
- Advertisement categorization (13+ categories)
- Dateline validation
- Visual dashboard with charts
- Export reports (JSON/CSV)

Copyright Rishav Thappa"

# Check if remote exists
REMOTE=$(git remote -v)
if [ -z "$REMOTE" ]; then
    echo ""
    echo "⚠️  No remote repository configured!"
    echo ""
    echo "📝 To push to GitHub, you need to:"
    echo ""
    echo "1. Create a new repository on GitHub:"
    echo "   https://github.com/new"
    echo ""
    echo "2. Name it: daily-excelsior (or any name you prefer)"
    echo ""
    echo "3. Then run these commands:"
    echo "   git remote add origin https://github.com/YOUR_USERNAME/daily-excelsior.git"
    echo "   git branch -M main"
    echo "   git push -u origin main"
    echo ""
else
    echo "🚀 Pushing to GitHub..."
    git branch -M main
    git push -u origin main
    echo "✅ Successfully pushed to GitHub!"
fi
