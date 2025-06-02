import fs from "fs";
import path from "path";
import { db } from "./db";
import { courses, races, horses, jockeys, trainers, raceEntries } from "@shared/schema";
import { eq } from "drizzle-orm";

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

async function fullRacingImport() {
  try {
    console.log("🏇 Starting full racing data import...");

    // Read the racing data file
    const filePath = path.join(process.cwd(), "server", "racing-data.json");
    const rawData = fs.readFileSync(filePath, "utf8");
    const racingData: RacingDataStructure = JSON.parse(rawData);

    for (const [region, regionData] of Object.entries(racingData)) {
      console.log(`📍 Processing ${region}...`);
      
      for (const [courseName, courseData] of Object.entries(regionData)) {
        console.log(`🏁 Processing ${courseName}...`);
        
        // Check if course exists, if not create it
        const existingCourse = await db.query.courses.findFirst({
          where: eq(courses.name, courseName)
        });
        
        let courseRecord;
        if (!existingCourse) {
          console.log(`✅ Creating course: ${courseName}`);
          [courseRecord] = await db.insert(courses).values({
            name: courseName,
            location: region,
          }).returning();
        } else {
          courseRecord = existingCourse;
        }

        for (const [timeKey, raceData] of Object.entries(courseData)) {
          // Check if race already exists
          const existingRace = await db.query.races.findFirst({
            where: eq(races.externalId, raceData.race_id.toString())
          });
          
          if (existingRace) {
            console.log(`⏭️  Skipping ${raceData.race_name} - already exists`);
            continue;
          }

          console.log(`✅ Creating race: ${raceData.race_name}`);
          
          // Parse race time
          const raceDateTime = new Date(`${raceData.date}T${raceData.off_time}`);
          
          // Create race
          const [raceRecord] = await db.insert(races).values({
            courseId: courseRecord.id,
            raceNumber: parseInt(timeKey.split(":")[0]) || 1,
            name: raceData.race_name,
            distance: raceData.distance,
            raceTime: raceDateTime,
            going: raceData.going,
            raceClass: raceData.race_class,
            prize: raceData.prize,
            maxRunners: raceData.field_size,
            externalId: raceData.race_id.toString(),
          }).returning();

          // Process runners
          for (const runner of raceData.runners) {
            // Create or get horse
            let horseRecord = await db.query.horses.findFirst({
              where: eq(horses.externalId, runner.horse_id.toString())
            });
            
            if (!horseRecord) {
              [horseRecord] = await db.insert(horses).values({
                name: runner.name,
                age: runner.age,
                form: runner.form,
                weight: `${runner.lbs}lbs`,
                externalId: runner.horse_id.toString(),
              }).returning();
            }

            // Create or get jockey
            let jockeyRecord = await db.query.jockeys.findFirst({
              where: eq(jockeys.externalId, runner.jockey_id.toString())
            });
            
            if (!jockeyRecord) {
              [jockeyRecord] = await db.insert(jockeys).values({
                name: runner.jockey,
                externalId: runner.jockey_id.toString(),
              }).returning();
            }

            // Create or get trainer
            let trainerRecord = await db.query.trainers.findFirst({
              where: eq(trainers.externalId, runner.trainer_id.toString())
            });
            
            if (!trainerRecord) {
              [trainerRecord] = await db.insert(trainers).values({
                name: runner.trainer,
                externalId: runner.trainer_id.toString(),
              }).returning();
            }

            // Create race entry
            await db.insert(raceEntries).values({
              raceId: raceRecord.id,
              horseId: horseRecord.id,
              jockeyId: jockeyRecord.id,
              trainerId: trainerRecord.id,
              runnerNumber: runner.number,
              odds: "2/1", // Default odds since not in data
              oddsDecimal: 3.0,
              silkUrl: runner.silk_url || null,
              position: null,
            });
          }
          
          console.log(`✅ Created ${raceData.runners.length} runners for ${raceData.race_name}`);
        }
      }
    }

    console.log("🎉 Full racing data import completed!");
    
    // Return summary
    const totalCourses = await db.select().from(courses);
    const totalRaces = await db.select().from(races);
    const totalHorses = await db.select().from(horses);
    const totalEntries = await db.select().from(raceEntries);

    console.log(`📊 Import Summary:`);
    console.log(`   - Courses: ${totalCourses.length}`);
    console.log(`   - Races: ${totalRaces.length}`);
    console.log(`   - Horses: ${totalHorses.length}`);
    console.log(`   - Entries: ${totalEntries.length}`);

  } catch (error) {
    console.error("❌ Error during full import:", error);
    throw error;
  }
}

// Run import if this file is executed directly
fullRacingImport()
  .then(() => process.exit(0))
  .catch(() => process.exit(1));

export { fullRacingImport };