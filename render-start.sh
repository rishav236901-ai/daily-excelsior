#!/bin/bash

# Create directories
mkdir -p /tmp/uploads /tmp/temp

# Build TypeScript
npm run server:build

# Start the server
node dist/server/index.js
