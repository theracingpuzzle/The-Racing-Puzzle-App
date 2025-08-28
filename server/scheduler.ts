import { spawn } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { importRacingData } from './import-racing-data';
import { RacingDataService } from './racing-data-service';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export class RacingDataScheduler {
  private scheduleTimeout: NodeJS.Timeout | null = null;

  constructor() {
    this.scheduleNextFetch();
  }

  private scheduleNextFetch() {
    const now = new Date();
    const nextFetch = new Date();
    
    // Set to 6:00 AM today
    nextFetch.setHours(6, 0, 0, 0);
    
    // If it's already past 6:00 AM today, schedule for tomorrow
    if (now >= nextFetch) {
      nextFetch.setDate(nextFetch.getDate() + 1);
    }
    
    const msUntilFetch = nextFetch.getTime() - now.getTime();
    
    console.log(`Next racing data fetch scheduled for: ${nextFetch.toISOString()}`);
    
    this.scheduleTimeout = setTimeout(() => {
      this.fetchTodaysRacingData();
      this.scheduleNextFetch(); // Schedule the next fetch
    }, msUntilFetch);
  }

  public async fetchTodaysRacingData(): Promise<boolean> {
    const today = new Date().toISOString().split('T')[0];
    console.log(`Starting daily racing data fetch for ${today}...`);
    
    try {
      const pythonPath = 'python3';
      const quickScraperPath = path.join(__dirname, 'scraper', 'quick_scrape.py');
      
      console.log(`Executing: ${pythonPath} ${quickScraperPath}`);
      console.log(`Working directory: ${path.join(__dirname, 'scraper')}`);
      
      return new Promise<boolean>((resolve, reject) => {
        // Use the simpler, more reliable scraper
        const quickScraperPath = path.join(__dirname, 'scraper', 'quick_scrape.py');
        
        const pythonProcess = spawn(pythonPath, [quickScraperPath], {
          cwd: path.join(__dirname, 'scraper'),
          env: { 
            ...process.env, 
            PYTHONPATH: path.join(__dirname, 'scraper'),
            PATH: `${process.env.PATH}:/nix/store/wqhkxzzlaswkj3gimqign99sshvllcg6-python-wrapped-0.1.0/bin`
          }
        });

        let output = '';
        let error = '';

        pythonProcess.stdout.on('data', (data) => {
          output += data.toString();
        });

        pythonProcess.stderr.on('data', (data) => {
          error += data.toString();
        });

        pythonProcess.on('close', async (code) => {
          console.log(`Python process exited with code: ${code}`);
          
          if (code === 0) {
            console.log("✅ Python scraper completed successfully");
            
            // Check if a file was created and store it in database
            try {
              const racingDataDir = path.join(__dirname, 'racing-data');
              const todayFile = path.join(racingDataDir, `${today}.json`);
              
              if (fs.existsSync(todayFile)) {
                const rawData = fs.readFileSync(todayFile, 'utf-8');
                const scrapedData = JSON.parse(rawData);
                
                // Store directly in database
                await RacingDataService.storeScrapedData(today, scrapedData);
                console.log(`✅ Racing data stored in database for ${today}`);
                
                // Also try to import via the existing system for backup
                try {
                  await importRacingData();
                } catch (importError) {
                  console.warn("⚠️ Legacy import failed, but database storage succeeded");
                }
                
                resolve(true);
              } else {
                console.warn(`⚠️ Expected file ${todayFile} not found, trying legacy import`);
                const importResult = await importRacingData();
                resolve(!!importResult);
              }
            } catch (error) {
              console.error("❌ Failed to store scraped data in database:", error);
              
              // Fallback to legacy import
              try {
                const importResult = await importRacingData();
                resolve(!!importResult);
              } catch (importError) {
                console.error("❌ Legacy import also failed:", importError);
                resolve(false);
              }
            }
          } else {
            console.error(`❌ Python scraper failed with exit code: ${code}`);
            console.error('Error output:', error);
            resolve(false);
          }
        });

        pythonProcess.on('error', (err) => {
          console.error('Failed to start racing data scraper:', err);
          reject(err);
        });
      });
    } catch (error) {
      console.error('Error in fetchTodaysRacingData:', error);
      return false;
    }
  }

  public async fetchManually(): Promise<boolean> {
    console.log('Manual racing data fetch requested...');
    return await this.fetchTodaysRacingData();
  }

  public stop() {
    if (this.scheduleTimeout) {
      clearTimeout(this.scheduleTimeout);
      this.scheduleTimeout = null;
      console.log('Racing data scheduler stopped');
    }
  }
}

let scheduler: RacingDataScheduler | null = null;

export function startScheduler() {
  if (!scheduler) {
    scheduler = new RacingDataScheduler();
    console.log('Racing data scheduler started');
  }
  return scheduler;
}

export function stopScheduler() {
  if (scheduler) {
    scheduler.stop();
    scheduler = null;
  }
}

export function getScheduler() {
  return scheduler;
}