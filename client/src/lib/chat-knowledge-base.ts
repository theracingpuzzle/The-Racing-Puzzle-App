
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
  },
  {
    id: "track-horse-complete",
    title: "Complete Guide to Tracking Horses",
    content: `To track a racehorse in Racing Puzzle:

**From Racing Tab:**
1. Browse today's race cards
2. Find the horse you want to track
3. Click the star icon on the horse card
4. Horse is instantly added to your tracker

**From Tracker Tab:**
1. Click "Add Horse" button
2. Enter horse name and trainer
3. Add optional notes
4. Save to add to your tracker

**What You Can Add to a Tracked Horse Profile:**

**Distance Preferences:**
- Set optimal race distance (5f to 3m+)
- Use the distance slider in expanded view
- Categories: Sprint, Mile, Middle Distance, Staying, Ultra Distance

**Personal Notes:**
- Custom observations about the horse
- Training updates and stable news
- Performance patterns you've noticed
- Specific race conditions they prefer

**Quick Comment Templates:**
- "Promising debut" - for newcomers showing potential
- "Strong last run" - recent good performance
- "Improving form" - upward trend in performance
- "Good value" - betting opportunity
- "Watch for next run" - monitor future races
- "Trainer in form" - stable performing well
- "Needs softer ground" - going preference
- "Better over further" - distance preference
- "Suited by cut in trip" - shorter distance needed
- "Well handicapped" - good betting weight

**Trainer Information:**
- Automatically stored when tracking
- Used for performance analysis
- Helps identify stable patterns`,
    keywords: ["track", "tracking", "horse", "add horse", "profile", "distance", "notes", "trainer", "complete guide"],
    category: "tracker",
    priority: 9,
    lastUpdated: new Date().toISOString()
  },
  {
    id: "bet-types-guide",
    title: "Available Bet Types in Racing Puzzle",
    content: `Racing Puzzle supports all major bet types:

**Single Bets:**
- **Win:** Horse must finish 1st
- **Place:** Horse must finish in top positions (1st-3rd usually)
- **Each Way:** Combines Win + Place bet (pays if horse wins OR places)

**Multiple Bets:**
- **Double:** Two horses must both win their races
- **Treble:** Three horses must all win their races
- **Accumulator:** Four or more horses must all win
- **Yankee:** 11 bets on 4 selections (6 doubles, 4 trebles, 1 four-fold)
- **Lucky 15:** 15 bets on 4 selections (includes singles)
- **Patent:** 7 bets on 3 selections (includes singles)
- **Trixie:** 4 bets on 3 selections (no singles)

**System Bets:**
- **Heinz:** 57 bets on 6 selections
- **Super Heinz:** 120 bets on 7 selections
- **Goliath:** 247 bets on 8 selections

**Forecast Bets:**
- **Straight Forecast:** Pick 1st and 2nd in exact order
- **Reverse Forecast:** Pick 1st and 2nd in any order
- **Tricast:** Pick 1st, 2nd, and 3rd in exact order

**How to Record Your Bets:**
1. Go to Record tab
2. Select bet type from dropdown
3. Choose your horses and races
4. Enter stake amount and odds
5. Save to track performance

**Bet Tracking Features:**
- Automatic result calculation
- Profit/Loss tracking
- ROI analysis by bet type
- Historical bet performance`,
    keywords: ["bet", "betting", "types", "win", "place", "each way", "accumulator", "multiple", "forecast", "stake", "odds"],
    category: "betting",
    priority: 8,
    lastUpdated: new Date().toISOString()
  },
  {
    id: "comprehensive-stats",
    title: "Complete Statistics Available",
    content: `Racing Puzzle provides detailed analytics:

**Overall Performance Stats:**
- Total number of bets placed
- Win rate percentage
- Total profit/loss
- Return on investment (ROI)
- Average stake per bet
- Biggest win and loss
- Current winning/losing streak

**Distance Analysis:**
- Performance at 5f-6f (Sprints)
- Performance at 7f-1m2f (Mile races)
- Performance at 1m4f-2m (Middle distance)
- Performance at 2m+ (Staying races)
- Best and worst distance categories

**Course Performance:**
- Win rate by racecourse
- Profit/loss by venue
- Favorite courses for betting
- Course-specific patterns
- All-weather vs turf performance

**Trainer Statistics:**
- Success rate with different trainers
- Most profitable trainers to follow
- Trainer form trends
- Stable patterns and insights

**Time-Based Analysis:**
- Monthly profit/loss trends
- Seasonal performance patterns
- Day of week analysis
- Time of day betting patterns

**Bet Type Performance:**
- Win rate by bet type (Win/Place/Each Way)
- Most profitable bet types
- Multiple bet success rates
- Single vs combination bet analysis

**Advanced Metrics:**
- Strike rate (percentage of winning bets)
- Average winning odds
- Risk-adjusted returns
- Consistency scores
- Variance analysis

**Visual Charts:**
- Performance over time graphs
- Profit/loss trend lines
- Distribution of wins/losses
- Heat maps by course/distance
- Monthly comparison charts

**Export Options:**
- Download betting history as CSV
- Generate performance reports
- Share stats with league members
- Print monthly summaries

Access all statistics from the Stats tab in the main navigation.`,
    keywords: ["stats", "statistics", "analysis", "performance", "win rate", "profit", "loss", "roi", "distance", "course", "trainer", "charts", "export"],
    category: "analysis",
    priority: 8,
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
