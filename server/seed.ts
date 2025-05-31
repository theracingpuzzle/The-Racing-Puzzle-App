import { db } from "./db";
import { 
  users, courses, races, horses, jockeys, trainers, raceEntries 
} from "@shared/schema";

async function seedDatabase() {
  try {
    console.log("🌱 Starting database seed...");

    // Create sample user
    const [user] = await db.insert(users).values({
      username: "johndoe",
      email: "john@example.com", 
      password: "hashedpassword",
      initials: "JD"
    }).returning();

    console.log("✅ Created user:", user.username);

    // Create courses
    const courseData = [
      { name: "Cheltenham", location: "Gloucestershire" },
      { name: "Kempton", location: "Surrey" },
      { name: "Newmarket", location: "Suffolk" },
      { name: "Ascot", location: "Berkshire" },
      { name: "York", location: "North Yorkshire" }
    ];

    const createdCourses = await db.insert(courses).values(courseData).returning();
    console.log("✅ Created courses:", createdCourses.length);

    // Create horses
    const horseData = [
      { name: "Thunder Bay", age: 4, weight: "9-0", form: "1-3-2" },
      { name: "Royal Ascent", age: 3, weight: "8-12", form: "2-1-1" },
      { name: "Silver Streak", age: 5, weight: "9-3", form: "4-6-3" },
      { name: "Lightning Bold", age: 4, weight: "9-7", form: "1-2-1" },
      { name: "Golden Arrow", age: 3, weight: "8-10", form: "3-1-2" },
      { name: "Midnight Express", age: 5, weight: "9-5", form: "2-4-1" },
      { name: "Storm Chaser", age: 4, weight: "8-13", form: "1-1-3" },
      { name: "Fire Dance", age: 3, weight: "8-8", form: "3-2-4" }
    ];

    const createdHorses = await db.insert(horses).values(horseData).returning();
    console.log("✅ Created horses:", createdHorses.length);

    // Create jockeys
    const jockeyData = [
      { name: "R. Moore" },
      { name: "W. Buick" },
      { name: "T. Marquand" },
      { name: "L. Dettori" },
      { name: "H. Doyle" },
      { name: "A. Kirby" },
      { name: "J. Spencer" },
      { name: "S. De Sousa" }
    ];

    const createdJockeys = await db.insert(jockeys).values(jockeyData).returning();
    console.log("✅ Created jockeys:", createdJockeys.length);

    // Create trainers
    const trainerData = [
      { name: "A. O'Brien" },
      { name: "C. Appleby" },
      { name: "M. Johnston" },
      { name: "J. Gosden" },
      { name: "W. Haggas" },
      { name: "N. Henderson" },
      { name: "P. Nicholls" },
      { name: "D. Pipe" }
    ];

    const createdTrainers = await db.insert(trainers).values(trainerData).returning();
    console.log("✅ Created trainers:", createdTrainers.length);

    // Create races for today
    const today = new Date();
    const raceData = [
      {
        courseId: createdCourses[0].id, // Cheltenham
        raceNumber: 1,
        name: "Maiden Stakes",
        distance: "1m 2f",
        class: "Class 5",
        ground: "Good",
        raceTime: new Date(today.getTime() + 30 * 60000), // 30 minutes from now
        status: "upcoming"
      },
      {
        courseId: createdCourses[0].id, // Cheltenham
        raceNumber: 2,
        name: "Handicap Stakes",
        distance: "7f",
        class: "Class 3",
        ground: "Good to Firm", 
        raceTime: new Date(today.getTime() + 65 * 60000), // 65 minutes from now
        status: "upcoming"
      },
      {
        courseId: createdCourses[2].id, // Newmarket
        raceNumber: 1,
        name: "Novice Stakes",
        distance: "1m",
        class: "Class 4",
        ground: "Firm",
        raceTime: new Date(today.getTime() + 45 * 60000), // 45 minutes from now
        status: "upcoming"
      },
      {
        courseId: createdCourses[2].id, // Newmarket
        raceNumber: 2,
        name: "Listed Stakes",
        distance: "1m 4f",
        class: "Listed",
        ground: "Good to Firm",
        raceTime: new Date(today.getTime() + 80 * 60000), // 80 minutes from now
        status: "upcoming"
      }
    ];

    const createdRaces = await db.insert(races).values(raceData).returning();
    console.log("✅ Created races:", createdRaces.length);

    // Create race entries
    const entryData = [];
    for (let i = 0; i < createdRaces.length; i++) {
      const race = createdRaces[i];
      const numRunners = Math.floor(Math.random() * 4) + 4; // 4-7 runners per race
      
      for (let j = 0; j < numRunners; j++) {
        const horseIndex = (i * numRunners + j) % createdHorses.length;
        const jockeyIndex = (i * numRunners + j) % createdJockeys.length;
        const trainerIndex = (i * numRunners + j) % createdTrainers.length;
        
        // Generate realistic odds
        const oddsOptions = ["2/1", "3/1", "4/1", "5/1", "6/1", "7/1", "8/1", "9/1", "10/1", "12/1", "14/1", "16/1", "20/1"];
        const selectedOdds = oddsOptions[Math.floor(Math.random() * oddsOptions.length)];
        const oddsDecimal = selectedOdds === "2/1" ? 3.0 : 
                           selectedOdds === "3/1" ? 4.0 :
                           selectedOdds === "4/1" ? 5.0 :
                           selectedOdds === "5/1" ? 6.0 :
                           selectedOdds === "6/1" ? 7.0 :
                           selectedOdds === "7/1" ? 8.0 :
                           selectedOdds === "8/1" ? 9.0 :
                           selectedOdds === "9/1" ? 10.0 :
                           selectedOdds === "10/1" ? 11.0 :
                           selectedOdds === "12/1" ? 13.0 :
                           selectedOdds === "14/1" ? 15.0 :
                           selectedOdds === "16/1" ? 17.0 : 21.0;

        entryData.push({
          raceId: race.id,
          horseId: createdHorses[horseIndex].id,
          jockeyId: createdJockeys[jockeyIndex].id,
          trainerId: createdTrainers[trainerIndex].id,
          runnerNumber: j + 1,
          odds: selectedOdds,
          oddsDecimal: oddsDecimal
        });
      }
    }

    const createdEntries = await db.insert(raceEntries).values(entryData).returning();
    console.log("✅ Created race entries:", createdEntries.length);

    console.log("🎉 Database seeded successfully!");
    
  } catch (error) {
    console.error("❌ Error seeding database:", error);
    throw error;
  }
}

// Run the seed function
seedDatabase().catch(console.error);