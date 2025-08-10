#!/usr/bin/env tsx

/**
 * Standalone script to update racing data in deployed app database
 * Can be run daily via cron job or GitHub Actions to keep deployed app updated
 */

import { spawn } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface DeploymentConfig {
  apiUrl: string; // e.g., "https://your-app.replit.app"
  apiKey?: string; // Optional API key for authentication
}

class RemoteRacingDataUpdater {
  private config: DeploymentConfig;

  constructor(config: DeploymentConfig) {
    this.config = config;
  }

  /**
   * Scrape today's racing data
   */
  private async scrapeRacingData(): Promise<{ date: string; data: any } | null> {
    const today = new Date().toISOString().split('T')[0];
    
    return new Promise((resolve, reject) => {
      const pythonPath = 'python3';
      const scraperPath = path.join(__dirname, 'scraper', 'manual_scrape.py');
      
      console.log(`🏇 Scraping racing data for ${today}...`);
      
      const pythonProcess = spawn(pythonPath, [scraperPath, 'today'], {
        cwd: path.join(__dirname, 'scraper'),
        env: { 
          ...process.env, 
          PYTHONPATH: path.join(__dirname, 'scraper')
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
        if (code === 0) {
          console.log("✅ Scraping completed successfully");
          
          try {
            const racingDataDir = path.join(__dirname, 'racing-data');
            const todayFile = path.join(racingDataDir, `${today}.json`);
            
            if (fs.existsSync(todayFile)) {
              const rawData = fs.readFileSync(todayFile, 'utf-8');
              const scrapedData = JSON.parse(rawData);
              
              resolve({
                date: today,
                data: scrapedData
              });
            } else {
              console.error(`❌ Expected data file not found: ${todayFile}`);
              resolve(null);
            }
          } catch (parseError) {
            console.error("❌ Failed to parse scraped data:", parseError);
            resolve(null);
          }
        } else {
          console.error(`❌ Scraping failed with exit code: ${code}`);
          console.error('Error output:', error);
          resolve(null);
        }
      });

      pythonProcess.on('error', (err) => {
        console.error('❌ Failed to start scraper:', err);
        reject(err);
      });
    });
  }

  /**
   * Send scraped data to deployed app
   */
  private async sendDataToDeployment(racingData: { date: string; data: any }): Promise<boolean> {
    try {
      const url = `${this.config.apiUrl}/api/racing-data/store`;
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      
      if (this.config.apiKey) {
        headers['Authorization'] = `Bearer ${this.config.apiKey}`;
      }

      console.log(`📡 Sending data to: ${url}`);
      
      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          date: racingData.date,
          data: racingData.data,
          source: 'automated_update'
        })
      });

      if (response.ok) {
        const result = await response.json();
        console.log(`✅ Data sent successfully:`, result.message);
        return true;
      } else {
        const errorText = await response.text();
        console.error(`❌ Failed to send data: ${response.status} ${response.statusText}`);
        console.error('Response:', errorText);
        return false;
      }
    } catch (error) {
      console.error('❌ Network error sending data:', error);
      return false;
    }
  }

  /**
   * Full update process: scrape and send to deployment
   */
  async updateDeployment(): Promise<boolean> {
    try {
      console.log(`🚀 Starting racing data update for deployment: ${this.config.apiUrl}`);
      
      // Step 1: Scrape the data
      const racingData = await this.scrapeRacingData();
      if (!racingData) {
        console.error("❌ No racing data to send");
        return false;
      }

      // Step 2: Send to deployment
      const success = await this.sendDataToDeployment(racingData);
      
      if (success) {
        console.log(`🎉 Successfully updated racing data for ${racingData.date}`);
        return true;
      } else {
        console.error("❌ Failed to update deployment");
        return false;
      }
    } catch (error) {
      console.error('❌ Update process failed:', error);
      return false;
    }
  }
}

// CLI usage
async function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0) {
    console.log(`
Usage: tsx update-racing-data.ts <deployment-url> [api-key]

Example:
  tsx update-racing-data.ts https://your-app.replit.app
  tsx update-racing-data.ts https://your-app.replit.app optional-api-key

This script will:
1. Scrape today's racing data
2. Send it to your deployed app's database
3. Keep your live app updated without redeployment
    `);
    process.exit(1);
  }

  const apiUrl = args[0];
  const apiKey = args[1];

  const updater = new RemoteRacingDataUpdater({ apiUrl, apiKey });
  const success = await updater.updateDeployment();
  
  process.exit(success ? 0 : 1);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}

export { RemoteRacingDataUpdater };