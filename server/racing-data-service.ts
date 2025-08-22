import { db } from "./db";
import { racingData } from "@shared/schema";
import { eq, sql } from "drizzle-orm";
import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export class RacingDataService {
  /**
   * Load racing data from database first, fallback to file system for development
   */
  static async getRacingData(date: string): Promise<{ data: any; dataSource: string; fileDate: string } | null> {
    try {
      // Try database first
      const [dbData] = await db
        .select()
        .from(racingData)
        .where(eq(racingData.date, date))
        .limit(1);

      if (dbData) {
        return {
          data: dbData.data,
          dataSource: `${dbData.dataSource} (Database)`,
          fileDate: dbData.date
        };
      }

      // Fallback to file system for development
      if (process.env.NODE_ENV === 'development') {
        const racingDataDir = path.join(__dirname, "racing-data");
        const filePath = path.join(racingDataDir, `${date}.json`);
        
        if (fs.existsSync(filePath)) {
          const rawData = fs.readFileSync(filePath, 'utf-8');
          const fileData = JSON.parse(rawData);
          
          // Store in database for future use
          await this.storeRacingData(date, fileData, "file_system_fallback");
          
          return {
            data: fileData,
            dataSource: `${date}.json (File System)`,
            fileDate: date
          };
        }
      }

      return null;
    } catch (error) {
      console.error("Error loading racing data:", error);
      return null;
    }
  }

  /**
   * Get most recent racing data available
   */
  static async getMostRecentRacingData(maxDate: string = new Date().toISOString().split('T')[0]): Promise<{ data: any; dataSource: string; fileDate: string } | null> {
    try {
      // Try database first - get most recent data up to maxDate
      const [dbData] = await db
        .select()
        .from(racingData)
        .where(sql`${racingData.date} <= ${maxDate}`)
        .orderBy(sql`${racingData.date} DESC`)
        .limit(1);

      if (dbData) {
        return {
          data: dbData.data,
          dataSource: `${dbData.dataSource} (Database)`,
          fileDate: dbData.date
        };
      }

      // For development, check file system
      if (process.env.NODE_ENV === 'development') {
        const racingDataDir = path.join(__dirname, "racing-data");
        
        if (fs.existsSync(racingDataDir)) {
          const allFiles = fs.readdirSync(racingDataDir);
          
          const files = allFiles
            .filter(file => file.endsWith('.json') && file.match(/^\d{4}-\d{2}-\d{2}\.json$/))
            .map(file => file.replace('.json', ''))
            .filter(date => date <= maxDate)
            .sort()
            .reverse();
          
          if (files.length > 0) {
            const mostRecentDate = files[0];
            return await this.getRacingData(mostRecentDate);
          }
        }
      }

      return null;
    } catch (error) {
      console.error("Error loading most recent racing data:", error);
      return null;
    }
  }

  /**
   * Store racing data in database
   */
  static async storeRacingData(date: string, data: any, source: string = "manual_import"): Promise<void> {
    try {
      await db
        .insert(racingData)
        .values({
          date,
          data,
          dataSource: source,
        })
        .onConflictDoUpdate({
          target: racingData.date,
          set: {
            data,
            dataSource: source,
            updatedAt: new Date(),
          },
        });
      
      console.log(`✅ Racing data stored for ${date} from ${source}`);
    } catch (error) {
      console.error("❌ Error storing racing data:", error);
      throw error;
    }
  }

  /**
   * Store scraped racing data directly from scraper output
   */
  static async storeScrapedData(date: string, scrapedData: any): Promise<void> {
    return this.storeRacingData(date, scrapedData, "daily_scraper");
  }

  /**
   * Import all file-based racing data to database
   */
  static async importFileDataToDatabase(): Promise<void> {
    if (process.env.NODE_ENV !== 'development') {
      return;
    }

    try {
      const racingDataDir = path.join(__dirname, "racing-data");
      
      if (!fs.existsSync(racingDataDir)) {
        return;
      }

      const files = fs.readdirSync(racingDataDir)
        .filter(file => file.endsWith('.json') && file.match(/^\d{4}-\d{2}-\d{2}\.json$/));

      for (const file of files) {
        const date = file.replace('.json', '');
        const filePath = path.join(racingDataDir, file);
        
        // Check if already in database
        const [existing] = await db
          .select()
          .from(racingData)
          .where(eq(racingData.date, date))
          .limit(1);

        if (!existing) {
          const rawData = fs.readFileSync(filePath, 'utf-8');
          const fileData = JSON.parse(rawData);
          
          await this.storeRacingData(date, fileData, "file_import");
          console.log(`Imported racing data for ${date}`);
        }
      }
    } catch (error) {
      console.error("Error importing file data to database:", error);
    }
  }
}