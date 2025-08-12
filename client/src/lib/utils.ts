import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
  }).format(amount);
}

export function formatPercentage(value: number): string {
  return `${Math.round(value)}%`;
}

export function formatTime(date: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatDate(date: Date | string): string {
  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    if (isNaN(dateObj.getTime())) {
      return 'Recently';
    }
    return new Intl.DateTimeFormat('en-GB', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(dateObj);
  } catch (error) {
    return 'Recently';
  }
}

export function getTimeUntilRace(raceTime: Date): string {
  const now = new Date();
  const diffMs = raceTime.getTime() - now.getTime();
  
  if (diffMs <= 0) {
    return "Running";
  }
  
  const diffMins = Math.floor(diffMs / (1000 * 60));
  
  if (diffMins < 60) {
    return `${diffMins} mins`;
  }
  
  const diffHours = Math.floor(diffMins / 60);
  const remainingMins = diffMins % 60;
  
  if (diffHours < 24) {
    return remainingMins > 0 ? `${diffHours}h ${remainingMins}m` : `${diffHours}h`;
  }
  
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} days`;
}

export function parseOdds(odds: string): number {
  if (odds.includes('/')) {
    const [numerator, denominator] = odds.split('/').map(Number);
    return (numerator / denominator) + 1;
  }
  return parseFloat(odds);
}

export function formatOdds(decimal: number): string {
  if (decimal < 2) {
    const fraction = 1 / (decimal - 1);
    return `1/${Math.round(fraction)}`;
  }
  
  const numerator = Math.round((decimal - 1) * 100);
  const denominator = 100;
  
  // Simplify fraction
  const gcd = (a: number, b: number): number => b === 0 ? a : gcd(b, a % b);
  const commonDivisor = gcd(numerator, denominator);
  
  return `${numerator / commonDivisor}/${denominator / commonDivisor}`;
}
