import { spawn } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { importRacingData } from './import-racing-data';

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
      const scraperPath = path.join(__dirname, 'scraper', 'racecards.py');
      
      console.log(`Executing: ${pythonPath} ${scraperPath} today`);
      console.log(`Working directory: ${path.join(__dirname, 'scraper')}`);
      
      return new Promise<boolean>((resolve, reject) => {
        const pythonProcess = spawn(pythonPath, [scraperPath, 'today'], {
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
          console.log('Stdout output:', output);
          console.log('Stderr output:', error);
          
          if (code === 0) {
            console.log('Racing data scraper completed successfully');
            
            // Import the scraped data into the database
            const today = new Date().toISOString().split('T')[0];
            const dataFile = path.join(__dirname, 'racing-data', `${today}.json`);
            
            console.log(`Checking for data file: ${dataFile}`);
            
            if (fs.existsSync(dataFile)) {
              console.log('Data file found, importing...');
              try {
                await importRacingData(`server/racing-data/${today}.json`);
                console.log('Racing data imported successfully');
                resolve(true);
              } catch (importError) {
                console.error('Error importing racing data:', importError);
                resolve(false);
              }
            } else {
              console.error('Racing data file not found:', dataFile);
              console.log('Available files:', fs.readdirSync(path.join(__dirname, 'racing-data')));
              resolve(false);
            }
          } else {
            console.error('Racing data scraper failed with code:', code);
            console.error('Error output:', error);
            console.error('Standard output:', output);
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