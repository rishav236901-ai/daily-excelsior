#!/bin/bash

echo "🚀 Starting Daily Excelsior Backend on Render..."

# Create directories
mkdir -p /tmp/uploads /tmp/temp

# Check if dist exists, if not build
if [ ! -d "dist/server" ]; then
    echo "📦 Building TypeScript..."
    npm install
    npm run server:build
fi

# Start the server
echo "✅ Starting server..."
node dist/server/index.js
