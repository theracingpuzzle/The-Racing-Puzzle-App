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

async function simpleRacingImport() {
  try {
    console.log("🏇 Starting simple racing data import...");

    // Read the racing data file
    const filePath = path.join(process.cwd(), "server", "racing-data.json");
    const rawData = fs.readFileSync(filePath, "utf8");
    const racingData: RacingDataStructure = JSON.parse(rawData);

    let importedCourses = 0;
    let importedRaces = 0;
    let importedHorses = 0;
    let importedEntries = 0;

    for (const [region, regionData] of Object.entries(racingData)) {
      console.log(`📍 Processing ${region}...`);
      
      for (const [courseName, courseData] of Object.entries(regionData)) {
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
          importedCourses++;
        } else {
          courseRecord = existingCourse;
        }

        for (const [timeKey, raceData] of Object.entries(courseData)) {
          // Parse race time - convert "3:45" format to "15:45:00"
          const timeStr = raceData.off_time;
          const [hours, minutes] = timeStr.split(':');
          const hour24 = parseInt(hours) < 12 && !timeStr.toLowerCase().includes('pm') ? 
            (parseInt(hours) === 12 ? 0 : parseInt(hours) + 12) : parseInt(hours);
          const formattedTime = `${hour24.toString().padStart(2, '0')}:${minutes}:00`;
          const raceDateTime = new Date(`${raceData.date}T${formattedTime}`);
          
          // Extract race number from time key or use default
          const raceNumber = parseInt(timeKey.split(":")[0]) || Object.keys(courseData).indexOf(timeKey) + 1;
          
          // Create race
          console.log(`✅ Creating race: ${raceData.race_name}`);
          const [raceRecord] = await db.insert(races).values({
            courseId: courseRecord.id,
            raceNumber: raceNumber,
            name: raceData.race_name,
            distance: raceData.distance,
            raceTime: raceDateTime,
            going: raceData.going,
            raceClass: raceData.race_class,
            prize: raceData.prize,
            maxRunners: raceData.field_size,
            status: "upcoming",
          }).returning();
          importedRaces++;

          // Process runners
          for (const runner of raceData.runners) {
            // Create or get horse
            let horseRecord = await db.query.horses.findFirst({
              where: eq(horses.name, runner.name)
            });
            
            if (!horseRecord) {
              [horseRecord] = await db.insert(horses).values({
                name: runner.name,
                age: runner.age,
                form: runner.form,
                weight: `${runner.lbs}lbs`,
              }).returning();
              importedHorses++;
            }

            // Create or get jockey
            let jockeyRecord = await db.query.jockeys.findFirst({
              where: eq(jockeys.name, runner.jockey)
            });
            
            if (!jockeyRecord) {
              [jockeyRecord] = await db.insert(jockeys).values({
                name: runner.jockey,
              }).returning();
            }

            // Create or get trainer
            let trainerRecord = await db.query.trainers.findFirst({
              where: eq(trainers.name, runner.trainer)
            });
            
            if (!trainerRecord) {
              [trainerRecord] = await db.insert(trainers).values({
                name: runner.trainer,
              }).returning();
            }

            // Create race entry
            await db.insert(raceEntries).values({
              raceId: raceRecord.id,
              horseId: horseRecord.id,
              jockeyId: jockeyRecord.id,
              trainerId: trainerRecord.id,
              runnerNumber: runner.number,
              odds: "2/1", // Default odds
              oddsDecimal: 3.0,
              silkUrl: runner.silk_url || null,
              position: null,
            });
            importedEntries++;
          }
          
          console.log(`✅ Created ${raceData.runners.length} runners for ${raceData.race_name}`);
        }
      }
    }

    console.log("🎉 Simple racing data import completed!");
    console.log(`📊 Import Summary:`);
    console.log(`   - New Courses: ${importedCourses}`);
    console.log(`   - New Races: ${importedRaces}`);
    console.log(`   - New Horses: ${importedHorses}`);
    console.log(`   - New Entries: ${importedEntries}`);

  } catch (error) {
    console.error("❌ Error during import:", error);
    throw error;
  }
}

// Run import if this file is executed directly
simpleRacingImport()
  .then(() => process.exit(0))
  .catch(() => process.exit(1));

export { simpleRacingImport };