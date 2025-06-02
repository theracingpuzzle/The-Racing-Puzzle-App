import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertBetSchema, insertTrackedHorseSchema, insertHorseNoteSchema, insertFavoriteSchema, insertLeagueSchema, insertLeagueMemberSchema, insertHorseSchema, insertUserSchema } from "@shared/schema";
import { ZodError } from "zod";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { importRacingData } from "./import-racing-data";

// Environment detection
const IS_PRODUCTION = process.env.NODE_ENV === "production" || 
                     process.env.REPLIT_DOMAINS ||
                     process.env.REPL_ID;

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup authentication
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      if (!IS_PRODUCTION) {
        // Development mode: return demo user
        res.json({
          id: "1",
          email: "demo@example.com",
          firstName: "Demo",
          lastName: "User",
          profileImageUrl: "https://via.placeholder.com/40",
        });
        return;
      }

      const userId = req.user.claims.sub;
      const user = await storage.getUserById(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Legacy authentication routes (for development)
  app.post("/api/auth/register", async (req, res) => {
    if (IS_PRODUCTION) {
      return res.status(404).json({ message: "Not found" });
    }
    
    try {
      const { username, email, password } = req.body;
      
      // Check if user already exists
      const existingUser = await storage.getUserByUsername(username);
      if (existingUser) {
        return res.status(400).json({ message: "Username already exists" });
      }

      // Create initials from username
      const initials = username.substring(0, 2).toUpperCase();
      
      const newUser = await storage.createUser({
        username,
        email,
        password: hashedPassword,
        initials
      });

      // Generate JWT token
      const token = jwt.sign(
        { userId: newUser.id, username: newUser.username },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

      res.json({
        user: {
          id: newUser.id,
          username: newUser.username,
          email: newUser.email,
          initials: newUser.initials
        },
        token
      });
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid user data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create user" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      
      // Find user
      const user = await storage.getUserByUsername(username);
      if (!user) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      // Check password
      const validPassword = await bcrypt.compare(password, user.password);
      if (!validPassword) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      // Generate JWT token
      const token = jwt.sign(
        { userId: user.id, username: user.username },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

      res.json({
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          initials: user.initials
        },
        token
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to login" });
    }
  });

  app.get("/api/auth/me", authenticateToken, async (req, res) => {
    try {
      const user = await storage.getUser(req.user.userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.json({
        id: user.id,
        username: user.username,
        email: user.email,
        initials: user.initials,
        createdAt: user.createdAt
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Today's races - show races from the data file (2025-05-15)
  app.get("/api/races/today", async (req, res) => {
    try {
      // Use the date from your racing data file
      const raceDate = "2025-05-15";
      const races = await storage.getRacesByDate(raceDate);
      res.json(races);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch today's races" });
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

  // Get all courses
  app.get("/api/courses", async (req, res) => {
    try {
      const courses = await storage.getAllCourses();
      res.json(courses);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch courses" });
    }
  });

  // Create horse
  app.post("/api/horses", async (req, res) => {
    try {
      const horse = insertHorseSchema.parse(req.body);
      const newHorse = await storage.createHorse(horse);
      res.json(newHorse);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid horse data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create horse" });
    }
  });

  // User favorites
  app.get("/api/favorites/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const favorites = await storage.getUserFavorites(userId);
      res.json(favorites);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch favorites" });
    }
  });

  app.post("/api/favorites", async (req, res) => {
    try {
      const favorite = insertFavoriteSchema.parse(req.body);
      const newFavorite = await storage.addFavorite(favorite);
      res.json(newFavorite);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid favorite data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to add favorite" });
    }
  });

  app.delete("/api/favorites/:userId/:raceEntryId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const raceEntryId = parseInt(req.params.raceEntryId);
      await storage.removeFavorite(userId, raceEntryId);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to remove favorite" });
    }
  });

  // User bets
  app.get("/api/bets/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const bets = await storage.getUserBets(userId);
      res.json(bets);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch bets" });
    }
  });

  app.post("/api/bets", async (req, res) => {
    try {
      const bet = insertBetSchema.parse(req.body);
      const newBet = await storage.createBet(bet);
      res.json(newBet);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid bet data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create bet" });
    }
  });

  // Manual bet entry
  app.post("/api/bets/manual", async (req, res) => {
    try {
      const { userId, selection, racecourse, jockey, trainer, stake, betType, outcome, odds } = req.body;
      
      // Validate required fields
      if (!userId || !selection || !racecourse || !stake || !betType || !outcome) {
        return res.status(400).json({ 
          message: "Missing required fields: userId, selection, racecourse, stake, betType, outcome" 
        });
      }
      
      // Validate stake is positive number
      const stakeNum = parseFloat(stake);
      if (isNaN(stakeNum) || stakeNum <= 0) {
        return res.status(400).json({ message: "Stake must be a positive number" });
      }
      
      // Calculate payout for manual entries
      let payout = null;
      if ((outcome === "won" || outcome === "placed") && odds && odds !== "N/A") {
        let decimalOdds = 2.0;
        
        // Handle fractional odds (e.g., "2/1", "5/2")
        if (odds.includes('/')) {
          const [numerator, denominator] = odds.split('/').map(parseFloat);
          if (numerator && denominator) {
            decimalOdds = (numerator / denominator) + 1; // Convert to decimal odds
          }
        } else {
          // Handle decimal odds (e.g., "3.0")
          decimalOdds = parseFloat(odds.replace(/[^\d.]/g, '')) || 2.0;
        }
        
        if (outcome === "won") {
          payout = parseFloat(stake) * decimalOdds;
        } else if (outcome === "placed") {
          if (betType === "each_way") {
            // Each-way: place portion at 1/4 odds + stake back
            const placeOdds = ((decimalOdds - 1) / 4) + 1;
            payout = (parseFloat(stake) / 2) * placeOdds + (parseFloat(stake) / 2);
          } else {
            // Place bet: 1/4 of win odds
            const placeOdds = ((decimalOdds - 1) / 4) + 1;
            payout = parseFloat(stake) * placeOdds;
          }
        }
      }
      
      // Create a manual bet entry with the provided details
      const manualBet = {
        userId: parseInt(userId),
        raceEntryId: null, // Use null for manual entries
        stake: parseFloat(stake),
        odds: odds || "N/A",
        oddsDecimal: parseFloat(odds?.replace(/[^\d.]/g, '')) || 2.0,
        betType: betType,
        status: outcome, // "won", "lost", or "pending"
        payout: payout,
        horseName: selection,
        courseName: racecourse,
        jockeyName: jockey,
        trainerName: trainer,
        ground: "Unknown",
        raceTime: new Date(),
        raceName: "Manual Entry",
      };

      const newBet = await storage.createBet(manualBet);
      res.json(newBet);
    } catch (error) {
      console.error("Manual bet creation error:", error);
      res.status(500).json({ message: "Failed to create manual bet" });
    }
  });

  // Update bet outcome
  app.put("/api/bets/:betId", async (req, res) => {
    try {
      const { betId } = req.params;
      const { status, stake, odds, payout, actualHorseResult } = req.body;
      
      // Validate required fields for outcome updates
      if (status !== "pending" && !odds) {
        return res.status(400).json({ 
          message: "Odds are required when updating bet outcome" 
        });
      }
      
      // Get the current bet to check bet type
      const currentBet = await storage.getBetById(parseInt(betId));
      if (!currentBet) {
        return res.status(404).json({ message: "Bet not found" });
      }
      
      let calculatedPayout = payout;
      let monetaryStatus = status;
      let statisticalOutcome = status;
      
      // Handle special case: Win bet on a horse that placed
      if (currentBet.betType === "win" && actualHorseResult === "placed") {
        monetaryStatus = "lost"; // No payout for win bet
        statisticalOutcome = "placed"; // But count as placed for statistics
        calculatedPayout = 0;
      }
      
      // Auto-calculate payout if not provided and outcome is determined
      if (status !== "pending" && odds && !payout && monetaryStatus !== "lost") {
        const stakeAmount = stake || currentBet.stake;
        let decimalOdds = 2.0;
        
        // Parse odds (fractional or decimal)
        if (odds.includes('/')) {
          const [numerator, denominator] = odds.split('/').map(parseFloat);
          if (numerator && denominator) {
            decimalOdds = (numerator / denominator) + 1;
          }
        } else {
          decimalOdds = parseFloat(odds.replace(/[^\d.]/g, '')) || 2.0;
        }
        
        // Calculate payout based on monetary outcome
        if (monetaryStatus === "won") {
          calculatedPayout = stakeAmount * decimalOdds;
        } else if (monetaryStatus === "placed") {
          // Place payout calculation
          const placeOdds = ((decimalOdds - 1) / 4) + 1; // Standard 1/4 odds for place
          calculatedPayout = stakeAmount * placeOdds;
        } else if (monetaryStatus === "lost") {
          calculatedPayout = 0;
        }
      }
      
      await storage.updateBetOutcome(parseInt(betId), monetaryStatus, stake, odds, calculatedPayout, statisticalOutcome);
      res.json({ success: true });
    } catch (error) {
      console.error("Bet update error:", error);
      res.status(500).json({ message: "Failed to update bet" });
    }
  });

  // Tracked horses
  app.get("/api/tracked-horses/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const trackedHorses = await storage.getTrackedHorses(userId);
      res.json(trackedHorses);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch tracked horses" });
    }
  });

  app.post("/api/tracked-horses", async (req, res) => {
    try {
      const trackedHorse = insertTrackedHorseSchema.parse(req.body);
      const newTrackedHorse = await storage.createTrackedHorse(trackedHorse);
      res.json(newTrackedHorse);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid tracked horse data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to track horse" });
    }
  });

  app.delete("/api/tracked-horses/:id/:userId", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const userId = parseInt(req.params.userId);
      await storage.deleteTrackedHorse(id, userId);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to untrack horse" });
    }
  });

  // Horse notes
  app.post("/api/horse-notes", async (req, res) => {
    try {
      const note = insertHorseNoteSchema.parse(req.body);
      const newNote = await storage.createHorseNote(note);
      res.json(newNote);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid note data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create note" });
    }
  });

  // User statistics
  app.get("/api/stats/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const stats = await storage.getUserStats(userId);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch user statistics" });
    }
  });

  app.get("/api/stats/:userId/:category", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const category = req.params.category;
      
      // Validate userId
      if (isNaN(userId) || userId <= 0) {
        return res.status(400).json({ message: "Invalid user ID" });
      }
      
      // Validate category
      const validCategories = ["course", "ground", "jockey", "trainer", "horse"];
      if (!category || !validCategories.includes(category)) {
        return res.status(400).json({ 
          message: "Invalid category. Must be one of: " + validCategories.join(", "),
          validCategories 
        });
      }
      
      const stats = await storage.getUserStatsByCategory(userId, category);
      res.json(stats);
    } catch (error) {
      console.error("Category stats error:", error);
      res.status(500).json({ message: "Failed to fetch category statistics" });
    }
  });

  // Get detailed bet history with all recorded information
  app.get("/api/bets/:userId/detailed", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const bets = await storage.getUserBets(userId);
      
      // Return bets with denormalized data for easy filtering/analysis
      const detailedBets = bets.map(bet => ({
        id: bet.id,
        stake: bet.stake,
        odds: bet.odds,
        oddsDecimal: bet.oddsDecimal,
        betType: bet.betType,
        status: bet.status,
        payout: bet.payout,
        horseName: bet.horseName,
        courseName: bet.courseName,
        jockeyName: bet.jockeyName,
        trainerName: bet.trainerName,
        ground: bet.ground,
        raceTime: bet.raceTime,
        raceName: bet.raceName,
        createdAt: bet.createdAt,
        profit: bet.payout ? bet.payout - bet.stake : (bet.status === "lost" ? -bet.stake : 0)
      }));
      
      res.json(detailedBets);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch detailed bets" });
    }
  });

  // Leagues
  app.get("/api/leagues", async (req, res) => {
    try {
      const userId = parseInt(req.query.userId as string);
      if (!userId) {
        return res.status(400).json({ message: "User ID is required" });
      }
      const leagues = await storage.getUserLeagues(userId);
      res.json(leagues);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch leagues" });
    }
  });

  app.get("/api/leagues/standings/:leagueId", async (req, res) => {
    try {
      const leagueId = parseInt(req.params.leagueId);
      const standings = await storage.getLeagueStandings(leagueId);
      res.json(standings);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch league standings" });
    }
  });

  app.post("/api/leagues", async (req, res) => {
    try {
      const league = insertLeagueSchema.parse(req.body);
      const newLeague = await storage.createLeague(league);
      
      // Automatically add the creator as a member
      await storage.joinLeague({
        leagueId: newLeague.id,
        userId: league.createdBy
      });
      
      res.json(newLeague);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid league data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create league" });
    }
  });

  app.post("/api/leagues/join", async (req, res) => {
    try {
      const { inviteCode, userId } = req.body;
      
      if (!inviteCode || !userId) {
        return res.status(400).json({ message: "Invite code and user ID are required" });
      }

      // Find league by invite code
      const league = await storage.getLeagueByInviteCode(inviteCode);
      if (!league) {
        return res.status(404).json({ message: "League not found with this invite code" });
      }

      // Check if user is already a member
      const existingMember = await storage.getLeagueMember(league.id, userId);
      if (existingMember) {
        return res.status(400).json({ message: "You are already a member of this league" });
      }

      // Join the league
      const member = { leagueId: league.id, userId };
      const newMember = await storage.joinLeague(member);
      res.json({ league, member: newMember });
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid member data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to join league" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
