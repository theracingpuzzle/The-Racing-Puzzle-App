import { db } from "./db";
import { users, horses, trackedHorses, horseNotes } from "@shared/schema";
import { eq, and } from "drizzle-orm";

async function createDemoUser() {
  try {
    console.log("Creating demo user and data...");
    
    // Check if test user already exists
    const [existingUser] = await db.select().from(users).where(eq(users.username, "test"));
    
    let testUser;
    if (existingUser) {
      testUser = existingUser;
      console.log("Test user already exists:", testUser);
    } else {
      // Create test user
      [testUser] = await db
        .insert(users)
        .values({
          username: "test",
          email: "test@example.com",
          password: "test123", // Simple password for demo
          initials: "TE"
        })
        .returning();
      console.log("Created test user:", testUser);
    }

    // Create demo horses
    const demoHorses = [
      { name: "Thunder Bay", age: 4, weight: "9-0", form: "1-3-2" },
      { name: "Royal Ascent", age: 3, weight: "8-12", form: "2-1-1" },
      { name: "Silver Streak", age: 5, weight: "9-3", form: "4-6-3" },
      { name: "Lightning Bold", age: 4, weight: "9-7", form: "1-2-1" },
      { name: "Golden Arrow", age: 3, weight: "8-10", form: "3-1-2" },
    ];

    const createdHorses = [];
    for (const horseData of demoHorses) {
      // Check if horse already exists
      const [existingHorse] = await db.select().from(horses).where(eq(horses.name, horseData.name));
      
      if (existingHorse) {
        createdHorses.push(existingHorse);
      } else {
        const [horse] = await db
          .insert(horses)
          .values(horseData)
          .returning();
        createdHorses.push(horse);
        console.log("Created horse:", horse.name);
      }
    }

    // Create tracked horses for test user
    for (const horse of createdHorses) {
      // Check if already tracked
      const existingTracked = await db
        .select()
        .from(trackedHorses)
        .where(and(eq(trackedHorses.horseId, horse.id), eq(trackedHorses.userId, testUser.id)));

      if (existingTracked.length === 0) {
        const [tracked] = await db
          .insert(trackedHorses)
          .values({
            userId: testUser.id,
            horseId: horse.id,
            notes: `Demo horse: ${horse.name}`
          })
          .returning();

        // Add some demo notes
        await db
          .insert(horseNotes)
          .values([
            {
              trackedHorseId: tracked.id,
              note: `Great potential for ${horse.name} - optimal distance 1m 2f`
            },
            {
              trackedHorseId: tracked.id,
              note: "Prefers good to firm ground conditions"
            }
          ]);
        
        console.log("Created tracked horse:", horse.name);
      }
    }

    console.log("✅ Demo user and data setup complete!");
    
  } catch (error) {
    console.error("Error creating demo user:", error);
  }
}

createDemoUser();