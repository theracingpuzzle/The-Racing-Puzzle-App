import { useState, useEffect } from 'react';

export interface ShortlistItem {
  id: string;
  name: string;
  courseName: string;
  raceTime: string;
  raceName: string;
  raceId: string;
  jockeyName: string;
  trainerName: string;
  odds: string;
  addedAt: string;
}

const SHORTLIST_STORAGE_KEY = 'racing-shortlist';

export function useShortlist() {
  const [shortlist, setShortlist] = useState<ShortlistItem[]>([]);

  // Load shortlist from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(SHORTLIST_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Filter out old items (older than 24 hours)
        const cutoff = new Date();
        cutoff.setHours(cutoff.getHours() - 24);
        const filtered = parsed.filter((item: ShortlistItem) => 
          new Date(item.addedAt) > cutoff
        );
        setShortlist(filtered);
        
        // Update localStorage with filtered items
        if (filtered.length !== parsed.length) {
          localStorage.setItem(SHORTLIST_STORAGE_KEY, JSON.stringify(filtered));
        }
      }
    } catch (error) {
      console.error('Failed to load shortlist from localStorage:', error);
    }
  }, []);

  // Save shortlist to localStorage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem(SHORTLIST_STORAGE_KEY, JSON.stringify(shortlist));
    } catch (error) {
      console.error('Failed to save shortlist to localStorage:', error);
    }
  }, [shortlist]);

  const addToShortlist = (item: Omit<ShortlistItem, 'addedAt'>) => {
    const newItem: ShortlistItem = {
      ...item,
      addedAt: new Date().toISOString()
    };
    
    setShortlist(prev => {
      // Check if item already exists for this specific race
      const exists = prev.some(existing => existing.id === item.id && existing.raceId === item.raceId);
      if (exists) {
        return prev; // Don't add duplicates
      }
      return [...prev, newItem];
    });
  };

  const removeFromShortlist = (id: string) => {
    setShortlist(prev => prev.filter(item => item.id !== id));
  };

  const isInShortlist = (id: string, raceId?: string) => {
    return shortlist.some(item => item.id === id && (!raceId || item.raceId === raceId));
  };

  const getShortlistForRace = (raceId: string) => {
    return shortlist.filter(item => item.raceId === raceId);
  };

  const getShortlistCountForRace = (raceId: string) => {
    return shortlist.filter(item => item.raceId === raceId).length;
  };

  const clearShortlist = () => {
    setShortlist([]);
  };

  const getShortlistIds = () => {
    return shortlist.map(item => item.id);
  };

  return {
    shortlist,
    addToShortlist,
    removeFromShortlist,
    isInShortlist,
    clearShortlist,
    getShortlistIds,
    getShortlistForRace,
    getShortlistCountForRace,
    shortlistCount: shortlist.length
  };
}