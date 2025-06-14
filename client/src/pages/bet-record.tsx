import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { NotificationBell } from "@/components/notification-bell";
import { BetUpdateModal } from "@/components/bet-update-modal";
import { PlusCircle, Edit3, Calendar, TrendingUp, TrendingDown, Database, Filter } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/lib/auth";
import { useState, useMemo } from "react";
import { format, startOfMonth, endOfMonth, isWithinInterval, subMonths } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import type { BetWithDetails } from "@shared/schema";

// Demo mode configuration - set to false for production
const ENABLE_DEMO_MODE = true; // Change to false for production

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
  const [editingBet, setEditingBet] = useState<Bet | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(ENABLE_DEMO_MODE);
  const [demoBets, setDemoBets] = useState(DEMO_BETS);
  const [selectedMonth, setSelectedMonth] = useState<string>("all");
  const { toast } = useToast();

  // Fetch real bets (only when not in demo mode)
  const { data: realBets = [], isLoading } = useQuery<Bet[]>({
    queryKey: [`/api/bets/${user?.id}`],
    enabled: !!user?.id && !isDemoMode,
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

  const toggleDemoMode = () => {
    if (!ENABLE_DEMO_MODE) return; // Prevent toggling in production

    setIsDemoMode(!isDemoMode);
    if (!isDemoMode) {
      // Reset demo data when entering demo mode
      setDemoBets(DEMO_BETS);
      toast({
        title: "Demo Mode Enabled",
        description: "You're now viewing demo betting data. Changes won't affect your database.",
      });
    } else {
      toast({
        title: "Demo Mode Disabled",
        description: "You're now viewing live betting data.",
      });
    }
  };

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
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getProfit = (bet: Bet) => {
    if (bet.status === "won" || bet.status === "placed") {
      return bet.payout ? bet.payout - bet.stake : 0;
    } else if (bet.status === "lost") {
      return -bet.stake;
    }
    return 0;
  };

  // Calculate statistics from filtered bets
  const getTotalStats = () => {
    const totalStaked = filteredBets.reduce((sum, bet) => sum + bet.stake, 0);
    const totalReturns = filteredBets.reduce((sum, bet) => {
      if (bet.status === "won" || bet.status === "placed") {
        return sum + (bet.payout || 0);
      }
      return sum;
    }, 0);
    const profit = totalReturns - totalStaked;
    const settledBets = filteredBets.filter(bet => bet.status !== "pending");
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

            {/* Demo Mode Toggle - Only show if enabled */}
            {ENABLE_DEMO_MODE && (
              <Button
                variant="outline"
                size="sm"
                onClick={toggleDemoMode}
                className="flex items-center space-x-1"
              >
                <Database className="h-4 w-4" />
                <span>{isDemoMode ? "Exit Demo" : "Demo Mode"}</span>
              </Button>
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
                <Button onClick={toggleDemoMode} variant="outline">
                  <Database className="h-4 w-4 mr-2" />
                  Exit Demo Mode
                </Button>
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
                          {getBetStatusBadge(bet.status, bet.payout, bet.stake)}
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
                        <span className="text-gray-500 dark:text-gray-400">Odds:</span>
                        <span className="ml-1 font-medium">{bet.odds}</span>
                      </div>
                      <div>
                        <span className="text-gray-500 dark:text-gray-400">Type:</span>
                        <span className="ml-1 font-medium capitalize">{bet.betType.replace('_', ' ')}</span>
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
                  <Button 
                    onClick={toggleDemoMode} 
                    variant="outline" 
                    size="sm" 
                    className="mt-3 border-blue-300 text-blue-600 hover:bg-blue-100"
                  >
                    Exit Demo Mode
                  </Button>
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