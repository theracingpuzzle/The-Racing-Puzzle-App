import { db } from "./db";
import { courses, races, horses, jockeys, trainers, raceEntries, bets, favorites, trackedHorses } from "@shared/schema";
import { notInArray } from "drizzle-orm";
import * as fs from "fs";
import * as path from "path";

interface RacingDataStructure {
  [region: string]: {
    [course: string]: {
      [time: string]: {
        // Core race data
        course: string;
        course_id: number;
        race_id: number;
        date: string;
        off_time: string;
        race_name: string;
        distance: string;
        distance_f: number;
        region: string;
        pattern?: string;
        race_class: string;
        type: string;
        age_band: string;
        prize: string;
        field_size: number;
        going: string;

        // Additional race metadata
        race_conditions?: string;
        race_status?: string;
        weather?: string;
        rail_position?: string;
        winning_time?: string;
        race_comment?: string;

        runners: Array<{
          // Core runner data
          age: number;
          horse_id: number;
          name: string;
          dob?: string;
          sex: string;
          sex_code?: string;
          colour?: string;
          region?: string;
          trainer: string;
          trainer_id: number;
          trainer_location?: string;
          jockey: string;
          jockey_id: number;
          number: number;
          draw?: number;
          lbs: number;
          form: string;
          last_run: string;
          silk_url?: string;

          // Breeding information
          breeder?: string;
          dam?: string;
          dam_region?: string;
          sire?: string;
          sire_region?: string;
          grandsire?: string;
          damsire?: string;
          damsire_region?: string;

          // Ratings and performance
          ofr?: number;
          rpr?: number;
          ts?: number;
          trainer_rtf?: string;

          // Racing Post editorial
          comment?: string;
          spotlight?: string;
          quotes?: string;
          stable_tour?: string;

          // Equipment and conditions
          headgear?: string;
          headgear_first?: string;

          // Ownership
          owner?: string;
          prev_trainers?: Array<{
            trainer: string;
            trainer_id: number;
            change_date: string;
          }>;
          prev_owners?: Array<{
            owner: string;
            owner_id: number;
            change_date: string;
          }>;

          // Performance statistics
          trainer_14_days?: {
            runs: number;
            wins: number;
            percent: number;
          };
          stats?: {
            course?: {
              runs: string;
              wins: string;
            };
            distance?: {
              runs: string;
              wins: string;
            };
            going?: {
              runs: string;
              wins: string;
            };
            jockey?: {
              last_14_runs: string;
              last_14_wins: string;
              last_14_wins_pct: string;
              last_14_profit: string;
              ovr_runs: string;
              ovr_wins: string;
              ovr_wins_pct: string;
              ovr_profit: string;
            };
            trainer?: {
              last_14_runs: string;
              last_14_wins: string;
              last_14_wins_pct: string;
              last_14_profit: string;
              ovr_runs: string;
              ovr_wins: string;
              ovr_wins_pct: string;
              ovr_profit: string;
            };
          };

          // Catch any additional fields
          [key: string]: any;
        }>;

        // Additional race fields
        [key: string]: any;
      };
    };
  };
}

async function importRacingData(filename?: string) {
  try {
    console.log("🏇 Starting ENHANCED racing data import...");

    // Determine file path
    let filePath: string;

    if (filename) {
      filePath = path.join(process.cwd(), filename);
    } else {
      const today = new Date().toISOString().split('T')[0];
      filePath = path.join(process.cwd(), "racing-data", `${today}.json`);
      console.log(`📅 Looking for today's file: racing-data/${today}.json`);
    }

    if (!fs.existsSync(filePath)) {
      console.error(`❌ File not found: ${filePath}`);
      const racingDataDir = path.join(process.cwd(), "racing-data");
      if (fs.existsSync(racingDataDir)) {
        const files = fs.readdirSync(racingDataDir).filter(f => f.endsWith('.json'));
        console.log("📁 Available files in racing-data folder:", files);
      }
      throw new Error(`Racing data file not found: ${filePath}`);
    }

    console.log(`📖 Reading: ${filePath}`);
    const rawData = fs.readFileSync(filePath, "utf8");
    const racingData: RacingDataStructure = JSON.parse(rawData);

    // Log what fields we're getting to help with UI development
    console.log("🔍 Analyzing data structure...");
    const sampleRace = Object.values(racingData)[0]?.[Object.keys(Object.values(racingData)[0])[0]]?.[Object.keys(Object.values(Object.values(racingData)[0])[0])[0]];
    if (sampleRace) {
      console.log("📊 Race-level fields available:", Object.keys(sampleRace).filter(k => k !== 'runners'));
      if (sampleRace.runners?.[0]) {
        console.log("🐎 Runner-level fields available:", Object.keys(sampleRace.runners[0]));
      }
    }

    // Clear existing data
    console.log("🗑️  Clearing existing racing data...");
    await db.delete(bets);
    await db.delete(favorites);
    await db.delete(raceEntries);
    await db.delete(races);
    await db.delete(jockeys);
    await db.delete(trainers);
    await db.delete(courses);

    const courseMap = new Map<string, number>();
    const horseMap = new Map<number, number>();
    const jockeyMap = new Map<number, number>();
    const trainerMap = new Map<number, number>();

    // Process each region
    for (const [region, regionData] of Object.entries(racingData)) {
      console.log(`📍 Processing ${region}...`);

      for (const [courseName, courseData] of Object.entries(regionData)) {
        // Create course with all available data
        if (!courseMap.has(courseName)) {
          const sampleRaceForCourse = Object.values(courseData)[0];
          const [course] = await db.insert(courses).values({
            name: courseName,
            location: region,
            // Store additional course metadata as JSON if available
            metadata: JSON.stringify({
              region: sampleRaceForCourse?.region,
              weather: sampleRaceForCourse?.weather,
              rail_position: sampleRaceForCourse?.rail_position,
              // Capture any other course-level data
              ...Object.fromEntries(
                Object.entries(sampleRaceForCourse || {})
                  .filter(([key]) => !['runners', 'course', 'course_id', 'race_id', 'date', 'off_time', 'race_name'].includes(key))
              )
            })
          }).returning();
          courseMap.set(courseName, course.id);
          console.log(`✅ Created course: ${courseName} with extended metadata`);
        }

        // Sort races by time
        const sortedRaces = Object.entries(courseData).sort(([timeA, raceA], [timeB, raceB]) => {
          const timeToMinutes = (time: string) => {
            const [hours, minutes] = time.split(':');
            let hour24 = parseInt(hours);
            if (hour24 >= 1 && hour24 <= 11) {
              hour24 += 12;
            }
            return hour24 * 60 + parseInt(minutes);
          };
          return timeToMinutes(raceA.off_time) - timeToMinutes(raceB.off_time);
        });

        // Process each race with ALL available data
        for (let index = 0; index < sortedRaces.length; index++) {
          const [time, raceData] = sortedRaces[index];
          const courseId = courseMap.get(courseName)!;
          const raceNumber = index + 1;

          // Parse race time
          const [hours, minutes] = raceData.off_time.split(':');
          let hour24 = parseInt(hours);
          if (hour24 >= 1 && hour24 <= 11) {
            hour24 += 12;
          }

          const raceDateTime = new Date(raceData.date);
          raceDateTime.setHours(hour24, parseInt(minutes), 0, 0);

          // Create race with ALL available fields
          const [race] = await db.insert(races).values({
            courseId,
            raceNumber: raceNumber,
            name: raceData.race_name,
            distance: raceData.distance,
            class: raceData.race_class,
            ground: raceData.going,
            raceTime: raceDateTime,
            status: raceDateTime > new Date() ? "upcoming" : "completed",
            // Store ALL additional race data as JSON for UI access
            metadata: JSON.stringify({
              distance_f: raceData.distance_f,
              pattern: raceData.pattern,
              type: raceData.type,
              age_band: raceData.age_band,
              prize: raceData.prize,
              field_size: raceData.field_size,
              race_conditions: raceData.race_conditions,
              race_status: raceData.race_status,
              weather: raceData.weather,
              rail_position: raceData.rail_position,
              winning_time: raceData.winning_time,
              race_comment: raceData.race_comment,
              // Capture ANY other race-level fields dynamically
              ...Object.fromEntries(
                Object.entries(raceData)
                  .filter(([key]) => !['runners', 'course', 'course_id', 'race_id', 'date', 'off_time', 'race_name', 'distance', 'race_class', 'going'].includes(key))
              )
            })
          }).returning();

          console.log(`🏁 Created race ${raceNumber}: ${raceData.race_name} with FULL metadata (${raceData.runners.length} runners)`);

          // Process runners with ALL available data
          for (const runner of raceData.runners) {
            // Create horse with FULL Racing Post data
            if (!horseMap.has(runner.horse_id)) {
              const [horse] = await db.insert(horses).values({
                name: runner.name,
                age: runner.age,
                weight: `${Math.floor(runner.lbs / 14)}-${runner.lbs % 14}`,
                form: runner.form,
                // Store ALL horse data including breeding, ratings, history
                metadata: JSON.stringify({
                  // Basic details
                  dob: runner.dob,
                  sex: runner.sex,
                  sex_code: runner.sex_code,
                  colour: runner.colour,
                  region: runner.region,

                  // Breeding information
                  breeder: runner.breeder,
                  dam: runner.dam,
                  dam_region: runner.dam_region,
                  sire: runner.sire,
                  sire_region: runner.sire_region,
                  grandsire: runner.grandsire,
                  damsire: runner.damsire,
                  damsire_region: runner.damsire_region,

                  // Ratings
                  ofr: runner.ofr,
                  rpr: runner.rpr,
                  ts: runner.ts,

                  // Ownership history
                  prev_owners: runner.prev_owners,
                  prev_trainers: runner.prev_trainers,

                  // Performance data
                  last_run: runner.last_run,

                  // Capture any other horse fields
                  ...Object.fromEntries(
                    Object.entries(runner)
                      .filter(([key]) => ![
                        'horse_id', 'name', 'age', 'lbs', 'form', 'trainer', 'trainer_id', 
                        'jockey', 'jockey_id', 'number', 'draw', 'dob', 'sex', 'sex_code',
                        'colour', 'region', 'breeder', 'dam', 'dam_region', 'sire', 'sire_region',
                        'grandsire', 'damsire', 'damsire_region', 'ofr', 'rpr', 'ts',
                        'prev_owners', 'prev_trainers', 'last_run'
                      ].includes(key))
                  )
                })
              }).returning();
              horseMap.set(runner.horse_id, horse.id);
            }

            // Create jockey with performance data
            if (!jockeyMap.has(runner.jockey_id)) {
              const [jockey] = await db.insert(jockeys).values({
                name: runner.jockey || 'Unknown Jockey',
                // Store jockey performance statistics
                metadata: JSON.stringify({
                  jockey_id: runner.jockey_id,
                  stats: runner.stats?.jockey,
                  // Any other jockey data
                })
              }).returning();
              jockeyMap.set(runner.jockey_id, jockey.id);
            }

            // Create trainer with performance data and location
            if (!trainerMap.has(runner.trainer_id)) {
              const [trainer] = await db.insert(trainers).values({
                name: runner.trainer || 'Unknown Trainer',
                metadata: JSON.stringify({
                  trainer_id: runner.trainer_id,
                  location: runner.trainer_location,
                  trainer_14_days: runner.trainer_14_days,
                  trainer_rtf: runner.trainer_rtf,
                  stats: runner.stats?.trainer,
                  // Any other trainer data
                })
              }).returning();
              trainerMap.set(runner.trainer_id, trainer.id);
            }

            // Create race entry with ALL Racing Post data
            await db.insert(raceEntries).values({
              raceId: race.id,
              horseId: horseMap.get(runner.horse_id)!,
              jockeyId: jockeyMap.get(runner.jockey_id)!,
              trainerId: trainerMap.get(runner.trainer_id)!,
              runnerNumber: runner.number,
              odds: "TBC",
              oddsDecimal: 0,
              silkUrl: runner.silk_url || null,
              comments: runner.comment || runner.spotlight || null,
              // Store ALL Racing Post entry-specific data
              metadata: JSON.stringify({
                // Position and equipment
                draw: runner.draw,
                headgear: runner.headgear,
                headgear_first: runner.headgear_first,

                // Ownership
                owner: runner.owner,

                // Racing Post editorial
                comment: runner.comment,
                spotlight: runner.spotlight,
                quotes: runner.quotes,
                stable_tour: runner.stable_tour,

                // Performance statistics
                stats: runner.stats,

                // Trainer form
                trainer_14_days: runner.trainer_14_days,
                trainer_rtf: runner.trainer_rtf,

                // Capture all other entry fields
                ...Object.fromEntries(
                  Object.entries(runner)
                    .filter(([key]) => ![
                      'horse_id', 'trainer_id', 'jockey_id', 'number', 'silk_url', 
                      'comment', 'spotlight', 'draw', 'headgear', 'headgear_first',
                      'owner', 'quotes', 'stable_tour', 'stats', 'trainer_14_days',
                      'trainer_rtf'
                    ].includes(key))
                )
              })
            });
          }

          console.log(`✅ Created ${raceData.runners.length} runners with FULL metadata for ${raceData.race_name}`);
        }
      }
    }

    console.log("🎉 ENHANCED racing data import completed successfully!");

    // Return comprehensive summary
    const totalCourses = await db.select().from(courses);
    const totalRaces = await db.select().from(races);
    const totalHorses = await db.select().from(horses);
    const totalEntries = await db.select().from(raceEntries);

    return {
      courses: totalCourses.length,
      races: totalRaces.length,
      horses: totalHorses.length,
      entries: totalEntries.length,
      importedFrom: filePath,
      enhancedData: true, // Flag to indicate this is the enhanced version
      dataFields: {
        raceFields: Object.keys(sampleRace || {}).filter(k => k !== 'runners'),
        runnerFields: Object.keys(sampleRace?.runners?.[0] || {})
      }
    };

  } catch (error) {
    console.error("❌ Error importing enhanced racing data:", error);
    throw error;
  }
}

export { importRacingData };