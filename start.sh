#!/bin/bash

echo "🚀 Starting Daily Excelsior Proofing System..."
echo ""

# Check if .env has the API key
if grep -q "GEMINI_API_KEY=your_gemini_api_key_here" .env; then
    echo "⚠️  WARNING: Please set your Gemini API key in .env file first!"
    echo "   Get your key from: https://makersuite.google.com/app/apikey"
    echo ""
    echo "   Edit .env and replace:"
    echo "   GEMINI_API_KEY=your_gemini_api_key_here"
    echo "   with:"
    echo "   GEMINI_API_KEY=your_actual_key_here"
    echo ""
    read -p "Press Enter to continue anyway (AI features won't work without API key)..."
fi

# Create necessary directories
mkdir -p uploads temp

# Start the backend server
echo "📡 Starting backend server on http://localhost:3001"
npx tsx server/index.ts &
SERVER_PID=$!

# Wait for server to start
sleep 3

# Check if server is running
if curl -s http://localhost:3001/api/health > /dev/null; then
    echo "✅ Backend server is running"
else
    echo "❌ Backend server failed to start"
    exit 1
fi

# Start the frontend
echo "🎨 Starting frontend on http://localhost:5173"
cd client && npm run dev &
CLIENT_PID=$!

echo ""
echo "================================================"
echo "✅ Daily Excelsior Proofing System is running!"
echo "================================================"
echo ""
echo "🌐 Open your browser to: http://localhost:5173"
echo ""
echo "📋 To stop the servers, press Ctrl+C"
echo ""

# Wait for interrupt
trap "kill $SERVER_PID $CLIENT_PID; exit 0" INT
wait
