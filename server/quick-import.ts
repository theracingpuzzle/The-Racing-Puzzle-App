import { db } from "./db";
import { courses } from "@shared/schema";
import * as fs from "fs";
import * as path from "path";

async function quickImportCourses() {
  try {
    console.log("🏇 Quick course import...");
    
    const filePath = path.join(process.cwd(), "server/racing-data.json");
    const rawData = fs.readFileSync(filePath, "utf8");
    const racingData = JSON.parse(rawData);
    
    // Extract all course names from the data structure
    const courseNames = new Set<string>();
    
    for (const region in racingData) {
      for (const courseName in racingData[region]) {
        courseNames.add(courseName);
      }
    }
    
    console.log(`Found ${courseNames.size} courses: ${Array.from(courseNames).join(', ')}`);
    
    // Insert courses quickly
    for (const courseName of courseNames) {
      const existing = await db.select().from(courses).where(eq(courses.name, courseName));
      if (existing.length === 0) {
        await db.insert(courses).values({
          name: courseName,
          location: "GB" // Default location
        });
        console.log(`✅ Added course: ${courseName}`);
      }
    }
    
    console.log("🎯 Course import completed successfully!");
    return { success: true, message: "All courses imported" };
    
  } catch (error) {
    console.error("❌ Error in quick import:", error);
    throw error;
  }
}

// Import eq function
import { eq } from "drizzle-orm";

quickImportCourses().then((result) => {
  console.log("Import completed:", result);
  process.exit(0);
}).catch((error) => {
  console.error("Import failed:", error);
  process.exit(1);
});