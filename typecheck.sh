#!/bin/bash

echo "🔍 Running TypeScript type check..."
echo ""

echo "📁 Checking client..."
cd client
npx tsc --noEmit 2>&1 | tee /tmp/client-errors.txt | head -20
CLIENT_ERRORS=$(wc -l < /tmp/client-errors.txt)
cd ..

echo ""
echo "📁 Checking server..."
cd server
npx tsc --noEmit 2>&1 | tee /tmp/server-errors.txt | head -20
SERVER_ERRORS=$(wc -l < /tmp/server-errors.txt)
cd ..

echo ""
echo "================================"
echo "📊 Type Check Results"
echo "================================"
echo "Client errors: $CLIENT_ERRORS"
echo "Server errors: $SERVER_ERRORS"
echo ""

if [ "$CLIENT_ERRORS" -eq 0 ] && [ "$SERVER_ERRORS" -eq 0 ]; then
    echo "✅ All type checks passed!"
    exit 0
else
    echo "❌ Type errors found. Please review."
    exit 1
fi
