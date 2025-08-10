#!/bin/bash

# Daily racing data update script
# Run this as a cron job to automatically update your deployed app

# Configuration
DEPLOYMENT_URL="https://your-app.replit.app"  # Replace with your actual deployment URL
API_KEY=""  # Optional: Add API key if you implement authentication

# Get the directory where this script is located
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "🏇 Starting daily racing data update..."
echo "📅 Date: $(date)"
echo "🎯 Target: $DEPLOYMENT_URL"

# Navigate to project directory
cd "$SCRIPT_DIR"

# Run the update script
if command -v tsx >/dev/null 2>&1; then
    tsx server/update-racing-data.ts "$DEPLOYMENT_URL" "$API_KEY"
else
    echo "❌ tsx not found. Installing dependencies..."
    npm install
    npx tsx server/update-racing-data.ts "$DEPLOYMENT_URL" "$API_KEY"
fi

exit_code=$?

if [ $exit_code -eq 0 ]; then
    echo "✅ Racing data update completed successfully"
else
    echo "❌ Racing data update failed with exit code: $exit_code"
fi

echo "📊 Update process finished at: $(date)"
echo ""

exit $exit_code