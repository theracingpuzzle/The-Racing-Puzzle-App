import { pgTable, text, serial, integer, boolean, timestamp, real, jsonb } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  initials: text("initials").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const courses = pgTable("courses", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  location: text("location").notNull(),
});

export const races = pgTable("races", {
  id: serial("id").primaryKey(),
  courseId: integer("course_id").references(() => courses.id).notNull(),
  raceNumber: integer("race_number").notNull(),
  name: text("name").notNull(),
  distance: text("distance").notNull(), // e.g., "1m 2f"
  class: text("class").notNull(), // e.g., "Class 5"
  ground: text("ground").notNull(), // e.g., "Good", "Soft"
  raceTime: timestamp("race_time").notNull(),
  status: text("status").notNull(), // "upcoming", "running", "finished"
});

export const horses = pgTable("horses", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  age: integer("age").notNull(),
  weight: text("weight").notNull(), // e.g., "9-0"
  form: text("form").notNull(), // e.g., "1-3-2"
});

export const jockeys = pgTable("jockeys", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
});

export const trainers = pgTable("trainers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
});

export const raceEntries = pgTable("race_entries", {
  id: serial("id").primaryKey(),
  raceId: integer("race_id").references(() => races.id).notNull(),
  horseId: integer("horse_id").references(() => horses.id).notNull(),
  jockeyId: integer("jockey_id").references(() => jockeys.id).notNull(),
  trainerId: integer("trainer_id").references(() => trainers.id).notNull(),
  runnerNumber: integer("runner_number").notNull(),
  odds: text("odds").notNull(), // e.g., "5/1", "9/2"
  oddsDecimal: real("odds_decimal").notNull(),
  silkUrl: text("silk_url"), // URL to jockey silk image
  comments: text("comments"), // Racing Post comments/analysis for this horse
  position: integer("position"), // finishing position, null if not finished
});

export const trackedHorses = pgTable("tracked_horses", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  horseId: integer("horse_id").references(() => horses.id).notNull(),
  trainerName: text("trainer_name"), // Add trainer name
  notes: text("notes"),
  optimalDistance: integer("optimal_distance"), // in furlongs
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const horseNotes = pgTable("horse_notes", {
  id: serial("id").primaryKey(),
  trackedHorseId: integer("tracked_horse_id").references(() => trackedHorses.id).notNull(),
  note: text("note").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const bets = pgTable("bets", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  raceEntryId: integer("race_entry_id").references(() => raceEntries.id), // nullable for manual bets
  stake: real("stake").notNull(),
  odds: text("odds").notNull(),
  oddsDecimal: real("odds_decimal").notNull(),
  betType: text("bet_type").notNull(), // "win", "place", "each_way", "insure"
  status: text("status").notNull(), // "pending", "won", "lost", "placed"
  statisticalOutcome: text("statistical_outcome"), // Tracks statistical result for analysis (e.g., "placed" for win bets on placed horses)
  payout: real("payout"), // null if not settled
  // Denormalized fields for easier querying
  horseName: text("horse_name").notNull(),
  courseName: text("course_name").notNull(),
  jockeyName: text("jockey_name").notNull(),
  trainerName: text("trainer_name").notNull(),
  ground: text("ground").notNull(),
  raceTime: timestamp("race_time").notNull(),
  raceName: text("race_name").notNull(),
  distance: text("distance"), // Race distance for statistics
  raceClass: text("race_class"), // Race class for statistics
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const favorites = pgTable("favorites", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  raceEntryId: integer("race_entry_id").references(() => raceEntries.id).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const leagues = pgTable("leagues", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  createdBy: integer("created_by").references(() => users.id).notNull(),
  isPrivate: boolean("is_private").default(false).notNull(),
  inviteCode: text("invite_code"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const leagueMembers = pgTable("league_members", {
  id: serial("id").primaryKey(),
  leagueId: integer("league_id").references(() => leagues.id).notNull(),
  userId: integer("user_id").references(() => users.id).notNull(),
  joinedAt: timestamp("joined_at").defaultNow().notNull(),
});

// Racing data storage for deployment persistence
export const racingData = pgTable("racing_data", {
  id: serial("id").primaryKey(),
  date: text("date").notNull().unique(), // YYYY-MM-DD format
  data: jsonb("data").notNull(), // Complete racing data JSON
  dataSource: text("data_source"), // Source information (e.g., "manual_scrape", "racing_post")
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const insertCourseSchema = createInsertSchema(courses).omit({
  id: true,
});

export const insertRaceSchema = createInsertSchema(races).omit({
  id: true,
});

export const insertHorseSchema = createInsertSchema(horses).omit({
  id: true,
});

export const insertJockeySchema = createInsertSchema(jockeys).omit({
  id: true,
});

export const insertTrainerSchema = createInsertSchema(trainers).omit({
  id: true,
});

export const insertRaceEntrySchema = createInsertSchema(raceEntries).omit({
  id: true,
  position: true,
});

export const insertTrackedHorseSchema = createInsertSchema(trackedHorses).omit({
  id: true,
  createdAt: true,
});

export const insertHorseNoteSchema = createInsertSchema(horseNotes).omit({
  id: true,
  createdAt: true,
});

export const insertBetSchema = createInsertSchema(bets).omit({
  id: true,
  createdAt: true,
});

export const insertFavoriteSchema = createInsertSchema(favorites).omit({
  id: true,
  createdAt: true,
});

export const insertLeagueSchema = createInsertSchema(leagues).omit({
  id: true,
  createdAt: true,
});

export const insertLeagueMemberSchema = createInsertSchema(leagueMembers).omit({
  id: true,
  joinedAt: true,
});

export const insertRacingDataSchema = createInsertSchema(racingData).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Course = typeof courses.$inferSelect;
export type InsertCourse = z.infer<typeof insertCourseSchema>;

export type Race = typeof races.$inferSelect;
export type InsertRace = z.infer<typeof insertRaceSchema>;

export type Horse = typeof horses.$inferSelect;
export type InsertHorse = z.infer<typeof insertHorseSchema>;

export type Jockey = typeof jockeys.$inferSelect;
export type InsertJockey = z.infer<typeof insertJockeySchema>;

export type Trainer = typeof trainers.$inferSelect;
export type InsertTrainer = z.infer<typeof insertTrainerSchema>;

export type RaceEntry = typeof raceEntries.$inferSelect;
export type InsertRaceEntry = z.infer<typeof insertRaceEntrySchema>;

export type TrackedHorse = typeof trackedHorses.$inferSelect;
export type InsertTrackedHorse = z.infer<typeof insertTrackedHorseSchema>;

export type HorseNote = typeof horseNotes.$inferSelect;
export type InsertHorseNote = z.infer<typeof insertHorseNoteSchema>;

export type Bet = typeof bets.$inferSelect;
export type InsertBet = z.infer<typeof insertBetSchema>;

export type Favorite = typeof favorites.$inferSelect;
export type InsertFavorite = z.infer<typeof insertFavoriteSchema>;

export type League = typeof leagues.$inferSelect;
export type InsertLeague = z.infer<typeof insertLeagueSchema>;

export type LeagueMember = typeof leagueMembers.$inferSelect;
export type InsertLeagueMember = z.infer<typeof insertLeagueMemberSchema>;

export type RacingData = typeof racingData.$inferSelect;
export type InsertRacingData = z.infer<typeof insertRacingDataSchema>;

// Extended types for API responses
export type RaceWithEntries = Race & {
  course: Course;
  entries: (RaceEntry & {
    horse: Horse;
    jockey: Jockey;
    trainer: Trainer;
  })[];
};

export type BetWithDetails = Bet & {
  raceEntry: (RaceEntry & {
    race: Race & {
      course: Course;
    };
    horse: Horse;
    jockey: Jockey;
    trainer: Trainer;
  }) | null;
};

export type LeagueWithMembers = League & {
  members: (LeagueMember & {
    user: User;
  })[];
  createdByUser: User;
};

export type TrackedHorseWithDetails = TrackedHorse & {
  horse: Horse;
  horseNotes: HorseNote[];
};

// Database relations
export const usersRelations = relations(users, ({ many }) => ({
  trackedHorses: many(trackedHorses),
  bets: many(bets),
  favorites: many(favorites),
  createdLeagues: many(leagues),
  leagueMembers: many(leagueMembers),
}));

export const coursesRelations = relations(courses, ({ many }) => ({
  races: many(races),
}));

export const racesRelations = relations(races, ({ one, many }) => ({
  course: one(courses, {
    fields: [races.courseId],
    references: [courses.id],
  }),
  entries: many(raceEntries),
}));

export const horsesRelations = relations(horses, ({ many }) => ({
  raceEntries: many(raceEntries),
  trackedHorses: many(trackedHorses),
}));

export const jockeysRelations = relations(jockeys, ({ many }) => ({
  raceEntries: many(raceEntries),
}));

export const trainersRelations = relations(trainers, ({ many }) => ({
  raceEntries: many(raceEntries),
}));

export const raceEntriesRelations = relations(raceEntries, ({ one, many }) => ({
  race: one(races, {
    fields: [raceEntries.raceId],
    references: [races.id],
  }),
  horse: one(horses, {
    fields: [raceEntries.horseId],
    references: [horses.id],
  }),
  jockey: one(jockeys, {
    fields: [raceEntries.jockeyId],
    references: [jockeys.id],
  }),
  trainer: one(trainers, {
    fields: [raceEntries.trainerId],
    references: [trainers.id],
  }),
  bets: many(bets),
  favorites: many(favorites),
}));

export const trackedHorsesRelations = relations(trackedHorses, ({ one, many }) => ({
  user: one(users, {
    fields: [trackedHorses.userId],
    references: [users.id],
  }),
  horse: one(horses, {
    fields: [trackedHorses.horseId],
    references: [horses.id],
  }),
  notes: many(horseNotes),
}));

export const horseNotesRelations = relations(horseNotes, ({ one }) => ({
  trackedHorse: one(trackedHorses, {
    fields: [horseNotes.trackedHorseId],
    references: [trackedHorses.id],
  }),
}));

export const betsRelations = relations(bets, ({ one }) => ({
  user: one(users, {
    fields: [bets.userId],
    references: [users.id],
  }),
  raceEntry: one(raceEntries, {
    fields: [bets.raceEntryId],
    references: [raceEntries.id],
  }),
}));

export const favoritesRelations = relations(favorites, ({ one }) => ({
  user: one(users, {
    fields: [favorites.userId],
    references: [users.id],
  }),
  raceEntry: one(raceEntries, {
    fields: [favorites.raceEntryId],
    references: [raceEntries.id],
  }),
}));

export const leaguesRelations = relations(leagues, ({ one, many }) => ({
  createdByUser: one(users, {
    fields: [leagues.createdBy],
    references: [users.id],
  }),
  members: many(leagueMembers),
}));

export const leagueMembersRelations = relations(leagueMembers, ({ one }) => ({
  league: one(leagues, {
    fields: [leagueMembers.leagueId],
    references: [leagues.id],
  }),
  user: one(users, {
    fields: [leagueMembers.userId],
    references: [users.id],
  }),
}));
