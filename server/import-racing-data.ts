import { db } from "./db";
import { courses, races, horses, jockeys, trainers, raceEntries, bets, favorites, trackedHorses } from "@shared/schema";
import { notInArray } from "drizzle-orm";
import * as fs from "fs";
import * as path from "path";

interface RacingDataStructure {
  [region: string]: {
    [course: string]: {
      [time: string]: {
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
        runners: Array<{
          age: number;
          horse_id: number;
          name: string;
          sex: string;
          trainer: string;
          trainer_id: number;
          jockey: string;
          jockey_id: number;
          number: number;
          draw: number;
          lbs: number;
          form: string;
          last_run: string;
          silk_url?: string;
        }>;
      };
    };
  };
}

async function importRacingData(filename?: string) {
  try {
    console.log("🏇 Starting racing data import...");

    // Determine file path
    let filePath: string;

    if (filename) {
      // If filename provided, use it as-is
      filePath = path.join(process.cwd(), filename);
    } else {
      // If no filename, use today's date: racing-data/YYYY-MM-DD.json
      const today = new Date().toISOString().split('T')[0]; // Gets YYYY-MM-DD
      filePath = path.join(process.cwd(), "racing-data", `${today}.json`);
      console.log(`📅 Looking for today's file: racing-data/${today}.json`);
    }

    // Check if file exists
    if (!fs.existsSync(filePath)) {
      console.error(`❌ File not found: ${filePath}`);

      // Show available files to help debug
      const racingDataDir = path.join(process.cwd(), "racing-data");
      if (fs.existsSync(racingDataDir)) {
        const files = fs.readdirSync(racingDataDir).filter(f => f.endsWith('.json'));
        console.log("📁 Available files in racing-data folder:", files);
      }

      throw new Error(`Racing data file not found: ${filePath}`);
    }

    // Read the JSON file
    console.log(`📖 Reading: ${filePath}`);
    const rawData = fs.readFileSync(filePath, "utf8");
    const racingData: RacingDataStructure = JSON.parse(rawData);

    // Only clear if no courses exist yet to avoid re-importing
    const currentCourses = await db.select().from(courses);
    if (currentCourses.length <= 1) {
      console.log("🗑️  Clearing existing racing data...");
      // Clear existing race data (keep users and tracked horses)
      await db.delete(bets);
      await db.delete(favorites);
      await db.delete(raceEntries);
      await db.delete(races);
      // Skip deleting horses to preserve tracked horses
      await db.delete(jockeys);
      await db.delete(trainers);
      await db.delete(courses);
    }

    const courseMap = new Map<string, number>();
    const horseMap = new Map<number, number>();
    const jockeyMap = new Map<number, number>();
    const trainerMap = new Map<number, number>();

    // Pre-populate existing courses to avoid duplicates
    const allCourses = await db.select().from(courses);
    allCourses.forEach(course => {
      courseMap.set(course.name, course.id);
    });

    // Process each region
    for (const [region, regionData] of Object.entries(racingData)) {
      console.log(`📍 Processing ${region}...`);

      // Process each course
      for (const [courseName, courseData] of Object.entries(regionData)) {
        // Create course if not exists
        if (!courseMap.has(courseName)) {
          const [course] = await db.insert(courses).values({
            name: courseName,
            location: region,
          }).returning();
          courseMap.set(courseName, course.id);
          console.log(`✅ Created course: ${courseName}`);
        }

        // Sort races by time to get proper race numbers
        const sortedRaces = Object.entries(courseData).sort(([timeA, raceA], [timeB, raceB]) => {
          const timeToMinutes = (time: string) => {
            const [hours, minutes] = time.split(':');
            let hour24 = parseInt(hours);
            if (hour24 >= 1 && hour24 <= 11) {
              hour24 += 12; // Convert PM times to 24-hour
            }
            return hour24 * 60 + parseInt(minutes);
          };
          return timeToMinutes(raceA.off_time) - timeToMinutes(raceB.off_time);
        });

        // Process each race with proper sequential numbering
        for (let index = 0; index < sortedRaces.length; index++) {
          const [time, raceData] = sortedRaces[index];
          const courseId = courseMap.get(courseName)!;
          const raceNumber = index + 1; // Sequential race numbering

          // Parse race time - convert to 24-hour format for afternoon races
          const [hours, minutes] = raceData.off_time.split(':');
          let hour24 = parseInt(hours);

          // Convert to 24-hour format (racing typically happens 12:00 PM - 6:00 PM)
          if (hour24 >= 1 && hour24 <= 11) {
            hour24 += 12; // Convert PM times to 24-hour
          }

          const raceDateTime = new Date(raceData.date);
          raceDateTime.setHours(hour24, parseInt(minutes), 0, 0);

          // Create race
          const [race] = await db.insert(races).values({
            courseId,
            raceNumber: raceNumber,
            name: raceData.race_name,
            distance: raceData.distance,
            class: raceData.race_class,
            ground: raceData.going,
            raceTime: raceDateTime,
            status: raceDateTime > new Date() ? "upcoming" : "completed",
          }).returning();

          console.log(`🏁 Created race ${raceNumber}: ${raceData.race_name} (${raceData.runners.length} runners)`);

          // Process runners
          for (const runner of raceData.runners) {
            // Create horse if not exists
            if (!horseMap.has(runner.horse_id)) {
              const [horse] = await db.insert(horses).values({
                name: runner.name,
                age: runner.age,
                weight: `${Math.floor(runner.lbs / 14)}-${runner.lbs % 14}`, // Convert lbs to stones-pounds
                form: runner.form,
              }).returning();
              horseMap.set(runner.horse_id, horse.id);
            }

            // Create jockey if not exists
            if (!jockeyMap.has(runner.jockey_id)) {
              const [jockey] = await db.insert(jockeys).values({
                name: runner.jockey || 'Unknown Jockey',
              }).returning();
              jockeyMap.set(runner.jockey_id, jockey.id);
            }

            // Create trainer if not exists
            if (!trainerMap.has(runner.trainer_id)) {
              const [trainer] = await db.insert(trainers).values({
                name: runner.trainer || 'Unknown Trainer',
              }).returning();
              trainerMap.set(runner.trainer_id, trainer.id);
            }

            // Create race entry with authentic data including comments
            await db.insert(raceEntries).values({
              raceId: race.id,
              horseId: horseMap.get(runner.horse_id)!,
              jockeyId: jockeyMap.get(runner.jockey_id)!,
              trainerId: trainerMap.get(runner.trainer_id)!,
              runnerNumber: runner.number,
              odds: "TBC", // Could calculate from data if available
              oddsDecimal: 0, // Could calculate from data if available
              silkUrl: runner.silk_url || null, // Include authentic silk URL from racing data
              comments: runner.comment || runner.spotlight || null, // Include Racing Post comments
            });
          }

          console.log(`✅ Created ${raceData.runners.length} runners for ${raceData.race_name}`);
        }
      }
    }

    console.log("🎉 Racing data import completed successfully!");

    // Return summary
    const totalCourses = await db.select().from(courses);
    const totalRaces = await db.select().from(races);
    const totalHorses = await db.select().from(horses);
    const totalEntries = await db.select().from(raceEntries);

    return {
      courses: totalCourses.length,
      races: totalRaces.length,
      horses: totalHorses.length,
      entries: totalEntries.length,
      importedFrom: filePath
    };

  } catch (error) {
    console.error("❌ Error importing racing data:", error);
    throw error;
  }
}

export { importRacingData };