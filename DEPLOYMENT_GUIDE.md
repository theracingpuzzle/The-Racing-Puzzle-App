# Racing Data Deployment Guide

## Problem Solved

**Issue**: Replit deployed apps cannot access workspace files, causing racing data to be unavailable in production.

**Solution**: Moved racing data from file-based storage to PostgreSQL database with automated update system.

## How It Works Now

### Development Environment
- Racing data stored in both files (`server/racing-data/*.json`) and database
- API loads from database first, with file system fallback
- Automatic import of files to database on startup

### Production Environment  
- Racing data served entirely from PostgreSQL database
- No dependency on workspace files
- Persistent storage that survives deployments

## Automated Daily Updates

### Option 1: GitHub Actions (Recommended)
1. Fork/clone this repository to GitHub
2. Set up repository variables:
   - `DEPLOYMENT_URL`: Your Replit app URL (e.g., `https://your-app.replit.app`)
3. Optionally set up secrets:
   - `RACING_DATA_API_KEY`: API key for authentication (if implemented)
4. GitHub Actions will automatically run daily at 6:00 AM UTC

### Option 2: Cron Job (Server-based)
```bash
# Edit crontab
crontab -e

# Add this line to run daily at 6:00 AM
0 6 * * * /path/to/your/project/update-racing-data.sh

# Make sure to update the deployment URL in the script
```

### Option 3: Manual Updates
```bash
# Run the update script manually
./update-racing-data.sh

# Or use the TypeScript version directly
npx tsx server/update-racing-data.ts https://your-app.replit.app
```

## API Endpoints

### Get Racing Data
```
GET /api/racing-data/auto
```
Returns racing data from database (with file fallback in development)

### Store Racing Data
```
POST /api/racing-data/store
Content-Type: application/json

{
  "date": "2025-08-10",
  "data": { /* racing data object */ },
  "source": "automated_update"
}
```

### Import Files to Database
```
POST /api/racing-data/import
```
Imports all racing data files to database (development only)

## Setup Instructions

### 1. Deploy Your App
Deploy your app to Replit as normal. The database will be empty initially.

### 2. Import Existing Data
After deployment, import your existing racing data files:
```bash
curl -X POST https://your-app.replit.app/api/racing-data/import
```

### 3. Set Up Automated Updates
Choose one of the automation options above to keep your data fresh.

### 4. Verify Everything Works
Check that your deployed app shows racing data:
```bash
curl https://your-app.replit.app/api/racing-data/auto
```

## Benefits

✅ **No More Redeployments**: Racing data updates automatically without touching your code
✅ **Production Persistence**: Data survives app restarts and redeployments  
✅ **Backup Strategy**: Files still exist in development for backup
✅ **Flexible Updates**: Multiple ways to update data (GitHub Actions, cron, manual)
✅ **Database Performance**: Faster data access from PostgreSQL vs file system

## Troubleshooting

### Racing Data Not Showing
1. Check if data exists in database:
   ```sql
   SELECT COUNT(*) FROM racing_data;
   ```
2. Import data manually:
   ```bash
   curl -X POST https://your-app.replit.app/api/racing-data/import
   ```

### Automated Updates Failing
1. Check GitHub Actions logs
2. Verify deployment URL is correct
3. Test manual update:
   ```bash
   npx tsx server/update-racing-data.ts https://your-app.replit.app
   ```

### Database Issues
1. Ensure PostgreSQL is provisioned in Replit
2. Check DATABASE_URL environment variable
3. Run database migrations:
   ```bash
   npm run db:push
   ```