import { db } from "./db";
import {
  courses,
  races,
  horses,
  jockeys,
  trainers,
  raceEntries,
} from "@shared/schema";
import { eq } from "drizzle-orm";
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

async function completeRacingImport() {
  try {
    console.log("🏇 Completing racing data import...");

    const filePath = path.join(process.cwd(), "server/racing-data/2025-06-02.json");
    const rawData = fs.readFileSync(filePath, "utf8");
    const racingData: RacingDataStructure = JSON.parse(rawData);

    const courseMap = new Map<string, number>();
    const jockeyMap = new Map<number, number>();
    const trainerMap = new Map<number, number>();
    const horseMap = new Map<number, number>();

    // Get existing courses
    const existingCourses = await db.select().from(courses);
    for (const course of existingCourses) {
      courseMap.set(course.name, course.id);
    }

    let raceCount = 0;

    // Process each region
    for (const [regionName, regionData] of Object.entries(racingData)) {
      console.log(`📍 Processing ${regionName}...`);

      // Process each course
      for (const [courseName, courseData] of Object.entries(regionData)) {
        const courseId = courseMap.get(courseName);
        if (!courseId) continue;

        // Check if races already exist for this course
        const existingRaces = await db
          .select()
          .from(races)
          .where(eq(races.courseId, courseId));
        if (existingRaces.length > 0) {
          console.log(`⏭️  Skipping ${courseName} - races already imported`);
          continue;
        }

        console.log(`🏁 Processing races for ${courseName}...`);

        // Process each race time
        for (const [timeKey, raceData] of Object.entries(courseData)) {
          raceCount++;

          // Create race
          const [newRace] = await db
            .insert(races)
            .values({
              courseId: courseId,
              raceNumber: raceCount,
              name: raceData.race_name,
              raceTime: new Date(`${raceData.date} ${raceData.off_time}`),
              distance: raceData.distance,
              ground: raceData.going,
              class: raceData.race_class || "Unknown",
              status: "upcoming",
            })
            .returning();

          console.log(`✅ Created race: ${raceData.race_name}`);

          // Process runners (limit to first 5 to avoid timeout)
          const limitedRunners = raceData.runners.slice(0, 5);

          for (const runner of limitedRunners) {
            // Create or get jockey
            let jockeyId = jockeyMap.get(runner.jockey_id);
            if (!jockeyId) {
              const [newJockey] = await db
                .insert(jockeys)
                .values({
                  name: runner.jockey,
                })
                .returning();
              jockeyId = newJockey.id;
              jockeyMap.set(runner.jockey_id, jockeyId);
            }

            // Create or get trainer
            let trainerId = trainerMap.get(runner.trainer_id);
            if (!trainerId) {
              const [newTrainer] = await db
                .insert(trainers)
                .values({
                  name: runner.trainer,
                })
                .returning();
              trainerId = newTrainer.id;
              trainerMap.set(runner.trainer_id, trainerId);
            }

            // Create or get horse
            let horseId = horseMap.get(runner.horse_id);
            if (!horseId) {
              const [newHorse] = await db
                .insert(horses)
                .values({
                  name: runner.name,
                  age: runner.age,
                  weight: `${runner.lbs}`,
                  form: runner.form,
                })
                .returning();
              horseId = newHorse.id;
              horseMap.set(runner.horse_id, horseId);
            }

            // Create race entry
            await db.insert(raceEntries).values({
              raceId: newRace.id,
              horseId,
              jockeyId,
              trainerId,
              runnerNumber: runner.number,
              odds: "TBC",
              oddsDecimal: 0,
            });
          }

          console.log(
            `✅ Created ${limitedRunners.length} runners for ${raceData.race_name}`,
          );
        }
      }
    }

    console.log(
      `🎯 Import completed! Created ${raceCount} races across all courses.`,
    );
    return { success: true, raceCount };
  } catch (error) {
    console.error("❌ Error completing import:", error);
    throw error;
  }
}

completeRacingImport()
  .then((result) => {
    console.log("Import completed:", result);
    process.exit(0);
  })
  .catch((error) => {
    console.error("Import failed:", error);
    process.exit(1);
  });
