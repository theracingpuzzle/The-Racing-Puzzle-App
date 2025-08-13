
export interface KnowledgeItem {
  id: string;
  title: string;
  content: string;
  keywords: string[];
  category: string;
  priority: number;
  lastUpdated: string;
}

export const KNOWLEDGE_BASE: KnowledgeItem[] = [
  {
    id: "getting-started",
    title: "Getting Started with Racing Puzzle",
    content: `Welcome to Racing Puzzle! Here's how to get started:

1. **Racing Tab**: View today's racing cards and horse information
2. **Tracker Tab**: Add horses to track their performance
3. **Stats Tab**: View your betting statistics and performance
4. **Leagues Tab**: Join or create betting leagues with friends
5. **Record Tab**: Track your bets and see results

The app works best when you track horses you're interested in and record your bets to analyze performance.`,
    keywords: ["getting", "started", "welcome", "overview", "introduction", "how", "begin"],
    category: "general",
    priority: 10,
    lastUpdated: new Date().toISOString()
  },
  {
    id: "add-horse-tracker",
    title: "How to Add a Horse to Tracker",
    content: `To add a horse to your tracker:

1. Go to the Racing tab
2. Find the horse you want to track
3. Click the "Track" button on the horse card
4. Or go to Tracker tab → Click "Add Horse" → Search and select

Once added, you can:
- Set optimal distance preferences
- Add personal notes
- Use quick comment templates
- View detailed statistics`,
    keywords: ["add", "horse", "track", "tracker", "add horse", "tracking"],
    category: "tracker",
    priority: 9,
    lastUpdated: new Date().toISOString()
  },
  {
    id: "record-bet",
    title: "Recording Your Bets",
    content: `To record a bet:

1. Go to the Record tab
2. Click "Add New Bet"
3. Select the horse and race
4. Enter stake amount and odds
5. Choose bet type (Win/Place/Each Way)
6. Save the bet

The app will automatically track results and update your statistics when races are completed.`,
    keywords: ["record", "bet", "betting", "stake", "odds", "win", "place", "each way"],
    category: "betting",
    priority: 8,
    lastUpdated: new Date().toISOString()
  },
  {
    id: "understanding-stats",
    title: "Understanding Your Statistics",
    content: `Your Stats page shows:

- **Overall Performance**: Win rate, profit/loss, ROI
- **By Distance**: Performance at different race distances
- **By Course**: Which racecourses you perform best at
- **By Trainer**: Success with different trainers
- **Monthly Trends**: Performance over time

Use these insights to improve your betting strategy and identify patterns in your selections.`,
    keywords: ["stats", "statistics", "performance", "analysis", "win rate", "profit", "loss", "roi"],
    category: "analysis",
    priority: 7,
    lastUpdated: new Date().toISOString()
  },
  {
    id: "quick-comments",
    title: "Using Quick Comments",
    content: `Quick Comments help you rapidly add notes to horses:

**Categories available:**
- Form: "Good recent form", "Poor last run", "First time out"
- Going: "Needs soft ground", "Better on firm", "All-weather specialist"
- Distance: "Stays well", "Speed horse", "Needs further"
- General: "Consistent performer", "Inconsistent", "Well handicapped"

Access via the horse card → Quick Comment button → Select category → Choose option`,
    keywords: ["quick", "comment", "comments", "notes", "form", "going", "distance"],
    category: "tracker",
    priority: 6,
    lastUpdated: new Date().toISOString()
  }
];

export function searchKnowledgeBase(query: string): KnowledgeItem[] {
  const searchTerms = query.toLowerCase().split(' ');
  
  return KNOWLEDGE_BASE
    .map(item => {
      let score = 0;
      const titleWords = item.title.toLowerCase();
      const contentWords = item.content.toLowerCase();
      
      searchTerms.forEach(term => {
        // Title matches score higher
        if (titleWords.includes(term)) score += 3;
        if (contentWords.includes(term)) score += 1;
        if (item.keywords.some(keyword => keyword.includes(term))) score += 2;
      });
      
      return { ...item, score };
    })
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score || b.priority - a.priority)
    .slice(0, 3);
}
