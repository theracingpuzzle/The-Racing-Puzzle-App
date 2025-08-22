import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { NotificationBell } from "@/components/notification-bell";
import { BetUpdateModal } from "@/components/bet-update-modal";
import { PlusCircle, Edit3, Calendar, TrendingUp, TrendingDown, Database, Filter, ChevronLeft, ChevronRight } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/lib/auth";
import { useState, useMemo } from "react";
import { format, startOfMonth, endOfMonth, isWithinInterval, subMonths, addMonths, startOfWeek, endOfWeek, eachDayOfInterval, isSameDay, isSameMonth } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import type { BetWithDetails } from "@shared/schema";

// Demo mode configuration - only for test user
const ENABLE_DEMO_MODE = false;

// Demo betting data - spread across different months for filtering
const DEMO_BETS = [
  // This month
  {
    id: -1,
    userId: -1,
    raceEntryId: -1,
    stake: 25.00,
    odds: "5/2",
    oddsDecimal: 3.5,
    betType: "win",
    status: "won",
    payout: 87.50,
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
    horseName: "Thunder Strike",
    courseName: "Newmarket",
    jockeyName: "Ryan Moore",
    trainerName: "John Gosden",
    ground: "Good to Firm",
    raceTime: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    raceName: "2:30 Handicap Stakes",
    statisticalOutcome: "won"
  },
  {
    id: -2,
    userId: -1,
    raceEntryId: -2,
    stake: 10.00,
    odds: "7/4",
    oddsDecimal: 2.75,
    betType: "each_way",
    status: "placed",
    payout: 27.50,
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
    horseName: "Midnight Express",
    courseName: "Ascot",
    jockeyName: "Frankie Dettori",
    trainerName: "Sir Michael Stoute",
    ground: "Good",
    raceTime: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
    raceName: "3:15 Group 2 Stakes",
    statisticalOutcome: "placed"
  },
  {
    id: -3,
    userId: -1,
    raceEntryId: -3,
    stake: 30.00,
    odds: "Evens",
    oddsDecimal: 2.0,
    betType: "win",
    status: "pending",
    payout: null,
    createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000), // 1 hour ago
    horseName: "Future Star",
    courseName: "Kempton",
    jockeyName: "Oisin Murphy",
    trainerName: "Andrew Balding",
    ground: "Standard",
    raceTime: new Date(Date.now() + 2 * 60 * 60 * 1000), // 2 hours from now
    raceName: "7:30 All-Weather Championship",
    statisticalOutcome: "pending"
  },
  // Last month
  {
    id: -4,
    userId: -1,
    raceEntryId: -4,
    stake: 15.00,
    odds: "9/2",
    oddsDecimal: 5.5,
    betType: "win",
    status: "lost",
    payout: null,
    createdAt: subMonths(new Date(), 1), // Last month
    horseName: "Racing Legend",
    courseName: "Cheltenham",
    jockeyName: "Ruby Walsh",
    trainerName: "Willie Mullins",
    ground: "Soft",
    raceTime: subMonths(new Date(), 1),
    raceName: "1:45 Novice Chase",
    statisticalOutcome: "lost"
  },
  {
    id: -5,
    userId: -1,
    raceEntryId: -5,
    stake: 20.00,
    odds: "6/1",
    oddsDecimal: 7.0,
    betType: "win",
    status: "won",
    payout: 140.00,
    createdAt: subMonths(new Date(), 1), // Last month
    horseName: "Golden Arrow",
    courseName: "York",
    jockeyName: "William Buick",
    trainerName: "Charlie Appleby",
    ground: "Good to Soft",
    raceTime: subMonths(new Date(), 1),
    raceName: "4:20 Listed Stakes",
    statisticalOutcome: "won"
  },
  // Two months ago
  {
    id: -6,
    userId: -1,
    raceEntryId: -6,
    stake: 5.00,
    odds: "3/1",
    oddsDecimal: 4.0,
    betType: "each_way",
    status: "lost",
    payout: null,
    createdAt: subMonths(new Date(), 2), // 2 months ago
    horseName: "Speed Demon",
    courseName: "Doncaster",
    jockeyName: "James Doyle",
    trainerName: "Mark Johnston",
    ground: "Heavy",
    raceTime: subMonths(new Date(), 2),
    raceName: "2:00 Maiden Stakes",
    statisticalOutcome: "lost"
  },
  {
    id: -7,
    userId: -1,
    raceEntryId: -7,
    stake: 12.00,
    odds: "4/1",
    oddsDecimal: 5.0,
    betType: "win",
    status: "won",
    payout: 60.00,
    createdAt: subMonths(new Date(), 2), // 2 months ago
    horseName: "Lucky Strike",
    courseName: "Goodwood",
    jockeyName: "Jim Crowley",
    trainerName: "John Gosden",
    ground: "Good",
    raceTime: subMonths(new Date(), 2),
    raceName: "3:00 Group 3 Stakes",
    statisticalOutcome: "won"
  }
];

interface Bet {
  id: number;
  userId: number;
  raceEntryId: number | null;
  stake: number;
  odds: string;
  oddsDecimal: number;
  betType: string;
  status: string;
  payout: number | null;
  createdAt: Date;
  horseName: string;
  courseName: string;
  jockeyName: string;
  trainerName: string;
  ground: string;
  raceTime: Date;
  raceName: string;
  statisticalOutcome: string;
}

export default function BetRecord() {
  const { user } = useAuth();
  const isDemoMode = false; // Disable demo mode completely 
  const currentUserId = 1; // Use default user ID

  // Demo mode (only for test user)
  const [editingBet, setEditingBet] = useState<Bet | null>(null);
  const [demoBets, setDemoBets] = useState(DEMO_BETS);
  const [selectedMonth, setSelectedMonth] = useState<string>("all");
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [calendarDate, setCalendarDate] = useState(new Date());
  const { toast } = useToast();

  // Fetch real bets (only when not in demo mode)
  const { data: realBets = [], isLoading, error } = useQuery<Bet[]>({
    queryKey: [`/api/bets/1`], // Use default user ID since no auth
    enabled: !isDemoMode,
  });

  // Get display data (demo or real)
  const bets = isDemoMode ? demoBets : realBets;

  // Generate month options from available bets
  const monthOptions = useMemo(() => {
    const months = new Set<string>();
    months.add("all");

    bets.forEach(bet => {
      const month = format(bet.createdAt, "yyyy-MM");
      months.add(month);
    });

    return Array.from(months).sort().reverse();
  }, [bets]);

  // Filter bets by selected month
  const filteredBets = useMemo(() => {
    if (selectedMonth === "all") {
      return bets;
    }

    const [year, month] = selectedMonth.split("-").map(Number);
    const startDate = startOfMonth(new Date(year, month - 1));
    const endDate = endOfMonth(new Date(year, month - 1));

    return bets.filter(bet => 
      isWithinInterval(bet.createdAt, { start: startDate, end: endDate })
    );
  }, [bets, selectedMonth]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: 'GBP',
    }).format(amount);
  };

  const getBetStatusBadge = (status: string, payout: number | null, stake: number) => {
    switch (status) {
      case "won":
        return <Badge className="bg-win-green text-white">Won</Badge>;
      case "lost":
        return <Badge className="bg-loss-red text-white">Lost</Badge>;
      case "placed":
        return <Badge className="bg-placed-orange text-white">Placed</Badge>;
      case "pending":
        return <Badge variant="outline">Pending</Badge>;
      case "void":
        return <Badge className="bg-gray-500 text-white">Void</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getBetTypeBadge = (betType: string) => {
    const typeLabel = betType === "each_way" ? "E/W" : 
                     betType === "win" ? "Win" :
                     betType === "insure" ? "Insure" :
                     betType.charAt(0).toUpperCase() + betType.slice(1);
    
    return <Badge variant="outline" className="text-xs">{typeLabel}</Badge>;
  };

  const getFinishingPositionBadge = (statisticalOutcome: string | null) => {
    if (!statisticalOutcome || statisticalOutcome === "lost") {
      return null; // No badge if didn't place
    }
    
    switch (statisticalOutcome) {
      case "won":
        return <Badge className="bg-yellow-500 text-white text-xs">1st</Badge>;
      case "placed":
        // For placed, we could show 2nd/3rd/4th but we don't have exact position data
        return <Badge className="bg-blue-500 text-white text-xs">Placed</Badge>;
      default:
        return null;
    }
  };

  const getProfit = (bet: Bet) => {
    if (bet.status === "won" || bet.status === "placed") {
      return bet.payout ? bet.payout - bet.stake : 0;
    } else if (bet.status === "lost") {
      return -bet.stake;
    } else if (bet.status === "void") {
      // Void bets return stake, so profit/loss = 0
      return 0;
    }
    return 0;
  };

  // Calculate statistics from filtered bets
  const getTotalStats = () => {
    const totalStaked = filteredBets.reduce((sum, bet) => sum + bet.stake, 0);
    const totalReturns = filteredBets.reduce((sum, bet) => {
      if (bet.status === "won" || bet.status === "placed") {
        return sum + (bet.payout || 0);
      } else if (bet.status === "void") {
        // Void bets return the stake
        return sum + bet.stake;
      }
      return sum;
    }, 0);
    
    // Calculate profit only from settled bets (exclude pending bets)
    const settledBets = filteredBets.filter(bet => bet.status !== "pending");
    const settledStaked = settledBets.reduce((sum, bet) => sum + bet.stake, 0);
    const profit = totalReturns - settledStaked;
    const winRate = settledBets.length > 0 ? (settledBets.filter(bet => bet.status === "won").length / settledBets.length) * 100 : 0;

    return { 
      totalStaked, 
      totalReturns, 
      profit, 
      winRate,
      totalBets: filteredBets.length,
      settledBets: settledBets.length
    };
  };

  // Sort bets by creation date (newest first)
  const sortedBets = [...filteredBets].sort((a, b) => 
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );



  // Calendar logic - Group bets by day and calculate daily profit/loss
  const getDailyProfitData = useMemo(() => {
    const dailyData = new Map<string, { profit: number, bets: number }>();
    
    bets.forEach(bet => {
      const dayKey = format(bet.createdAt, 'yyyy-MM-dd');
      const profit = getProfit(bet);
      
      if (dailyData.has(dayKey)) {
        const existing = dailyData.get(dayKey)!;
        existing.profit += profit;
        existing.bets += 1;
      } else {
        dailyData.set(dayKey, { profit, bets: 1 });
      }
    });
    
    return dailyData;
  }, [bets]);

  // Calendar component
  const CalendarView = () => {
    const startDate = startOfWeek(startOfMonth(calendarDate), { weekStartsOn: 1 });
    const endDate = endOfWeek(endOfMonth(calendarDate), { weekStartsOn: 1 });
    const days = eachDayOfInterval({ start: startDate, end: endDate });

    const getDayData = (day: Date) => {
      const dayKey = format(day, 'yyyy-MM-dd');
      return getDailyProfitData.get(dayKey);
    };

    const getDayColor = (day: Date) => {
      const data = getDayData(day);
      if (!data) return '';
      
      if (data.profit > 0) {
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      } else if (data.profit < 0) {
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      }
      return 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400';
    };

    return (
      <div className="p-4">
        {/* Calendar Header */}
        <div className="flex items-center justify-between mb-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCalendarDate(subMonths(calendarDate, 1))}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            {format(calendarDate, 'MMMM yyyy')}
          </h3>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCalendarDate(addMonths(calendarDate, 1))}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        {/* Legend */}
        <div className="flex items-center justify-center space-x-4 mb-4 text-xs">
          <div className="flex items-center space-x-1">
            <div className="w-3 h-3 bg-green-100 dark:bg-green-900 rounded"></div>
            <span className="text-gray-600 dark:text-gray-400">Profit Day</span>
          </div>
          <div className="flex items-center space-x-1">
            <div className="w-3 h-3 bg-red-100 dark:bg-red-900 rounded"></div>
            <span className="text-gray-600 dark:text-gray-400">Loss Day</span>
          </div>
          <div className="flex items-center space-x-1">
            <div className="w-3 h-3 bg-gray-100 dark:bg-gray-700 rounded"></div>
            <span className="text-gray-600 dark:text-gray-400">Break Even</span>
          </div>
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-1">
          {/* Day headers */}
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
            <div key={day} className="p-2 text-center text-xs font-medium text-gray-500 dark:text-gray-400">
              {day}
            </div>
          ))}
          
          {/* Calendar days */}
          {days.map(day => {
            const dayData = getDayData(day);
            const isCurrentMonth = isSameMonth(day, calendarDate);
            
            return (
              <div
                key={day.toISOString()}
                className={`
                  relative p-2 text-center text-sm border border-gray-200 dark:border-gray-700 rounded-lg min-h-[3rem]
                  ${isCurrentMonth ? '' : 'opacity-40'}
                  ${getDayColor(day)}
                  ${dayData ? 'cursor-pointer hover:opacity-80' : ''}
                `}
                title={dayData ? `${dayData.bets} bet${dayData.bets > 1 ? 's' : ''} • ${dayData.profit >= 0 ? '+' : ''}£${dayData.profit.toFixed(2)}` : undefined}
              >
                <div className="font-medium">{format(day, 'd')}</div>
                {dayData && (
                  <div className="text-xs mt-1">
                    <div className="font-semibold">
                      {dayData.profit >= 0 ? '+' : ''}£{Math.abs(dayData.profit).toFixed(0)}
                    </div>
                    <div className="opacity-75">
                      {dayData.bets} bet{dayData.bets > 1 ? 's' : ''}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Monthly Summary */}
        <div className="mt-6 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
          <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">
            {format(calendarDate, 'MMMM yyyy')} Summary
          </h4>
          <div className="grid grid-cols-2 gap-4 text-sm">
            {(() => {
              const monthlyBets = bets.filter(bet => 
                isSameMonth(bet.createdAt, calendarDate)
              );
              const monthlyProfit = monthlyBets.reduce((sum, bet) => sum + getProfit(bet), 0);
              const profitDays = Array.from(getDailyProfitData.entries())
                .filter(([dateStr, data]) => {
                  const date = new Date(dateStr);
                  return isSameMonth(date, calendarDate) && data.profit > 0;
                }).length;
              const lossDays = Array.from(getDailyProfitData.entries())
                .filter(([dateStr, data]) => {
                  const date = new Date(dateStr);
                  return isSameMonth(date, calendarDate) && data.profit < 0;
                }).length;
              
              return (
                <>
                  <div>
                    <span className="text-gray-600 dark:text-gray-400">Total Profit:</span>
                    <div className={`font-semibold ${monthlyProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {monthlyProfit >= 0 ? '+' : ''}{formatCurrency(monthlyProfit)}
                    </div>
                  </div>
                  <div>
                    <span className="text-gray-600 dark:text-gray-400">Total Bets:</span>
                    <div className="font-semibold text-gray-900 dark:text-gray-100">
                      {monthlyBets.length}
                    </div>
                  </div>
                  <div>
                    <span className="text-gray-600 dark:text-gray-400">Profit Days:</span>
                    <div className="font-semibold text-green-600">
                      {profitDays}
                    </div>
                  </div>
                  <div>
                    <span className="text-gray-600 dark:text-gray-400">Loss Days:</span>
                    <div className="font-semibold text-red-600">
                      {lossDays}
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      </div>
    );
  };

  if (isLoading && !isDemoMode) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <main className="p-4">
          <div className="animate-pulse space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-24 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
            ))}
          </div>
        </main>
      </div>
    );
  }

  const stats = getTotalStats();

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-20">
      <main className="p-4">
        {/* Header with Demo Mode Toggle and Month Filter */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              Bet Record
            </h1>
            {isDemoMode && (
              <Badge variant="outline" className="text-blue-600 border-blue-300">
                Demo Mode
              </Badge>
            )}
          </div>

          <div className="flex items-center space-x-3">
            {/* Calendar View Button */}
            <Dialog open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="flex items-center space-x-2">
                  <Calendar className="h-4 w-4" />
                  <span className="hidden sm:inline">Calendar View</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Betting Calendar - Profit/Loss by Day</DialogTitle>
                </DialogHeader>
                <CalendarView />
              </DialogContent>
            </Dialog>

            {/* Month Filter */}
            <div className="flex items-center space-x-2">
              <Filter className="h-4 w-4 text-gray-500" />
              <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Select month" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Time</SelectItem>
                  {monthOptions.filter(month => month !== "all").map(month => {
                    const [year, monthNum] = month.split("-");
                    const monthName = format(new Date(parseInt(year), parseInt(monthNum) - 1), "MMMM yyyy");
                    return (
                      <SelectItem key={month} value={month}>
                        {monthName}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>

            {/* Demo Mode Toggle - Only available for test user */}
            {isDemoMode && (
              <Badge variant="outline" className="text-blue-600 border-blue-300">
                Demo Mode (Test User)
              </Badge>
            )}
          </div>
        </div>

        {/* Statistics Cards - Show when there are bets */}
        {sortedBets.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
            <Card>
              <CardContent className="p-4">
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {formatCurrency(stats.totalStaked)}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Total Staked</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {formatCurrency(stats.totalReturns)}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Total Returns</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className={`text-2xl font-bold ${
                  stats.profit >= 0 ? "text-win-green" : "text-loss-red"
                }`}>
                  {stats.profit >= 0 ? "+" : ""}{formatCurrency(stats.profit)}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Profit/Loss
                  {isDemoMode && <span className="ml-1">(Demo)</span>}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {stats.winRate.toFixed(1)}%
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Win Rate</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {stats.totalBets}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Total Bets
                  {selectedMonth !== "all" && (
                    <span className="block text-xs">
                      ({format(new Date(selectedMonth + "-01"), "MMM yyyy")})
                    </span>
                  )}
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {sortedBets.length === 0 ? (
          <Card className="bg-white dark:bg-gray-800">
            <CardContent className="p-8 text-center">
              <PlusCircle className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                No bets recorded yet
              </h3>
              <p className="text-gray-500 dark:text-gray-400 mb-4">
                Start placing bets to see your complete betting history here.
                {isDemoMode && (
                  <span className="block mt-2 text-blue-600 dark:text-blue-400 text-sm">
                    You're in demo mode - try toggling demo mode off to see how it works!
                  </span>
                )}
              </p>
              {isDemoMode && (
                <Badge variant="outline" className="text-blue-600 border-blue-300">
                  <Database className="h-4 w-4 mr-2" />
                  Demo Mode for Test User
                </Badge>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                {selectedMonth === "all" ? "All Bets" : format(new Date(selectedMonth + "-01"), "MMMM yyyy")} 
                ({sortedBets.length})
                {isDemoMode && (
                  <Badge variant="secondary" className="ml-2 text-xs">Demo Data</Badge>
                )}
              </h2>
              {selectedMonth !== "all" && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => setSelectedMonth("all")}
                  className="text-blue-600 hover:text-blue-800"
                >
                  View All Time
                </Button>
              )}
            </div>

            {sortedBets.map((bet) => {
              const profit = getProfit(bet);
              return (
                <Card key={bet.id} className="bg-white dark:bg-gray-800">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-1">
                          <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                            {bet.horseName}
                            {isDemoMode && bet.id < 0 && (
                              <span className="text-xs text-blue-500 ml-1">(Demo)</span>
                            )}
                          </h3>
                          <div className="flex items-center space-x-1">
                            {getBetStatusBadge(bet.status, bet.payout, bet.stake)}
                            {getFinishingPositionBadge(bet.statisticalOutcome)}
                          </div>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {bet.courseName} • {bet.raceName}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {format(bet.createdAt, "dd MMM yyyy 'at' HH:mm")}
                        </p>
                      </div>
                      <div className="flex items-center space-x-2">
                        {profit !== 0 && (
                          <div className="flex items-center space-x-1">
                            {profit > 0 ? (
                              <TrendingUp className="h-4 w-4 text-win-green" />
                            ) : (
                              <TrendingDown className="h-4 w-4 text-loss-red" />
                            )}
                            <span className={`text-sm font-semibold ${
                              profit > 0 ? "text-win-green" : "text-loss-red"
                            }`}>
                              {profit > 0 ? "+" : ""}{formatCurrency(profit)}
                            </span>
                          </div>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingBet(bet)}
                          className="h-8 w-8 p-0"
                        >
                          <Edit3 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-500 dark:text-gray-400">Stake:</span>
                        <span className="ml-1 font-medium">{formatCurrency(bet.stake)}</span>
                      </div>
                      <div>
                        <span className="text-gray-500 dark:text-gray-400">Bet Type:</span>
                        <span className="ml-1 font-medium">
                          {bet.betType === "each_way" ? "Each Way" : 
                           bet.betType === "win" ? "Win" :
                           bet.betType === "insure" ? "Insure" :
                           bet.betType.charAt(0).toUpperCase() + bet.betType.slice(1)}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-500 dark:text-gray-400">Odds:</span>
                        <span className="ml-1 font-medium">{bet.odds}</span>
                      </div>
                      <div>
                        <span className="text-gray-500 dark:text-gray-400">Ground:</span>
                        <span className="ml-1 font-medium">
                          {(() => {
                            if (!bet.ground) return "Unknown";
                            // Extract the basic ground condition
                            let ground = bet.ground;
                            // Remove prefixes like "TURF:", "POLYTRACK:", etc.
                            if (ground.includes(':')) {
                              ground = ground.split(':')[1].trim();
                            }
                            // Take first part before comma or detailed description
                            ground = ground.split(',')[0].trim();
                            
                            const lowerGround = ground.toLowerCase();
                            
                            // Check for compound conditions first
                            if (lowerGround.includes('good to firm')) return 'Good To Firm';
                            if (lowerGround.includes('firm to hard')) return 'Firm To Hard';
                            if (lowerGround.includes('good to soft')) return 'Good To Soft';
                            if (lowerGround.includes('soft to heavy')) return 'Soft To Heavy';
                            
                            // Then check for single conditions
                            if (lowerGround.includes('good')) return 'Good';
                            if (lowerGround.includes('soft')) return 'Soft';
                            if (lowerGround.includes('firm')) return 'Firm';
                            if (lowerGround.includes('heavy')) return 'Heavy';
                            if (lowerGround.includes('hard')) return 'Hard';
                            if (lowerGround.includes('yielding')) return 'Yielding';
                            
                            // Return first meaningful part if unrecognized
                            return ground.split(' ').slice(0, 3).join(' ') || "Unknown";
                          })()}
                        </span>
                      </div>
                      {bet.payout && (bet.status === "won" || bet.status === "placed") && (
                        <div>
                          <span className="text-gray-500 dark:text-gray-400">Payout:</span>
                          <span className="ml-1 font-medium text-win-green">{formatCurrency(bet.payout)}</span>
                        </div>
                      )}
                    </div>

                    {(bet.jockeyName || bet.trainerName) && (
                      <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                        <div className="grid grid-cols-2 gap-4 text-xs text-gray-500 dark:text-gray-400">
                          {bet.jockeyName && (
                            <div>
                              <span>Jockey:</span>
                              <span className="ml-1">{bet.jockeyName}</span>
                            </div>
                          )}
                          {bet.trainerName && (
                            <div>
                              <span>Trainer:</span>
                              <span className="ml-1">{bet.trainerName}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Demo-specific information */}
                    {isDemoMode && bet.ground && (
                      <div className="mt-2 pt-2 border-t border-gray-200 dark:border-gray-700">
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          <span>Ground:</span>
                          <span className="ml-1">{bet.ground}</span>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}

            {/* Demo Mode Reminder */}
            {isDemoMode && (
              <Card className="bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800">
                <CardContent className="p-4 text-center">
                  <Database className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                  <p className="text-sm text-blue-700 dark:text-blue-300">
                    <strong>Demo Mode Active:</strong> This is sample betting data for demonstration purposes.
                    Your real bets will appear here when you exit demo mode.
                  </p>
                  <Badge variant="outline" className="mt-3 text-blue-600 border-blue-300">
                    Demo Mode for Test User
                  </Badge>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </main>

      {editingBet && (
        <BetUpdateModal
          bet={editingBet as BetWithDetails}
          isOpen={true}
          onClose={() => setEditingBet(null)}
        />
      )}
    </div>
  );
}