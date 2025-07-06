import { db } from "./db";
import { users } from "@shared/schema";
import { scrypt, randomBytes } from "crypto";
import { promisify } from "util";

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function createTestUsers() {
  try {
    console.log("🗃️ Testing database connection...");
    
    // Test basic connection
    await db.select().from(users).limit(1);
    console.log("✅ Database connected successfully!");

    console.log("👤 Creating test users...");
    
    // Create test user
    const testUser = await db.insert(users).values({
      username: "test",
      email: "test@example.com", 
      password: "test123",
      initials: "TE"
    }).onConflictDoNothing().returning();

    // Create demo user
    const demoUser = await db.insert(users).values({
      username: "demo",
      email: "demo@example.com",
      password: await hashPassword("demo123"), 
      initials: "DE"
    }).onConflictDoNothing().returning();

    // Create admin user
    const adminUser = await db.insert(users).values({
      username: "admin",
      email: "admin@example.com",
      password: await hashPassword("admin123"),
      initials: "AD" 
    }).onConflictDoNothing().returning();

    console.log("✅ Test users created:");
    console.log("   - test/test123 (simple password)");  
    console.log("   - demo/demo123 (hashed password)");
    console.log("   - admin/admin123 (hashed password)");

    // List all users
    const allUsers = await db.select().from(users);
    console.log(`📊 Total users in database: ${allUsers.length}`);
    allUsers.forEach(user => {
      console.log(`   - ${user.username} (${user.email})`);
    });

  } catch (error) {
    console.error("❌ Database error:", error);
    process.exit(1);
  }
}

createTestUsers().then(() => {
  console.log("🎉 Test users setup complete!");
  process.exit(0);
});