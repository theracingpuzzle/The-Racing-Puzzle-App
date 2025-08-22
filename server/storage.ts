import {
  users, courses, races, horses, jockeys, trainers, raceEntries, trackedHorses,
  horseNotes, bets, favorites, leagues, leagueMembers,
  type User, type InsertUser, type Course, type InsertCourse,
  type Race, type InsertRace, type Horse, type InsertHorse,
  type Jockey, type InsertJockey, type Trainer, type InsertTrainer,
  type RaceEntry, type InsertRaceEntry, type TrackedHorse, type InsertTrackedHorse,
  type HorseNote, type InsertHorseNote, type Bet, type InsertBet,
  type Favorite, type InsertFavorite, type League, type InsertLeague,
  type LeagueMember, type InsertLeagueMember, type RaceWithEntries,
  type BetWithDetails, type LeagueWithMembers, type TrackedHorseWithDetails
} from "@shared/schema";
import { db } from "./db";
import { eq, and } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  upsertUser(user: any): Promise<User>;

  // Courses
  getAllCourses(): Promise<Course[]>;
  createCourse(course: InsertCourse): Promise<Course>;

  // Races
  getRacesByDate(date: string): Promise<RaceWithEntries[]>;
  getRaceById(id: number): Promise<RaceWithEntries | undefined>;
  createRace(race: InsertRace): Promise<Race>;
  updateRaceStatus(raceId: number, status: string): Promise<void>;

  // Horses
  createHorse(horse: InsertHorse): Promise<Horse>;
  getHorseById(id: number): Promise<Horse | undefined>;

  // Jockeys & Trainers
  createJockey(jockey: InsertJockey): Promise<Jockey>;
  createTrainer(trainer: InsertTrainer): Promise<Trainer>;

  // Race Entries
  createRaceEntry(entry: InsertRaceEntry): Promise<RaceEntry>;
  updateRaceEntryPosition(entryId: number, position: number): Promise<void>;

  // Tracked Horses
  getTrackedHorses(userId: number): Promise<TrackedHorseWithDetails[]>;
  createTrackedHorse(trackedHorse: InsertTrackedHorse): Promise<TrackedHorse>;
  updateTrackedHorse(id: number, updates: Partial<TrackedHorse>): Promise<TrackedHorse | undefined>;
  deleteTrackedHorse(id: number, userId: number): Promise<void>;

  // Horse Notes
  createHorseNote(note: InsertHorseNote): Promise<HorseNote>;

  // Bets
  getUserBets(userId: number): Promise<BetWithDetails[]>;
  getBetById(betId: number): Promise<Bet | undefined>;
  createBet(bet: InsertBet): Promise<Bet>;
  updateBetResult(betId: number, status: string, payout?: number): Promise<void>;
  updateBetOutcome(betId: number, status: string, stake?: number, odds?: string, payout?: number, statisticalOutcome?: string): Promise<void>;

  // Favorites
  getUserFavorites(userId: number): Promise<Favorite[]>;
  addFavorite(favorite: InsertFavorite): Promise<Favorite>;
  removeFavorite(userId: number, raceEntryId: number): Promise<void>;

  // Leagues
  getUserLeagues(userId: number): Promise<LeagueWithMembers[]>;
  getLeagueById(id: number): Promise<LeagueWithMembers | undefined>;
  getLeagueByInviteCode(inviteCode: string): Promise<League | undefined>;
  getLeagueMember(leagueId: number, userId: number): Promise<LeagueMember | undefined>;
  createLeague(league: InsertLeague): Promise<League>;
  joinLeague(member: InsertLeagueMember): Promise<LeagueMember>;
  getLeagueStandings(leagueId: number): Promise<any[]>;

  // Statistics
  getUserStats(userId: number): Promise<any>;
  getUserStatsByCategory(userId: number, category: string): Promise<any[]>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private courses: Map<number, Course>;
  private races: Map<number, Race>;
  private horses: Map<number, Horse>;
  private jockeys: Map<number, Jockey>;
  private trainers: Map<number, Trainer>;
  private raceEntries: Map<number, RaceEntry>;
  private trackedHorses: Map<number, TrackedHorse>;
  private horseNotes: Map<number, HorseNote>;
  private bets: Map<number, Bet>;
  private favorites: Map<number, Favorite>;
  private leagues: Map<number, League>;
  private leagueMembers: Map<number, LeagueMember>;
  
  private currentId: number;

  constructor() {
    this.users = new Map();
    this.courses = new Map();
    this.races = new Map();
    this.horses = new Map();
    this.jockeys = new Map();
    this.trainers = new Map();
    this.raceEntries = new Map();
    this.trackedHorses = new Map();
    this.horseNotes = new Map();
    this.bets = new Map();
    this.favorites = new Map();
    this.leagues = new Map();
    this.leagueMembers = new Map();
    this.currentId = 1;
    
    this.seedData();
  }

  private seedData() {
    // Create sample data for the application
    
    // Users
    const user1: User = {
      id: this.currentId++,
      username: "test",
      email: "test@example.com", 
      password: "test123",
      initials: "TE",
      createdAt: new Date(),
    };
    this.users.set(user1.id, user1);

    // Courses
    const cheltenham: Course = { id: this.currentId++, name: "Cheltenham", location: "Gloucestershire" };
    const kempton: Course = { id: this.currentId++, name: "Kempton", location: "Surrey" };
    const newmarket: Course = { id: this.currentId++, name: "Newmarket", location: "Suffolk" };
    
    this.courses.set(cheltenham.id, cheltenham);
    this.courses.set(kempton.id, kempton);
    this.courses.set(newmarket.id, newmarket);

    // Horses
    const horses = [
      { id: this.currentId++, name: "Thunder Bay", age: 4, weight: "9-0", form: "1-3-2" },
      { id: this.currentId++, name: "Royal Ascent", age: 3, weight: "8-12", form: "2-1-1" },
      { id: this.currentId++, name: "Silver Streak", age: 5, weight: "9-3", form: "4-6-3" },
      { id: this.currentId++, name: "Lightning Bold", age: 4, weight: "9-7", form: "1-2-1" },
      { id: this.currentId++, name: "Golden Arrow", age: 3, weight: "8-10", form: "3-1-2" },
    ];
    
    horses.forEach(horse => this.horses.set(horse.id, horse));

    // Jockeys
    const jockeys = [
      { id: this.currentId++, name: "R. Moore" },
      { id: this.currentId++, name: "W. Buick" },
      { id: this.currentId++, name: "T. Marquand" },
      { id: this.currentId++, name: "L. Dettori" },
      { id: this.currentId++, name: "H. Doyle" },
    ];
    
    jockeys.forEach(jockey => this.jockeys.set(jockey.id, jockey));

    // Trainers
    const trainers = [
      { id: this.currentId++, name: "A. O'Brien" },
      { id: this.currentId++, name: "C. Appleby" },
      { id: this.currentId++, name: "M. Johnston" },
      { id: this.currentId++, name: "J. Gosden" },
      { id: this.currentId++, name: "W. Haggas" },
    ];
    
    trainers.forEach(trainer => this.trainers.set(trainer.id, trainer));

    // Races
    const today = new Date();
    const race1: Race = {
      id: this.currentId++,
      courseId: cheltenham.id,
      raceNumber: 3,
      name: "Maiden Stakes",
      distance: "1m 2f",
      class: "Class 5",
      ground: "Good",
      raceTime: new Date(today.getTime() + 30 * 60000), // 30 minutes from now
      status: "upcoming",
    };
    
    const race2: Race = {
      id: this.currentId++,
      courseId: cheltenham.id,
      raceNumber: 4,
      name: "Handicap Stakes",
      distance: "7f",
      class: "Class 3",
      ground: "Good to Firm",
      raceTime: new Date(today.getTime() + 65 * 60000), // 65 minutes from now
      status: "upcoming",
    };
    
    this.races.set(race1.id, race1);
    this.races.set(race2.id, race2);

    // Race Entries
    const entries = [
      {
        id: this.currentId++,
        raceId: race1.id,
        horseId: horses[0].id,
        jockeyId: jockeys[0].id,
        trainerId: trainers[0].id,
        runnerNumber: 7,
        odds: "5/1",
        oddsDecimal: 6.0,
        silkUrl: null,
        comments: null,
        position: null,
      },
      {
        id: this.currentId++,
        raceId: race1.id,
        horseId: horses[1].id,
        jockeyId: jockeys[1].id,
        trainerId: trainers[1].id,
        runnerNumber: 3,
        odds: "9/2",
        oddsDecimal: 5.5,
        silkUrl: null,
        comments: null,
        position: null,
      },
      {
        id: this.currentId++,
        raceId: race1.id,
        horseId: horses[2].id,
        jockeyId: jockeys[2].id,
        trainerId: trainers[2].id,
        runnerNumber: 12,
        odds: "15/1",
        oddsDecimal: 16.0,
        silkUrl: null,
        comments: null,
        position: null,
      },
      {
        id: this.currentId++,
        raceId: race2.id,
        horseId: horses[3].id,
        jockeyId: jockeys[3].id,
        trainerId: trainers[3].id,
        runnerNumber: 1,
        odds: "7/2",
        oddsDecimal: 4.5,
        silkUrl: null,
        comments: null,
        position: null,
      },
    ];
    
    entries.forEach(entry => this.raceEntries.set(entry.id, entry));
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.username === username);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentId++;
    const user: User = { ...insertUser, id, createdAt: new Date() };
    this.users.set(id, user);
    return user;
  }

  async upsertUser(userData: any): Promise<User> {
    // Simple implementation for production auth support
    const existingUser = Array.from(this.users.values()).find(u => u.email === userData.email);
    if (existingUser) {
      return existingUser;
    }
    
    const id = this.currentId++;
    const user: User = {
      id,
      username: userData.email?.split('@')[0] || 'user',
      email: userData.email || '',
      password: '', // Not used in production auth
      initials: userData.firstName?.charAt(0) + userData.lastName?.charAt(0) || 'U',
      createdAt: new Date()
    };
    this.users.set(id, user);
    return user;
  }

  async getAllCourses(): Promise<Course[]> {
    return Array.from(this.courses.values());
  }

  async createCourse(insertCourse: InsertCourse): Promise<Course> {
    const id = this.currentId++;
    const course: Course = { ...insertCourse, id };
    this.courses.set(id, course);
    return course;
  }

  async getRacesByDate(date: string): Promise<RaceWithEntries[]> {
    const raceDate = new Date(date);
    const racesArray = Array.from(this.races.values()).filter(race => {
      const raceDay = new Date(race.raceTime);
      return raceDay.toDateString() === raceDate.toDateString();
    });

    // Sort races by time
    racesArray.sort((a, b) => new Date(a.raceTime).getTime() - new Date(b.raceTime).getTime());

    return Promise.all(racesArray.map(async race => {
      const course = this.courses.get(race.courseId)!;
      const entries = Array.from(this.raceEntries.values())
        .filter(entry => entry.raceId === race.id)
        .map(entry => ({
          ...entry,
          horse: this.horses.get(entry.horseId)!,
          jockey: this.jockeys.get(entry.jockeyId)!,
          trainer: this.trainers.get(entry.trainerId)!,
        }));

      return {
        ...race,
        course,
        entries,
      };
    }));
  }

  async getRaceById(id: number): Promise<RaceWithEntries | undefined> {
    const race = this.races.get(id);
    if (!race) return undefined;

    const course = this.courses.get(race.courseId)!;
    const entries = Array.from(this.raceEntries.values())
      .filter(entry => entry.raceId === race.id)
      .map(entry => ({
        ...entry,
        horse: this.horses.get(entry.horseId)!,
        jockey: this.jockeys.get(entry.jockeyId)!,
        trainer: this.trainers.get(entry.trainerId)!,
      }));

    return {
      ...race,
      course,
      entries,
    };
  }

  async createRace(insertRace: InsertRace): Promise<Race> {
    const id = this.currentId++;
    const race: Race = { ...insertRace, id };
    this.races.set(id, race);
    return race;
  }

  async updateRaceStatus(raceId: number, status: string): Promise<void> {
    const race = this.races.get(raceId);
    if (race) {
      this.races.set(raceId, { ...race, status });
    }
  }

  async createHorse(insertHorse: InsertHorse): Promise<Horse> {
    const id = this.currentId++;
    const horse: Horse = { ...insertHorse, id };
    this.horses.set(id, horse);
    return horse;
  }

  async getHorseById(id: number): Promise<Horse | undefined> {
    return this.horses.get(id);
  }

  async createJockey(insertJockey: InsertJockey): Promise<Jockey> {
    const id = this.currentId++;
    const jockey: Jockey = { ...insertJockey, id };
    this.jockeys.set(id, jockey);
    return jockey;
  }

  async createTrainer(insertTrainer: InsertTrainer): Promise<Trainer> {
    const id = this.currentId++;
    const trainer: Trainer = { ...insertTrainer, id };
    this.trainers.set(id, trainer);
    return trainer;
  }

  async createRaceEntry(insertEntry: InsertRaceEntry): Promise<RaceEntry> {
    const id = this.currentId++;
    const entry: RaceEntry = { 
      ...insertEntry, 
      id, 
      position: null,
      silkUrl: insertEntry.silkUrl || null,
      comments: insertEntry.comments || null
    };
    this.raceEntries.set(id, entry);
    return entry;
  }

  async updateRaceEntryPosition(entryId: number, position: number): Promise<void> {
    const entry = this.raceEntries.get(entryId);
    if (entry) {
      this.raceEntries.set(entryId, { ...entry, position });
    }
  }

  async getTrackedHorses(userId: number): Promise<TrackedHorseWithDetails[]> {
    const tracked = Array.from(this.trackedHorses.values())
      .filter(th => th.userId === userId);

    return tracked.map(th => ({
      ...th,
      horse: this.horses.get(th.horseId)!,
      horseNotes: Array.from(this.horseNotes.values())
        .filter(note => note.trackedHorseId === th.id)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
    }));
  }

  async createTrackedHorse(insertTrackedHorse: InsertTrackedHorse): Promise<TrackedHorse> {
    const id = this.currentId++;
    const now = new Date();
    const trackedHorse: TrackedHorse = { 
      ...insertTrackedHorse, 
      id, 
      createdAt: now,
      updatedAt: now,
      trainerName: insertTrackedHorse.trainerName || null,
      notes: insertTrackedHorse.notes || null,
      optimalDistance: insertTrackedHorse.optimalDistance || null
    };
    this.trackedHorses.set(id, trackedHorse);
    return trackedHorse;
  }

  async updateTrackedHorse(id: number, updates: Partial<TrackedHorse>): Promise<TrackedHorse | undefined> {
    const tracked = this.trackedHorses.get(id);
    if (tracked) {
      const updated = { ...tracked, ...updates };
      this.trackedHorses.set(id, updated);
      return updated;
    }
    return undefined;
  }

  async deleteTrackedHorse(id: number, userId: number): Promise<void> {
    const tracked = this.trackedHorses.get(id);
    if (tracked && tracked.userId === userId) {
      this.trackedHorses.delete(id);
      // Also delete associated notes
      Array.from(this.horseNotes.entries()).forEach(([noteId, note]) => {
        if (note.trackedHorseId === id) {
          this.horseNotes.delete(noteId);
        }
      });
    }
  }

  async createHorseNote(insertNote: InsertHorseNote): Promise<HorseNote> {
    const id = this.currentId++;
    const note: HorseNote = { ...insertNote, id, createdAt: new Date() };
    this.horseNotes.set(id, note);
    return note;
  }

  async getUserBets(userId: number): Promise<BetWithDetails[]> {
    const userBets = Array.from(this.bets.values())
      .filter(bet => bet.userId === userId);

    return userBets.map(bet => {
      const raceEntry = bet.raceEntryId ? this.raceEntries.get(bet.raceEntryId)! : null;
      
      if (raceEntry) {
        const race = this.races.get(raceEntry.raceId)!;
        const course = this.courses.get(race.courseId)!;
        const horse = this.horses.get(raceEntry.horseId)!;
        const jockey = this.jockeys.get(raceEntry.jockeyId)!;
        const trainer = this.trainers.get(raceEntry.trainerId)!;

        return {
          ...bet,
          raceEntry: {
            ...raceEntry,
            race: { ...race, course },
            horse,
            jockey,
            trainer,
          },
        };
      } else {
        // For manual bets without raceEntryId
        return {
          ...bet,
          raceEntry: null,
        };
      }
    });
  }

  async getBetById(betId: number): Promise<Bet | undefined> {
    return this.bets.get(betId);
  }

  async createBet(insertBet: InsertBet): Promise<Bet> {
    const id = this.currentId++;
    
    const bet: Bet = { 
      ...insertBet, 
      id, 
      status: "pending",
      payout: null,
      distance: insertBet.distance || null,
      raceClass: insertBet.raceClass || null,
      raceEntryId: insertBet.raceEntryId || null,
      statisticalOutcome: insertBet.statisticalOutcome || null,
      createdAt: new Date() 
    };
    this.bets.set(id, bet);
    return bet;
  }

  async updateBetResult(betId: number, status: string, payout?: number): Promise<void> {
    const bet = this.bets.get(betId);
    if (bet) {
      this.bets.set(betId, { ...bet, status, payout: payout || null });
    }
  }

  async updateBetOutcome(betId: number, status: string, stake?: number, odds?: string, payout?: number, statisticalOutcome?: string): Promise<void> {
    const bet = this.bets.get(betId);
    if (bet) {
      const updateData: any = { ...bet, status };
      if (stake !== undefined) updateData.stake = stake;
      if (odds !== undefined) updateData.odds = odds;
      if (payout !== undefined) updateData.payout = payout;
      if (statisticalOutcome !== undefined) updateData.statisticalOutcome = statisticalOutcome;
      
      this.bets.set(betId, updateData);
    }
  }



  async getUserFavorites(userId: number): Promise<Favorite[]> {
    return Array.from(this.favorites.values())
      .filter(fav => fav.userId === userId);
  }

  async addFavorite(insertFavorite: InsertFavorite): Promise<Favorite> {
    const id = this.currentId++;
    const favorite: Favorite = { ...insertFavorite, id, createdAt: new Date() };
    this.favorites.set(id, favorite);
    return favorite;
  }

  async removeFavorite(userId: number, raceEntryId: number): Promise<void> {
    const favorite = Array.from(this.favorites.values())
      .find(fav => fav.userId === userId && fav.raceEntryId === raceEntryId);
    
    if (favorite) {
      this.favorites.delete(favorite.id);
    }
  }

  async getUserLeagues(userId: number): Promise<LeagueWithMembers[]> {
    const userMemberships = Array.from(this.leagueMembers.values())
      .filter(member => member.userId === userId);

    return userMemberships.map(membership => {
      const league = this.leagues.get(membership.leagueId)!;
      const members = Array.from(this.leagueMembers.values())
        .filter(member => member.leagueId === league.id)
        .map(member => ({
          ...member,
          user: this.users.get(member.userId)!,
        }));
      
      return {
        ...league,
        members,
        createdByUser: this.users.get(league.createdBy)!,
      };
    });
  }

  async getLeagueById(id: number): Promise<LeagueWithMembers | undefined> {
    const league = this.leagues.get(id);
    if (!league) return undefined;

    const members = Array.from(this.leagueMembers.values())
      .filter(member => member.leagueId === league.id)
      .map(member => ({
        ...member,
        user: this.users.get(member.userId)!,
      }));

    return {
      ...league,
      members,
      createdByUser: this.users.get(league.createdBy)!,
    };
  }

  async createLeague(insertLeague: InsertLeague): Promise<League> {
    const id = this.currentId++;
    const league: League = { 
      ...insertLeague, 
      id, 
      createdAt: new Date(),
      description: insertLeague.description || null,
      isPrivate: insertLeague.isPrivate || false,
      inviteCode: insertLeague.inviteCode || null
    };
    this.leagues.set(id, league);
    return league;
  }

  async getLeagueByInviteCode(inviteCode: string): Promise<League | undefined> {
    return Array.from(this.leagues.values()).find(league => league.inviteCode === inviteCode);
  }

  async getLeagueMember(leagueId: number, userId: number): Promise<LeagueMember | undefined> {
    return Array.from(this.leagueMembers.values()).find(member => 
      member.leagueId === leagueId && member.userId === userId
    );
  }

  async joinLeague(insertMember: InsertLeagueMember): Promise<LeagueMember> {
    const id = this.currentId++;
    const member: LeagueMember = { ...insertMember, id, joinedAt: new Date() };
    this.leagueMembers.set(id, member);
    return member;
  }

  async getLeagueStandings(leagueId: number): Promise<any[]> {
    const members = Array.from(this.leagueMembers.values())
      .filter(member => member.leagueId === leagueId);

    return members.map(member => {
      const user = this.users.get(member.userId)!;
      const userBets = Array.from(this.bets.values())
        .filter(bet => bet.userId === user.id);

      const wins = userBets.filter(bet => bet.status === "won").length;
      const totalProfit = userBets.reduce((sum, bet) => {
        if (bet.status === "won" && bet.payout) {
          return sum + (bet.payout - bet.stake);
        } else if (bet.status === "lost") {
          return sum - bet.stake;
        }
        return sum;
      }, 0);

      const totalStaked = userBets.reduce((sum, bet) => sum + bet.stake, 0);
      const roi = totalStaked > 0 ? (totalProfit / totalStaked) * 100 : 0;

      return {
        user,
        wins,
        totalProfit,
        roi,
        totalBets: userBets.length,
      };
    }).sort((a, b) => b.totalProfit - a.totalProfit);
  }

  async getUserStats(userId: number): Promise<any> {
    const userBets = Array.from(this.bets.values())
      .filter(bet => bet.userId === userId);

    const wins = userBets.filter(bet => bet.status === "won").length;
    const losses = userBets.filter(bet => bet.status === "lost").length;
    const placed = userBets.filter(bet => bet.status === "placed").length;
    const pending = userBets.filter(bet => bet.status === "pending").length;
    const voids = userBets.filter(bet => bet.status === "void").length;

    const totalProfit = userBets.reduce((sum, bet) => {
      if ((bet.status === "won" || bet.status === "placed") && bet.payout) {
        return sum + (bet.payout - bet.stake);
      } else if (bet.status === "lost") {
        return sum - bet.stake;
      } else if (bet.status === "void") {
        // Void bets return stake, so profit/loss = 0
        return sum;
      }
      return sum;
    }, 0);

    const totalStaked = userBets.reduce((sum, bet) => sum + bet.stake, 0);
    const totalReturns = userBets.reduce((sum, bet) => {
      if ((bet.status === "won" || bet.status === "placed") && bet.payout) {
        return sum + bet.payout;
      } else if (bet.status === "void") {
        // Void bets return the stake
        return sum + bet.stake;
      }
      return sum;
    }, 0);

    const settledBets = wins + losses + placed;
    const winRate = settledBets > 0 ? (wins / settledBets) * 100 : 0;
    
    // Calculate ROI only from settled bets (exclude pending bets)
    const settledStaked = userBets
      .filter(bet => bet.status !== "pending")
      .reduce((sum, bet) => sum + bet.stake, 0);
    const roi = settledStaked > 0 ? ((totalReturns - settledStaked) / settledStaked) * 100 : 0;

    // Calculate biggest win and loss
    let biggestWin = 0;
    let biggestLoss = 0;
    
    userBets.forEach(bet => {
      if ((bet.status === "won" || bet.status === "placed") && bet.payout) {
        const profit = bet.payout - bet.stake;
        if (profit > biggestWin) {
          biggestWin = profit;
        }
      } else if (bet.status === "lost") {
        const loss = bet.stake;
        if (loss > biggestLoss) {
          biggestLoss = loss;
        }
      }
    });

    // Calculate average odds for winning bets
    const winningBets = userBets.filter(bet => bet.status === "won");
    const averageOdds = winningBets.length > 0 
      ? winningBets.reduce((sum, bet) => sum + bet.oddsDecimal, 0) / winningBets.length 
      : 0;

    // Calculate active days (simplified - just count days with bets)
    const uniqueDays = new Set(userBets.map(bet => 
      new Date(bet.createdAt).toDateString()
    ));
    const activeDays = uniqueDays.size;

    // Calculate current streak (losses increment, wins reset to 1)
    const settledBetsOrdered = userBets
      .filter(bet => bet.status === "won" || bet.status === "lost" || bet.status === "placed")
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    let currentStreak = { type: "winning" as "winning" | "losing", count: 0 };
    
    if (settledBetsOrdered.length > 0) {
      const lastBet = settledBetsOrdered[settledBetsOrdered.length - 1];
      
      if (lastBet.status === "won" || lastBet.status === "placed") {
        // Win/placed always shows as streak of 1 (green)
        currentStreak = { type: "winning", count: 1 };
      } else if (lastBet.status === "lost") {
        // Count consecutive losses from the end
        let lossCount = 0;
        for (let i = settledBetsOrdered.length - 1; i >= 0; i--) {
          if (settledBetsOrdered[i].status === "lost") {
            lossCount++;
          } else {
            break;
          }
        }
        currentStreak = { type: "losing", count: lossCount };
      }
    }

    return {
      totalBets: userBets.length,
      wins,
      losses,
      placed,
      pending,
      voids,
      totalProfit,
      totalStaked,
      totalReturns,
      winRate,
      roi,
      averageOdds,
      biggestWin,
      biggestLoss,
      currentStreak,
      activeDays,
    };
  }

  async getUserStatsByCategory(userId: number, category: string): Promise<any[]> {
    const userBets = Array.from(this.bets.values())
      .filter(bet => bet.userId === userId);

    const statsMap = new Map<string, any>();

    for (const bet of userBets) {
      let categoryValue: string;
      
      switch (category) {
        case "course":
          categoryValue = bet.courseName;
          break;
        case "ground":
          categoryValue = bet.ground;
          break;
        case "jockey":
          categoryValue = bet.jockeyName;
          break;
        case "trainers":
          categoryValue = bet.trainerName;
          break;
        case "jockeys":
          categoryValue = bet.jockeyName;
          break;
        case "courses":
          categoryValue = bet.courseName;
          break;
        case "distances":
          categoryValue = bet.distance || "Unknown";
          break;
        case "horse":
          categoryValue = bet.horseName;
          break;
        case "monthly":
          // Group by month-year from createdAt
          const date = new Date(bet.createdAt);
          categoryValue = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
          break;
        default:
          categoryValue = "Unknown";
      }

      if (!statsMap.has(categoryValue)) {
        statsMap.set(categoryValue, {
          category: categoryValue,
          bets: 0,
          wins: 0,
          losses: 0,
          profit: 0,
          staked: 0,
        });
      }

      const stats = statsMap.get(categoryValue)!;
      stats.bets++;
      stats.staked += bet.stake;

      if (bet.status === "won" && bet.payout) {
        stats.wins++;
        stats.profit += (bet.payout - bet.stake);
      } else if (bet.status === "lost") {
        stats.losses++;
        stats.profit -= bet.stake;
      }
    }

    return Array.from(statsMap.values()).map(stats => ({
      ...stats,
      winRate: stats.bets > 0 ? (stats.wins / (stats.wins + stats.losses)) * 100 : 0,
      roi: stats.staked > 0 ? (stats.profit / stats.staked) * 100 : 0,
    }));
  }
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async upsertUser(userData: any): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.username,
        set: {
          email: userData.email,
          initials: userData.initials,
        },
      })
      .returning();
    return user;
  }

  async getAllCourses(): Promise<Course[]> {
    return await db.select().from(courses);
  }

  async createCourse(insertCourse: InsertCourse): Promise<Course> {
    const [course] = await db
      .insert(courses)
      .values(insertCourse)
      .returning();
    return course;
  }

  async getRacesByDate(date: string): Promise<RaceWithEntries[]> {
    const raceDate = new Date(date);
    const startOfDay = new Date(raceDate.setHours(0, 0, 0, 0));
    const endOfDay = new Date(raceDate.setHours(23, 59, 59, 999));
    
    return await db.query.races.findMany({
      where: (races, { and, gte, lte }) => 
        and(
          gte(races.raceTime, startOfDay),
          lte(races.raceTime, endOfDay)
        ),
      orderBy: (races, { asc }) => [asc(races.raceTime)],
      with: {
        course: true,
        entries: {
          with: {
            horse: true,
            jockey: true,
            trainer: true,
          }
        }
      }
    });
  }

  async getRaceById(id: number): Promise<RaceWithEntries | undefined> {
    return await db.query.races.findFirst({
      where: eq(races.id, id),
      with: {
        course: true,
        entries: {
          with: {
            horse: true,
            jockey: true,
            trainer: true,
          }
        }
      }
    });
  }

  async createRace(insertRace: InsertRace): Promise<Race> {
    const [race] = await db
      .insert(races)
      .values(insertRace)
      .returning();
    return race;
  }

  async updateRaceStatus(raceId: number, status: string): Promise<void> {
    await db
      .update(races)
      .set({ status })
      .where(eq(races.id, raceId));
  }

  async createHorse(insertHorse: InsertHorse): Promise<Horse> {
    const [horse] = await db
      .insert(horses)
      .values(insertHorse)
      .returning();
    return horse;
  }

  async getHorseById(id: number): Promise<Horse | undefined> {
    const [horse] = await db.select().from(horses).where(eq(horses.id, id));
    return horse || undefined;
  }

  async createJockey(insertJockey: InsertJockey): Promise<Jockey> {
    const [jockey] = await db
      .insert(jockeys)
      .values(insertJockey)
      .returning();
    return jockey;
  }

  async createTrainer(insertTrainer: InsertTrainer): Promise<Trainer> {
    const [trainer] = await db
      .insert(trainers)
      .values(insertTrainer)
      .returning();
    return trainer;
  }

  async createRaceEntry(insertEntry: InsertRaceEntry): Promise<RaceEntry> {
    const [entry] = await db
      .insert(raceEntries)
      .values(insertEntry)
      .returning();
    return entry;
  }

  async updateRaceEntryPosition(entryId: number, position: number): Promise<void> {
    await db
      .update(raceEntries)
      .set({ position })
      .where(eq(raceEntries.id, entryId));
  }

  async getTrackedHorses(userId: number): Promise<TrackedHorseWithDetails[]> {
    const results = await db.query.trackedHorses.findMany({
      where: eq(trackedHorses.userId, userId),
      with: {
        horse: true,
        notes: {
          orderBy: (horseNotes, { desc }) => [desc(horseNotes.createdAt)]
        }
      }
    });

    // Transform to match the expected interface
    return results.map(result => ({
      ...result,
      horseNotes: result.notes || []
    }));
  }

  async createTrackedHorse(insertTrackedHorse: InsertTrackedHorse): Promise<TrackedHorse> {
    const [trackedHorse] = await db
      .insert(trackedHorses)
      .values(insertTrackedHorse)
      .returning();
    return trackedHorse;
  }

  async updateTrackedHorse(id: number, updates: Partial<TrackedHorse>): Promise<TrackedHorse | undefined> {
    const [updated] = await db
      .update(trackedHorses)
      .set(updates)
      .where(eq(trackedHorses.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteTrackedHorse(id: number, userId: number): Promise<void> {
    await db
      .delete(trackedHorses)
      .where(eq(trackedHorses.id, id));
  }

  async createHorseNote(insertNote: InsertHorseNote): Promise<HorseNote> {
    const [note] = await db
      .insert(horseNotes)
      .values(insertNote)
      .returning();
    return note;
  }

  async getUserBets(userId: number): Promise<BetWithDetails[]> {
    return await db.query.bets.findMany({
      where: eq(bets.userId, userId),
      with: {
        raceEntry: {
          with: {
            race: {
              with: {
                course: true
              }
            },
            horse: true,
            jockey: true,
            trainer: true,
          }
        }
      }
    });
  }

  async getBetById(betId: number): Promise<Bet | undefined> {
    const [bet] = await db
      .select()
      .from(bets)
      .where(eq(bets.id, betId));
    return bet;
  }

  async createBet(insertBet: InsertBet): Promise<Bet> {
    // Check if this is a manual entry (raceEntryId = 0)
    if (insertBet.raceEntryId === null) {
      // For manual entries, use the provided denormalized data directly
      const [bet] = await db
        .insert(bets)
        .values(insertBet)
        .returning();
      return bet;
    }

    // Get race entry details to populate denormalized fields for regular bets
    const raceEntryDetails = await db.query.raceEntries.findFirst({
      where: eq(raceEntries.id, insertBet.raceEntryId!),
      with: {
        race: {
          with: {
            course: true
          }
        },
        horse: true,
        jockey: true,
        trainer: true,
      }
    });

    if (!raceEntryDetails) {
      throw new Error("Race entry not found");
    }

    const [bet] = await db
      .insert(bets)
      .values({ 
        ...insertBet, 
        status: "pending",
        horseName: raceEntryDetails.horse.name,
        courseName: raceEntryDetails.race.course.name,
        jockeyName: raceEntryDetails.jockey.name,
        trainerName: raceEntryDetails.trainer.name,
        ground: raceEntryDetails.race.ground,
        raceTime: raceEntryDetails.race.raceTime,
        raceName: raceEntryDetails.race.name,
      })
      .returning();
    return bet;
  }

  async updateBetResult(betId: number, status: string, payout?: number): Promise<void> {
    await db
      .update(bets)
      .set({ status, payout })
      .where(eq(bets.id, betId));
  }

  async updateBetOutcome(betId: number, status: string, stake?: number, odds?: string, payout?: number, statisticalOutcome?: string): Promise<void> {
    const updateData: any = { status };
    if (stake !== undefined) updateData.stake = stake;
    if (odds !== undefined) updateData.odds = odds;
    if (payout !== undefined) updateData.payout = payout;
    if (statisticalOutcome !== undefined) updateData.statisticalOutcome = statisticalOutcome;
    
    await db
      .update(bets)
      .set(updateData)
      .where(eq(bets.id, betId));
  }

  async getUserFavorites(userId: number): Promise<Favorite[]> {
    return await db
      .select()
      .from(favorites)
      .where(eq(favorites.userId, userId));
  }

  async addFavorite(insertFavorite: InsertFavorite): Promise<Favorite> {
    const [favorite] = await db
      .insert(favorites)
      .values(insertFavorite)
      .returning();
    return favorite;
  }

  async removeFavorite(userId: number, raceEntryId: number): Promise<void> {
    await db
      .delete(favorites)
      .where(and(eq(favorites.userId, userId), eq(favorites.raceEntryId, raceEntryId)));
  }

  async getUserLeagues(userId: number): Promise<LeagueWithMembers[]> {
    return await db.query.leagueMembers.findMany({
      where: eq(leagueMembers.userId, userId),
      with: {
        league: {
          with: {
            createdByUser: true,
            members: {
              with: {
                user: true
              }
            }
          }
        }
      }
    }).then(memberships => 
      memberships.map(m => m.league)
    );
  }

  async getLeagueById(id: number): Promise<LeagueWithMembers | undefined> {
    return await db.query.leagues.findFirst({
      where: eq(leagues.id, id),
      with: {
        createdByUser: true,
        members: {
          with: {
            user: true
          }
        }
      }
    });
  }

  async getLeagueByInviteCode(inviteCode: string): Promise<League | undefined> {
    const [league] = await db
      .select()
      .from(leagues)
      .where(eq(leagues.inviteCode, inviteCode));
    return league;
  }

  async getLeagueMember(leagueId: number, userId: number): Promise<LeagueMember | undefined> {
    const [member] = await db
      .select()
      .from(leagueMembers)
      .where(and(eq(leagueMembers.leagueId, leagueId), eq(leagueMembers.userId, userId)));
    return member;
  }

  async createLeague(insertLeague: InsertLeague): Promise<League> {
    const [league] = await db
      .insert(leagues)
      .values(insertLeague)
      .returning();
    return league;
  }

  async joinLeague(insertMember: InsertLeagueMember): Promise<LeagueMember> {
    const [member] = await db
      .insert(leagueMembers)
      .values(insertMember)
      .returning();
    return member;
  }

  async getLeagueStandings(leagueId: number): Promise<any[]> {
    // Get all league members
    const members = await db.query.leagueMembers.findMany({
      where: eq(leagueMembers.leagueId, leagueId),
      with: {
        user: true
      }
    });

    // Calculate standings for each member
    const standings = await Promise.all(
      members.map(async (member) => {
        const userBets = await db.query.bets.findMany({
          where: eq(bets.userId, member.userId)
        });

        const wins = userBets.filter(bet => bet.status === "won").length;
        const losses = userBets.filter(bet => bet.status === "lost").length;
        const totalBets = userBets.filter(bet => bet.status !== "pending").length;
        
        let totalStaked = 0;
        let totalProfit = 0;
        
        userBets.forEach(bet => {
          totalStaked += bet.stake;
          if (bet.status === "won" && bet.payout) {
            totalProfit += (bet.payout - bet.stake);
          } else if (bet.status === "lost") {
            totalProfit -= bet.stake;
          }
        });

        const roi = totalStaked > 0 ? (totalProfit / totalStaked) * 100 : 0;
        const winRate = totalBets > 0 ? (wins / totalBets) * 100 : 0;

        return {
          user: member.user,
          wins,
          losses,
          totalProfit,
          roi,
          totalBets,
          winRate,
          totalStaked,
        };
      })
    );

    // Sort by total profit (descending), then by win rate
    return standings.sort((a, b) => {
      if (Math.abs(a.totalProfit - b.totalProfit) < 0.01) {
        return b.winRate - a.winRate;
      }
      return b.totalProfit - a.totalProfit;
    });
  }

  async getUserStats(userId: number): Promise<any> {
    const userBets = await this.getUserBets(userId);
    const totalBets = userBets.length;
    const wins = userBets.filter(bet => bet.status === "won").length;
    const losses = userBets.filter(bet => bet.status === "lost").length;
    const placed = userBets.filter(bet => bet.status === "placed").length;
    const pending = userBets.filter(bet => bet.status === "pending").length;
    const voids = userBets.filter(bet => bet.status === "void").length;
    
    const totalStaked = userBets.reduce((sum, bet) => sum + bet.stake, 0);
    const totalReturns = userBets.reduce((sum, bet) => {
      if ((bet.status === "won" || bet.status === "placed") && bet.payout) {
        return sum + bet.payout;
      } else if (bet.status === "void") {
        // Void bets return the stake
        return sum + bet.stake;
      }
      return sum;
    }, 0);
    
    const totalProfit = userBets.reduce((sum, bet) => {
      if ((bet.status === "won" || bet.status === "placed") && bet.payout) {
        return sum + (bet.payout - bet.stake);
      } else if (bet.status === "lost") {
        return sum - bet.stake;
      } else if (bet.status === "void") {
        // Void bets return stake, so profit/loss = 0
        return sum;
      }
      return sum;
    }, 0);
    
    const settledBets = wins + losses + placed;
    const winRate = settledBets > 0 ? (wins / settledBets) * 100 : 0;
    const roi = totalStaked > 0 ? ((totalReturns - totalStaked) / totalStaked) * 100 : 0;

    // Calculate biggest win and loss
    let biggestWin = 0;
    let biggestLoss = 0;
    
    userBets.forEach(bet => {
      if ((bet.status === "won" || bet.status === "placed") && bet.payout) {
        const profit = bet.payout - bet.stake;
        if (profit > biggestWin) {
          biggestWin = profit;
        }
      } else if (bet.status === "lost") {
        const loss = bet.stake;
        if (loss > biggestLoss) {
          biggestLoss = loss;
        }
      }
    });

    // Calculate average odds for winning bets
    const winningBets = userBets.filter(bet => bet.status === "won");
    const averageOdds = winningBets.length > 0 
      ? winningBets.reduce((sum, bet) => sum + bet.oddsDecimal, 0) / winningBets.length 
      : 0;

    // Calculate active days (simplified - just count days with bets)
    const uniqueDays = new Set(userBets.map(bet => 
      new Date(bet.createdAt).toDateString()
    ));
    const activeDays = uniqueDays.size;

    // Calculate current streak (losses increment, wins reset to 1)
    const settledBetsOrdered = userBets
      .filter(bet => bet.status === "won" || bet.status === "lost" || bet.status === "placed")
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    let currentStreak = { type: "winning" as "winning" | "losing", count: 0 };
    
    if (settledBetsOrdered.length > 0) {
      const lastBet = settledBetsOrdered[settledBetsOrdered.length - 1];
      
      if (lastBet.status === "won" || lastBet.status === "placed") {
        // Win/placed always shows as streak of 1 (green)
        currentStreak = { type: "winning", count: 1 };
      } else if (lastBet.status === "lost") {
        // Count consecutive losses from the end
        let lossCount = 0;
        for (let i = settledBetsOrdered.length - 1; i >= 0; i--) {
          if (settledBetsOrdered[i].status === "lost") {
            lossCount++;
          } else {
            break;
          }
        }
        currentStreak = { type: "losing", count: lossCount };
      }
    }

    return {
      totalBets,
      wins,
      losses,
      placed,
      pending,
      voids,
      totalProfit,
      totalStaked,
      totalReturns,
      winRate,
      roi,
      averageOdds,
      biggestWin,
      biggestLoss,
      currentStreak,
      activeDays,
    };
  }

  async getUserStatsByCategory(userId: number, category: string): Promise<any[]> {
    // Get user bets directly without joins for better performance
    const userBets = await db
      .select()
      .from(bets)
      .where(eq(bets.userId, userId));
    

    
    const statsMap = new Map<string, any>();

    for (const bet of userBets) {
      let categoryValue: string;
      
      switch (category) {
        case "course":
        case "courses":
          categoryValue = bet.courseName || "Unknown";
          break;
        case "ground":
          categoryValue = bet.ground || "Unknown";
          break;
        case "jockeys":
          categoryValue = bet.jockeyName || "Unknown";
          break;
        case "trainers":
          categoryValue = bet.trainerName || "Unknown";
          break;
        case "horse":
          categoryValue = bet.horseName || "Unknown";
          break;
        case "distances":
          categoryValue = bet.distance || "Unknown";
          break;
        case "ground":
          categoryValue = bet.ground || "Unknown";
          break;
        case "monthly":
          // Group by month-year from createdAt
          const date = new Date(bet.createdAt);
          categoryValue = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
          break;
        default:
          categoryValue = "Unknown";
      }

      if (!statsMap.has(categoryValue)) {
        statsMap.set(categoryValue, {
          category: categoryValue,
          bets: 0,
          wins: 0,
          losses: 0,
          profit: 0,
          staked: 0,
        });
      }

      const stats = statsMap.get(categoryValue)!;
      stats.bets++;
      stats.staked += bet.stake;

      if (bet.status === "won" && bet.payout) {
        stats.wins++;
        stats.profit += (bet.payout - bet.stake);
      } else if (bet.status === "lost") {
        stats.losses++;
        stats.profit -= bet.stake;
      }
    }

    return Array.from(statsMap.values()).map(stats => ({
      ...stats,
      winRate: stats.bets > 0 ? (stats.wins / (stats.wins + stats.losses)) * 100 : 0,
      roi: stats.staked > 0 ? (stats.profit / stats.staked) * 100 : 0,
    }));
  }
}

// Temporarily use MemStorage with test users until database connection is fixed
class TestMemStorage extends MemStorage {
  constructor() {
    super();
    // Create test users during initialization
    this.createTestUsers();
  }

  private async createTestUsers() {
    try {
      // Create only one test user for demo purposes - all other users register normally
      await this.createUser({
        username: "test",
        email: "test@example.com",
        password: "test123",
        initials: "TE"
      });

      // Create some demo bets for the test user to show the functionality
      await this.createDemoBets();

      console.log("✅ Demo user created: test/test123 (with demo data). Other users can register normally.");
    } catch (error) {
      console.error("❌ Error creating demo user:", error);
    }
  }

  private async createDemoBets() {
    try {
      // Create a few demo bets for user ID 1 (test user)
      const demoBets = [
        {
          userId: 1,
          raceEntryId: null,
          stake: 25.00,
          odds: "5/2",
          oddsDecimal: 3.5,
          betType: "win",
          status: "pending",
          horseName: "Thunder Strike",
          courseName: "Newmarket",
          jockeyName: "Ryan Moore",
          trainerName: "John Gosden",
          ground: "Good to Firm",
          raceTime: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
          raceName: "2:30 Handicap Stakes",
          distance: "7f",
          raceClass: "Class 3"
        },
        {
          userId: 1,
          raceEntryId: null,
          stake: 10.00,
          odds: "7/4",
          oddsDecimal: 2.75,
          betType: "each_way",
          status: "pending",
          horseName: "Midnight Express", 
          courseName: "Ascot",
          jockeyName: "Frankie Dettori",
          trainerName: "Sir Michael Stoute",
          ground: "Good",
          raceTime: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
          raceName: "3:15 Group 2 Stakes",
          distance: "1m2f",
          raceClass: "Class 2"
        },
        {
          userId: 1,
          raceEntryId: null,
          stake: 30.00,
          odds: "Evens",
          oddsDecimal: 2.0,
          betType: "win",
          status: "pending",
          horseName: "Future Star",
          courseName: "Kempton",
          jockeyName: "Oisin Murphy",
          trainerName: "Andrew Balding", 
          ground: "Standard",
          raceTime: new Date(Date.now() + 2 * 60 * 60 * 1000), // 2 hours from now
          raceName: "7:30 All-Weather Championship",
          distance: "1m",
          raceClass: "Class 4"
        }
      ];

      for (const betData of demoBets) {
        const bet = await this.createBet(betData);
        
        // Update some bets with results
        if (betData.horseName === "Thunder Strike") {
          await this.updateBetOutcome(bet.id, "won", undefined, undefined, 87.50, "won");
        } else if (betData.horseName === "Midnight Express") {
          await this.updateBetOutcome(bet.id, "placed", undefined, undefined, 27.50, "placed");
        }
        // Future Star remains pending
      }

      console.log("✅ Demo bets created for test user");
    } catch (error) {
      console.error("❌ Error creating demo bets:", error);
    }
  }

  private async hashPassword(password: string) {
    const { scrypt, randomBytes } = await import("crypto");
    const { promisify } = await import("util");
    const scryptAsync = promisify(scrypt);
    
    const salt = randomBytes(16).toString("hex");
    const buf = (await scryptAsync(password, salt, 64)) as Buffer;
    return `${buf.toString("hex")}.${salt}`;
  }

  async upsertUser(userData: any): Promise<User> {
    // For MemStorage, just create or update
    const existingUser = await this.getUserByUsername(userData.username);
    if (existingUser) {
      // Since we can't directly modify the private users map,
      // we'll create a new user with the updated data
      const updatedUserData = {
        ...userData,
        id: existingUser.id,
        username: existingUser.username,
        email: userData.email || existingUser.email,
        initials: userData.initials || existingUser.initials,
        createdAt: existingUser.createdAt
      };
      
      // Use the parent class implementation which handles the private users map correctly
      return await super.upsertUser(updatedUserData);
    } else {
      // Create new user
      return await this.createUser(userData);
    }
  }
}

export const storage = new DatabaseStorage();
