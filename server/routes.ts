import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertBetSchema, insertTrackedHorseSchema, insertHorseNoteSchema, insertFavoriteSchema, insertLeagueSchema, insertLeagueMemberSchema, insertHorseSchema, insertUserSchema } from "@shared/schema";
import { ZodError } from "zod";
import { setupAuth, isAuthenticated } from "./auth";
import { importRacingData } from "./import-racing-data";
import { getScheduler } from "./scheduler";
import { RacingDataService } from "./racing-data-service";
import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Helper function to normalize ground conditions to basic forms
function normalizeGroundCondition(groundString: string): string {
  if (!groundString) return "Unknown";
  
  // Remove prefixes like "TURF:", "POLYTRACK:", etc.
  let ground = groundString;
  if (ground.includes(':')) {
    ground = ground.split(':')[1].trim();
  }
  
  // Take first part before comma or detailed description
  ground = ground.split(',')[0].trim();
  
  // Keep common compound conditions but standardize capitalization
  const lowerGround = ground.toLowerCase();
  
  // Check for compound conditions first
  if (lowerGround.includes('good to firm')) return 'Good To Firm';
  if (lowerGround.includes('firm to hard')) return 'Firm To Hard';
  if (lowerGround.includes('good to soft')) return 'Good To Soft';
  if (lowerGround.includes('soft to heavy')) return 'Soft To Heavy';
  
  // Then check for single conditions
  if (lowerGround.includes('good')) return 'Good';
  if (lowerGround.includes('soft')) return 'Soft';
  if (lowerGround.includes('firm')) return 'Firm';
  if (lowerGround.includes('heavy')) return 'Heavy';
  if (lowerGround.includes('hard')) return 'Hard';
  if (lowerGround.includes('yielding')) return 'Yielding';
  
  // Return first meaningful part if unrecognized
  return ground.split(' ').slice(0, 3).join(' ') || "Unknown";
}

// Helper function to normalize distance for statistical consistency
function normalizeDistance(distance: string): string {
  if (!distance) return "Unknown";
  
  // Extract components using regex - handle various formats
  const match = distance.match(/(?:(\d+)m)?(?:(\d+)f)?(?:(\d+)y)?/);
  if (!match || (!match[1] && !match[2] && !match[3])) {
    return distance; // Return original if no pattern matches
  }
  
  const miles = parseInt(match[1] || "0");
  const furlongs = parseInt(match[2] || "0");
  const yards = parseInt(match[3] || "0");
  
  // Convert yards to furlongs for rounding (220 yards = 1 furlong)
  // Round to nearest furlong if yards >= 110 (half furlong)
  let totalFurlongs = furlongs;
  if (yards >= 110) {
    totalFurlongs += 1;
  }
  
  // Handle furlong overflow (8 furlongs = 1 mile)
  let totalMiles = miles;
  if (totalFurlongs >= 8) {
    totalMiles += Math.floor(totalFurlongs / 8);
    totalFurlongs = totalFurlongs % 8;
  }
  
  // Format the result
  if (totalMiles > 0 && totalFurlongs > 0) {
    return `${totalMiles}m${totalFurlongs}f`;
  } else if (totalMiles > 0) {
    return `${totalMiles}m`;
  } else {
    return `${totalFurlongs}f`;
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Initialize racing data service
  const racingDataService = new RacingDataService();
  
  // Public endpoints that don't require authentication
  
  // Automatic racing data detection endpoint (before auth middleware)
  app.get("/api/racing-data/auto", async (req, res) => {
    try {
      // Get today's date in YYYY-MM-DD format
      const today = new Date().toISOString().split('T')[0];
      
      // Try today's data first
      let result = await RacingDataService.getRacingData(today);
      
      if (!result) {
        // Get most recent data available
        result = await RacingDataService.getMostRecentRacingData(today);
      }
      
      if (!result) {
        return res.status(404).json({ 
          message: "No racing data available",
          dataSource: "No Data Available"
        });
      }
      
      // Check for scraping errors and inform the frontend
      if (result.data.error) {
        return res.status(200).json({
          data: result.data,
          dataSource: `${result.dataSource} - Scraping Failed`,
          fileDate: result.fileDate,
          error: result.data.error
        });
      }
      
      res.json({
        data: result.data,
        dataSource: result.dataSource,
        fileDate: result.fileDate
      });
      
    } catch (error) {
      console.error("Error loading racing data:", error);
      res.status(500).json({ message: "Failed to load racing data", error: error instanceof Error ? error.message : String(error) });
    }
  });

  // Manual trigger endpoint for testing scraper (before auth middleware)
  app.post("/api/racing-data/fetch", async (req, res) => {
    try {
      const scheduler = getScheduler();
      if (!scheduler) {
        return res.status(500).json({ message: "Scheduler not available" });
      }
      
      console.log("Manual racing data fetch triggered...");
      
      // Set a timeout for the fetch operation to prevent hanging
      const fetchPromise = scheduler.fetchManually();
      const timeoutPromise = new Promise<boolean>((_, reject) => {
        setTimeout(() => reject(new Error("Fetch operation timed out after 30 seconds")), 30000);
      });
      
      const success = await Promise.race([fetchPromise, timeoutPromise]);
      
      if (success) {
        res.json({ 
          success: true, 
          message: "Racing data fetched successfully" 
        });
      } else {
        res.status(500).json({ 
          success: false, 
          message: "Failed to fetch racing data" 
        });
      }
    } catch (error) {
      console.error("Error in manual fetch:", error);
      res.status(500).json({ 
        success: false, 
        message: error instanceof Error ? error.message : "Error triggering manual fetch"
      });
    }
  });

  // Import file-based racing data to database (for deployment preparation)
  app.post("/api/racing-data/import", async (req, res) => {
    try {
      await RacingDataService.importFileDataToDatabase();
      res.json({ 
        success: true, 
        message: "File-based racing data imported to database successfully" 
      });
    } catch (error) {
      console.error("Import error:", error);
      res.status(500).json({ 
        success: false, 
        message: "Failed to import racing data",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });

  // Store racing data directly to database (for remote updates)
  app.post("/api/racing-data/store", async (req, res) => {
    try {
      const { date, data, source = "remote_update" } = req.body;
      
      if (!date || !data) {
        return res.status(400).json({ 
          success: false, 
          message: "Date and data are required" 
        });
      }
      
      await RacingDataService.storeRacingData(date, data, source);
      res.json({ 
        success: true, 
        message: `Racing data stored successfully for ${date}` 
      });
    } catch (error) {
      console.error("Store error:", error);
      res.status(500).json({ 
        success: false, 
        message: "Failed to store racing data",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });

  // Setup authentication
  setupAuth(app);

  // Today's races - automatically use today's date
  app.get("/api/races/today", async (req, res) => {
    try {
      // Get today's date in YYYY-MM-DD format
      const today = new Date().toISOString().split('T')[0];
      console.log(`🏇 Fetching races for: ${today}`);

      let racesWithEntries = await storage.getRacesByDate(today);

      // If no races found for today, try to import data first
      if (!racesWithEntries || racesWithEntries.length === 0) {
        console.log("📊 No races found for today, attempting import...");

        try {
          const importResult = await importRacingData(); // This will now look for today's file
          console.log("✅ Import completed:", importResult);

          // Try again after import
          racesWithEntries = await storage.getRacesByDate(today);
        } catch (importError) {
          console.error("❌ Import failed:", importError);
          // Still return empty array instead of error so frontend doesn't break
          return res.json([]);
        }
      }

      res.json(racesWithEntries || []);
    } catch (error) {
      console.error("Error fetching races:", error);
      res.status(500).json({ message: "Failed to fetch races" });
    }
  });

  // Get all courses
  app.get("/api/courses", async (req, res) => {
    try {
      const courses = await storage.getAllCourses();
      res.json(courses);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch courses" });
    }
  });

  // Get race by ID
  app.get("/api/races/:id", async (req, res) => {
    try {
      const raceId = parseInt(req.params.id);
      const race = await storage.getRaceById(raceId);
      if (!race) {
        return res.status(404).json({ message: "Race not found" });
      }
      res.json(race);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch race" });
    }
  });

  // Get user bets
  app.get("/api/bets/:userId", async (req: any, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const bets = await storage.getUserBets(userId);
      res.json(bets);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch bets" });
    }
  });

  // Create a new bet
  app.post("/api/bets", async (req: any, res) => {
    try {
      // Convert raceTime string to Date object before validation
      if (req.body.raceTime && typeof req.body.raceTime === 'string') {
        req.body.raceTime = new Date(req.body.raceTime);
      }
      
      const betData = insertBetSchema.parse(req.body);
      
      // Extract ground conditions from racing data if courseName is provided
      let groundCondition = "Unknown";
      if (betData.courseName) {
        try {
          // Use the same logic as the /api/racing-data/auto endpoint
          const today = new Date().toISOString().split('T')[0];
          let racingData = await RacingDataService.getRacingData(today);
          
          if (!racingData) {
            racingData = await RacingDataService.getMostRecentRacingData(today);
          }
          
          if (!racingData) {
            console.log("No racing data available");
            groundCondition = "Unknown";
          } else {
            console.log("Racing data found, searching for", betData.courseName);
            
            // Search for the course across all countries
            for (const [country, venues] of Object.entries(racingData.data)) {
              if (venues && typeof venues === 'object' && (venues as Record<string, any>)[betData.courseName]) {
                console.log(`Found venue ${betData.courseName} in ${country}`);
                // Get the first race at this venue to extract ground conditions
                const raceData = Object.values((venues as any)[betData.courseName])[0] as any;
                console.log(`Race data going_detailed:`, raceData?.going_detailed);
                
                if (raceData?.going_detailed) {
                  // Extract ground condition from going_detailed field
                  let going = raceData.going_detailed;
                  // Remove TURF: prefix if present
                  if (going.includes("TURF:")) {
                    going = going.split("TURF:")[1].trim();
                  }
                  // Remove POLYTRACK: or TAPETA: prefix if present
                  if (going.includes("POLYTRACK:") || going.includes("TAPETA:")) {
                    going = going.split(":")[1].trim();
                  }
                  // Normalize the ground condition
                  groundCondition = normalizeGroundCondition(going);
                  console.log(`Extracted and normalized ground condition: ${groundCondition}`);
                  break;
                } else if (raceData?.ground) {
                  groundCondition = normalizeGroundCondition(raceData.ground);
                  console.log(`Using and normalized ground field: ${groundCondition}`);
                  break;
                }
              }
            }
          }
        } catch (error) {
          console.error("Failed to extract ground conditions:", error);
          // Continue with "Unknown" if data extraction fails
        }
      }
      
      console.log(`Creating bet with ground condition: ${groundCondition} for course: ${betData.courseName}`);
      
      const bet = await storage.createBet({
        ...betData,
        ground: groundCondition,
        distance: normalizeDistance(betData.distance || ""),
        userId: 1, // Use default user ID since no auth
      });
      res.json(bet);
    } catch (error) {
      console.error("Bet creation error:", error);
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid bet data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create bet" });
    }
  });

  // Update bet outcome
  app.put("/api/bets/:id", async (req: any, res) => {
    try {
      const betId = parseInt(req.params.id);
      const { status, stake, odds, payout, actualHorseResult } = req.body;

      // Validate that odds are provided for outcome updates
      if (status !== "pending" && !odds) {
        return res.status(400).json({ 
          message: "Odds are required when updating bet outcomes for automatic payout calculation" 
        });
      }

      // Get the bet to check its type
      const bet = await storage.getBetById(betId);
      if (!bet) {
        return res.status(404).json({ message: "Bet not found" });
      }

      // Calculate payout and determine status based on bet type and actual result
      let calculatedPayout = payout;
      let finalStatus = status;
      let statisticalOutcome = status;

      if (bet.betType === "insure" && actualHorseResult) {
        // Handle insure bet logic
        if (actualHorseResult === "won") {
          // Horse won - pay full odds
          finalStatus = "won";
          const decimalOdds = odds.includes("/") 
            ? (parseFloat(odds.split("/")[0]) / parseFloat(odds.split("/")[1])) + 1
            : parseFloat(odds);
          calculatedPayout = parseFloat(stake) * decimalOdds;
          statisticalOutcome = "won";
        } else if (actualHorseResult === "placed") {
          // Horse placed - return stake (void bet)
          finalStatus = "void";
          calculatedPayout = parseFloat(stake); // Return stake
          statisticalOutcome = "placed"; // For statistics tracking
        } else {
          // Horse lost - bet loses
          finalStatus = "lost";
          calculatedPayout = 0;
          statisticalOutcome = "lost";
        }
      } else {
        // Regular bet logic
        if (!calculatedPayout && odds && stake && (status === "won" || status === "placed")) {
          const decimalOdds = odds.includes("/") 
            ? (parseFloat(odds.split("/")[0]) / parseFloat(odds.split("/")[1])) + 1
            : parseFloat(odds);
          calculatedPayout = parseFloat(stake) * decimalOdds;
        }

        finalStatus = status;
        
        // Determine statistical outcome for Win bets on placed horses
        if (actualHorseResult === "placed" && status === "lost") {
          statisticalOutcome = "placed"; // For statistics tracking
        }
      }

      await storage.updateBetOutcome(betId, finalStatus, stake, odds, calculatedPayout, statisticalOutcome);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to update bet" });
    }
  });

  // Get pending bets count
  app.get("/api/bets", async (req: any, res) => {
    try {
      const userId = 1; // Use default user ID
      const bets = await storage.getUserBets(userId);
      const pendingBets = bets.filter(bet => bet.status === "pending");
      res.json(pendingBets.length);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch pending bets" });
    }
  });

  // Create horse
  app.post("/api/horses", async (req: any, res) => {
    try {
      const horseData = insertHorseSchema.parse(req.body);
      const horse = await storage.createHorse(horseData);
      res.json(horse);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid horse data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create horse" });
    }
  });

  // Get tracked horses (simplified endpoint)
  app.get("/api/tracked-horses", async (req: any, res) => {
    try {
      const userId = 1; // Temporary demo user ID
      const trackedHorses = await storage.getTrackedHorses(userId);
      res.json(trackedHorses);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch tracked horses" });
    }
  });

  // Get tracked horses by user ID (keep for compatibility)
  app.get("/api/tracked-horses/:userId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const authenticatedUserId = req.user.id;
      
      // Ensure users can only access their own tracked horses
      if (userId !== authenticatedUserId) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const trackedHorses = await storage.getTrackedHorses(userId);
      res.json(trackedHorses);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch tracked horses" });
    }
  });

  // Add tracked horse
  app.post("/api/tracked-horses", async (req: any, res) => {
    try {
      const trackedHorseData = insertTrackedHorseSchema.parse(req.body);
      const trackedHorse = await storage.createTrackedHorse({
        ...trackedHorseData,
        userId: 1, // Temporary demo user ID
      });
      res.json(trackedHorse);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid tracked horse data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to add tracked horse" });
    }
  });

  // Update tracked horse
  app.put("/api/tracked-horses/:id/distance", async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      const { optimalDistance } = req.body;
      
      const updated = await storage.updateTrackedHorse(id, { 
        optimalDistance: optimalDistance,
        updatedAt: new Date()
      });
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to update tracked horse" });
    }
  });

  // Remove tracked horse
  app.delete("/api/tracked-horses/:id", async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      const userId = 1; // Temporary demo user ID
      await storage.deleteTrackedHorse(id, userId);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to remove tracked horse" });
    }
  });

  // Update tracked horse notes
  app.put("/api/tracked-horses/:id/notes", async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      const { notes } = req.body;
      
      const updated = await storage.updateTrackedHorse(id, { 
        notes: notes,
        updatedAt: new Date()
      });
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to update tracked horse notes" });
    }
  });

  // Add horse note
  app.post("/api/horse-notes", async (req: any, res) => {
    try {
      const noteData = insertHorseNoteSchema.parse(req.body);
      const note = await storage.createHorseNote(noteData);
      
      // Update the tracked horse's updatedAt timestamp
      await storage.updateTrackedHorse(noteData.trackedHorseId, {
        updatedAt: new Date()
      });
      
      res.json(note);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid note data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to add note" });
    }
  });

  // Get favorites
  app.get("/api/favorites", async (req, res) => {
    try {
      const userId = 1; // Hardcoded for development
      const favorites = await storage.getUserFavorites(userId);
      res.json(favorites);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch favorites" });
    }
  });

  // Add favorite
  app.post("/api/favorites", async (req: any, res) => {
    try {
      const favoriteData = insertFavoriteSchema.parse(req.body);
      const favorite = await storage.addFavorite(favoriteData);
      res.json(favorite);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid favorite data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to add favorite" });
    }
  });

  // Remove favorite
  app.delete("/api/favorites", async (req: any, res) => {
    try {
      const { raceEntryId } = req.body;
      const userId = 1; // Use default user ID
      await storage.removeFavorite(userId, raceEntryId);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to remove favorite" });
    }
  });

  // Get user statistics
  app.get("/api/stats/:userId", async (req: any, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const stats = await storage.getUserStats(userId);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  // Get user statistics by category
  app.get("/api/stats/:userId/:category", async (req: any, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const category = req.params.category;
      const stats = await storage.getUserStatsByCategory(userId, category);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch category stats" });
    }
  });

  // Get distance statistics
  app.get("/api/stats/:userId/distances", async (req: any, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const stats = await storage.getUserStatsByCategory(userId, 'distances');
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch distance stats" });
    }
  });

  // Get ground conditions statistics
  app.get("/api/stats/:userId/ground", async (req: any, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const stats = await storage.getUserStatsByCategory(userId, 'ground');
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch ground stats" });
    }
  });

  // Get leagues
  app.get("/api/leagues", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const leagues = await storage.getUserLeagues(userId);
      res.json(leagues);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch leagues" });
    }
  });

  // Create league
  app.post("/api/leagues", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const leagueData = { ...insertLeagueSchema.parse(req.body), createdBy: userId };
      const league = await storage.createLeague(leagueData);
      
      // Automatically add the creator as a member
      await storage.joinLeague({
        userId: userId,
        leagueId: league.id,
      });
      
      res.json(league);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid league data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create league" });
    }
  });

  // Join league
  app.post("/api/leagues/join", isAuthenticated, async (req: any, res) => {
    try {
      const memberData = insertLeagueMemberSchema.parse(req.body);
      const member = await storage.joinLeague(memberData);
      res.json(member);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid member data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to join league" });
    }
  });

  // Get league standings
  app.get("/api/leagues/standings", async (req, res) => {
    try {
      const leagueId = 1; // Hardcoded for development
      const standings = await storage.getLeagueStandings(leagueId);
      res.json(standings);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch standings" });
    }
  });

  // Import racing data endpoint
  app.post("/api/import-racing-data", async (req, res) => {
    try {
      await importRacingData();
      res.json({ message: "Racing data imported successfully" });
    } catch (error) {
      console.error("Import error:", error);
      res.status(500).json({ message: "Failed to import racing data" });
    }
  });

  // Racing data scheduler endpoints
  app.get("/api/racing-data/status", isAuthenticated, async (req: any, res) => {
    try {
      const scheduler = getScheduler();
      if (scheduler) {
        res.json({
          status: "active",
          message: "Daily racing data fetch scheduled for 6:00 AM",
          nextFetch: new Date(Date.now() + (24 * 60 * 60 * 1000)).toISOString().split('T')[0] + "T06:00:00.000Z"
        });
      } else {
        res.json({
          status: "inactive",
          message: "Racing data scheduler is not running"
        });
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to check scheduler status" });
    }
  });

  app.post("/api/racing-data/fetch", isAuthenticated, async (req: any, res) => {
    try {
      const scheduler = getScheduler();
      if (scheduler) {
        const success = await scheduler.fetchManually();
        if (success) {
          res.json({ 
            success: true, 
            message: "Racing data fetched and imported successfully" 
          });
        } else {
          res.json({ 
            success: false, 
            message: "Racing data fetch completed but some issues occurred" 
          });
        }
      } else {
        res.status(500).json({ message: "Scheduler not available" });
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch racing data" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}