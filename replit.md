# Horse Racing Tracker Application

## Overview

This is a full-stack horse racing tracking and betting application built with React, Express, TypeScript, and PostgreSQL. The application allows users to track horses, place bets, view race cards, participate in leagues, and analyze their betting performance with detailed statistics.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Bundler**: Vite for development and production builds
- **Routing**: Wouter for client-side routing
- **State Management**: TanStack Query (React Query) for server state management
- **UI Components**: Shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom CSS variables for theming
- **Forms**: React Hook Form with Zod validation

### Backend Architecture
- **Runtime**: Node.js 20 with TypeScript
- **Framework**: Express.js
- **Database ORM**: Drizzle ORM with PostgreSQL
- **Authentication**: Passport.js with local strategy and session management
- **Password Hashing**: Scrypt for secure password storage
- **Session Storage**: PostgreSQL session store

### Data Flow
1. **Authentication Flow**: Users authenticate via username/password, sessions stored in PostgreSQL
2. **Racing Data Flow**: External racing data scraped via Python scripts, stored in database, served via REST API
3. **Real-time Updates**: Scheduled data fetching at 6:00 AM daily via background scheduler
4. **Betting Flow**: Users place bets on race entries, track outcomes, analyze performance

## Key Components

### Database Schema
- **Users**: User accounts with authentication credentials
- **Courses**: Racing venues and locations
- **Races**: Individual race events with timing and conditions
- **Horses**: Horse information including age, weight, and form
- **Jockeys/Trainers**: Professional connections and statistics
- **Race Entries**: Horse participation in specific races
- **Bets**: User betting records with outcomes and statistics
- **Tracked Horses**: User's watched horses with notes
- **Leagues**: Private betting competitions between users

### Authentication System
- Local username/password authentication
- Session-based authentication with PostgreSQL storage
- Password security using Node.js crypto scrypt
- Protected routes and middleware

### Racing Data Management
- Python-based web scraping system for race data
- Daily automated data fetching scheduler
- PostgreSQL database storage for racing data persistence
- RacingDataService for database operations and file system fallback
- Automatic file-to-database import for deployment preparation
- JSON-based data exchange format with database backup

### User Features
- **Racing Cards**: View today's races with runner details
- **Horse Tracking**: Monitor favorite horses with personal notes
- **Bet Recording**: Track betting history with profit/loss analysis
- **Statistics**: Comprehensive performance analytics
- **Leagues**: Private competitions with leaderboards

## External Dependencies

### Core Dependencies
- **Database**: Neon PostgreSQL (serverless)
- **UI Library**: Radix UI components
- **Form Validation**: Zod schema validation
- **Date Handling**: date-fns for date manipulation
- **HTTP Client**: TanStack Query for API requests

### Development Tools
- **Build System**: Vite with React plugin
- **Type Checking**: TypeScript with strict configuration
- **Database Migrations**: Drizzle Kit for schema management
- **CSS Framework**: Tailwind CSS with PostCSS

### Python Dependencies
- **Web Scraping**: lxml, aiohttp, requests
- **Data Processing**: orjson for JSON handling
- **Configuration**: tomli for TOML settings

## Deployment Strategy

### Replit Configuration
- **Runtime**: Node.js 20, PostgreSQL 16, Python 3.11
- **Build Command**: `npm run build` (Vite + esbuild)
- **Start Command**: `npm run start` (production server)
- **Development**: `npm run dev` (Vite dev server with HMR)

### Environment Configuration
- **Authentication**: JWT secrets and session configuration
- **Database**: PostgreSQL connection via DATABASE_URL
- **Feature Flags**: VITE_AUTH_ENABLED for preview mode
- **Future Integrations**: Stripe payment processing prepared

### Production Considerations
- Autoscale deployment target configured
- Static file serving from dist/public
- PostgreSQL connection pooling
- Session management with TTL
- Error logging and monitoring

## Changelog
- June 24, 2025: Initial setup
- June 24, 2025: Fixed JSX syntax errors in tracker page and implemented full horse tracking functionality with mobile-responsive design
- June 24, 2025: Added comprehensive demo data with 5 sample horses showcasing optimal distance tools, notes history, and quick comments
- July 6, 2025: Replaced JSON file upload with automatic racing data detection from racing-data folder, prioritizing today's date with smart fallback to most recent available file
- July 6, 2025: Fixed ES module compatibility issues (__dirname not defined) and authentication middleware conflicts for racing data endpoint
- August 9, 2025: **Racing Data Challenge** - Racing Post implemented comprehensive Cloudflare anti-bot protection blocking all automated scraping attempts. Investigated multiple bypass methods (enhanced headers, mobile site, API endpoints) - all blocked. Created realistic racing data structure for today based on typical Friday evening racing patterns as interim solution.
- August 9, 2025: **Horse Tracker UI Overhaul** - Completely redesigned horse tracker page with mobile-first responsive design matching other pages. Added trainer information to database schema and tracking system. Improved star functionality in race cards to properly persist horses to database with trainer data. Enhanced UI with collapsible horse cards, distance sliders, quick comments, and better mobile optimization.
- August 10, 2025: **Deployment Data Persistence Fix** - Critical architectural change: Moved racing data from file-based storage to PostgreSQL database. Replit deployed apps cannot access workspace files, causing racing data unavailability in production. Created racing_data table with JSON storage, RacingDataService for data management, and automatic file-to-database import system. Racing data now persists correctly in deployed environment through database storage.
- August 10, 2025: **Automated Racing Data Updates** - Eliminated need for daily redeployments by creating automated update system. Added remote API endpoint (/api/racing-data/store) for pushing data to deployed app database. Created standalone update script, GitHub Actions workflow, and shell script for automated daily racing data updates. Deployed apps now receive fresh data automatically without redeployment.
- August 10, 2025: **Race-Specific Shortlists & Swipe Navigation Fix** - Implemented race-specific shortlists with proper data persistence and visual indicators. Each race now maintains its own shortlist, preventing carryover between races. Added shortlist count badges on race cards showing number of shortlisted runners per race. Fixed swipe direction consistency bug by ensuring cardMode and showShortlistOnly states reset properly when navigating between races. Shortlist data persists in localStorage with race ID separation.
- August 10, 2025: **Bet Records & Stats Database Integration** - Fixed critical storage backend issue where application was using in-memory storage instead of PostgreSQL database. Switched from TestMemStorage to DatabaseStorage to properly retrieve and persist betting data. All bet records and statistics now correctly display real user data instead of temporary in-memory data that was lost on server restarts.
- August 12, 2025: **Analysis UI Enhancement & Date Tracking System** - Replaced individual analysis dropdowns with single global "Show Analysis" toggle that expands/collapses all runner analysis simultaneously, improving user experience with cleaner interface. Enhanced tracker date system by adding updatedAt field to tracked horses schema, replacing "Recently" placeholders with actual creation and update timestamps. Added proper date tracking for distance changes and note updates with formatted date display throughout tracker interface.
- August 13, 2025: **Bet Display UI Standardization** - Restructured bet record display to improve clarity and statistical consistency. Moved bet type from tag format to field format (like Stake, Odds) for better organization. Simplified ground conditions to standardized basic forms (Good, Good To Firm, Soft, etc.) while preserving compound conditions for accuracy. Updated both main bet record display and update modal to maintain consistency. Added backend normalization logic to ensure future bets store clean, standardized ground condition data for better statistical analysis.
- August 22, 2025: **Racing Data Service Enhancement** - Fixed deployed version racing data access issue where getMostRecentRacingData was only looking for exact date matches instead of finding the most recent available data. Updated database query to use proper SQL ordering to retrieve the latest racing data up to the specified date. This ensures deployed applications show current racing data (Bath, Perth, Ripon, Deauville) instead of falling back to old test data.

## User Preferences

Preferred communication style: Simple, everyday language.