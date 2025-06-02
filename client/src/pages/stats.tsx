import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { BarChart3, TrendingUp, TrendingDown, Bell } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { PendingBetsNotification } from "@/components/pending-bets-notification";
import { formatCurrency, formatPercentage } from "@/lib/utils";

interface UserStats {
  totalBets: number;
  wins: number;
  losses: number;
  pending: number;
  totalProfit: number;
  totalStaked: number;
  winRate: number;
}

interface CategoryStats {
  category: string;
  bets: number;
  wins: number;
  losses: number;
  profit: number;
  staked: number;
  winRate: number;
  roi: number;
}

export default function Stats() {
  const [selectedCategory, setSelectedCategory] = useState("course");
  const [, setLocation] = useLocation();
  const { user } = useAuth();

  // Get current user ID from auth
  const currentUserId = user?.id;

  // Fetch user statistics
  const { data: userStats, isLoading: statsLoading } = useQuery<UserStats>({
    queryKey: ["/api/stats", currentUserId],
    queryFn: async () => {
      const response = await fetch(`/api/stats/${currentUserId}`);
      if (!response.ok) throw new Error('Failed to fetch stats');
      return response.json();
    },
    enabled: !!currentUserId,
  });

  // Fetch category statistics
  const { data: categoryStats, isLoading: categoryLoading } = useQuery<CategoryStats[]>({
    queryKey: ["/api/stats", currentUserId, selectedCategory],
    queryFn: async () => {
      const response = await fetch(`/api/stats/${currentUserId}/${selectedCategory}`);
      if (!response.ok) throw new Error('Failed to fetch category stats');
      return response.json();
    },
    enabled: !!currentUserId && !!selectedCategory,
  });

  // Fetch recent bets
  const { data: recentBets, isLoading: betsLoading } = useQuery({
    queryKey: ["/api/bets", currentUserId],
    queryFn: async () => {
      const response = await fetch(`/api/bets/${currentUserId}`);
      if (!response.ok) throw new Error('Failed to fetch bets');
      return response.json();
    },
    enabled: !!currentUserId,
  });

  const categories = [
    { value: "course", label: "Course" },
    { value: "jockey", label: "Jockey" },
    { value: "trainer", label: "Trainer" },
    { value: "ground", label: "Ground" },
    { value: "class", label: "Class" },
    { value: "distance", label: "Distance" },
  ];

  if (statsLoading) {
    return (
      <div className="pb-20">
        {/* Header */}
        <header className="bg-racing-blue text-white p-4 sticky top-0 z-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <BarChart3 className="text-gold-accent h-6 w-6" />
              <h1 className="text-lg font-semibold">Statistics</h1>
            </div>
            <div className="flex items-center space-x-3">
              <div className="relative">
                <Bell className="h-5 w-5" />
                <span className="absolute -top-1 -right-1 bg-loss-red text-xs rounded-full h-4 w-4 flex items-center justify-center text-white">
                  3
                </span>
              </div>
              <button 
                onClick={() => setLocation("/profile")}
                className="w-8 h-8 bg-gold-accent rounded-full flex items-center justify-center hover:bg-orange-500 transition-colors"
              >
                <span className="text-sm font-semibold text-racing-blue">
                  {user?.username.charAt(0).toUpperCase()}
                </span>
              </button>
            </div>
          </div>
        </header>

        {/* Loading Skeletons */}
        <div className="p-4 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))}
          </div>
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="pb-20">
      {/* Header */}
      <header className="bg-racing-blue text-white p-4 sticky top-0 z-50">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <BarChart3 className="text-gold-accent h-6 w-6" />
            <h1 className="text-lg font-semibold">Statistics</h1>
          </div>
          <div className="flex items-center space-x-3">
            {(userStats?.pending || 0) > 0 && (
              <div className="relative">
                <Bell className="h-5 w-5 text-gold-accent" />
                <span className="absolute -top-1 -right-1 bg-loss-red text-xs rounded-full h-4 w-4 flex items-center justify-center text-white">
                  {userStats.pending}
                </span>
              </div>
            )}
            <button 
              onClick={() => setLocation("/profile")}
              className="w-8 h-8 bg-gold-accent rounded-full flex items-center justify-center hover:bg-orange-500 transition-colors"
            >
              <span className="text-sm font-semibold text-racing-blue">
                {user?.username.charAt(0).toUpperCase()}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="p-4">
        {/* Pending Bets Notification */}
        <div className="mb-6">
          <PendingBetsNotification />
        </div>

        {/* Overall Stats */}
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">
            Overall Performance
          </h2>
          
          <div className="grid grid-cols-2 gap-4 mb-4">
            <Card className="bg-white dark:bg-gray-800">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className={`text-2xl font-bold ${
                      (userStats?.totalProfit || 0) >= 0 
                        ? "text-victory-green dark:text-green-400" 
                        : "text-loss-red dark:text-red-400"
                    }`}>
                      {formatCurrency(userStats?.totalProfit || 0)}
                    </div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">Total P&L</div>
                  </div>
                  {(userStats?.totalProfit || 0) >= 0 ? (
                    <TrendingUp className="h-6 w-6 text-victory-green dark:text-green-400" />
                  ) : (
                    <TrendingDown className="h-6 w-6 text-loss-red dark:text-red-400" />
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white dark:bg-gray-800">
              <CardContent className="p-4">
                <div className="text-2xl font-bold text-racing-blue dark:text-blue-400">
                  {formatPercentage(userStats?.winRate || 0)}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">Win Rate</div>
              </CardContent>
            </Card>

            <Card className="bg-white dark:bg-gray-800">
              <CardContent className="p-4">
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {userStats?.totalBets || 0}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">Total Bets</div>
              </CardContent>
            </Card>

            <Card className="bg-white dark:bg-gray-800">
              <CardContent className="p-4">
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {formatCurrency(userStats?.totalStaked || 0)}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">Total Staked</div>
              </CardContent>
            </Card>
          </div>

          {/* Wins vs Losses */}
          <Card className="bg-white dark:bg-gray-800">
            <CardHeader>
              <CardTitle className="text-lg">Win/Loss Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-300">
                    Wins
                  </span>
                  <span className="text-sm font-bold text-victory-green dark:text-green-400">
                    {userStats?.wins || 0}
                  </span>
                </div>
                <Progress 
                  value={userStats?.totalBets ? (userStats.wins / userStats.totalBets) * 100 : 0} 
                  className="h-2"
                />
                
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-300">
                    Losses
                  </span>
                  <span className="text-sm font-bold text-loss-red dark:text-red-400">
                    {userStats?.losses || 0}
                  </span>
                </div>
                <Progress 
                  value={userStats?.totalBets ? (userStats.losses / userStats.totalBets) * 100 : 0} 
                  className="h-2"
                />

                {(userStats?.placed || 0) > 0 && (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-600 dark:text-gray-300">
                        Placed
                      </span>
                      <span className="text-sm font-bold text-placed-orange">
                        {userStats?.placed || 0}
                      </span>
                    </div>
                    <Progress 
                      value={userStats?.totalBets ? (userStats.placed / userStats.totalBets) * 100 : 0} 
                      className="h-2"
                    />
                  </>
                )}

                {(userStats?.pending || 0) > 0 && (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-600 dark:text-gray-300">
                        Pending
                      </span>
                      <span className="text-sm font-bold text-gray-500 dark:text-gray-400">
                        {userStats?.pending || 0}
                      </span>
                    </div>
                    <Progress 
                      value={userStats?.totalBets ? (userStats.pending / userStats.totalBets) * 100 : 0} 
                      className="h-2"
                    />
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Performance by Category */}
        <div>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">
            Performance Analysis
          </h2>

          <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
            <TabsList className="grid w-full grid-cols-4 mb-4">
              {categories.map((category) => (
                <TabsTrigger key={category.value} value={category.value}>
                  {category.label}
                </TabsTrigger>
              ))}
            </TabsList>

            {categories.map((category) => (
              <TabsContent key={category.value} value={category.value}>
                <Card className="bg-white dark:bg-gray-800">
                  <CardHeader>
                    <CardTitle>Performance by {category.label}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {categoryLoading ? (
                      <div className="space-y-3">
                        {[1, 2, 3].map((i) => (
                          <Skeleton key={i} className="h-16 w-full" />
                        ))}
                      </div>
                    ) : !categoryStats || categoryStats.length === 0 ? (
                      <div className="text-center py-8">
                        <BarChart3 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-500 dark:text-gray-400">
                          No data available for {category.label.toLowerCase()} analysis.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {categoryStats.map((stat) => (
                          <div
                            key={stat.category}
                            className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
                          >
                            <div className="flex-1">
                              <div className="flex items-center justify-between mb-2">
                                <span className="font-medium text-gray-900 dark:text-gray-100">
                                  {stat.category}
                                </span>
                                <div className="flex items-center space-x-4 text-sm">
                                  <span className={`font-bold ${
                                    stat.profit >= 0 
                                      ? "text-victory-green dark:text-green-400" 
                                      : "text-loss-red dark:text-red-400"
                                  }`}>
                                    {formatCurrency(stat.profit)}
                                  </span>
                                  <span className="text-gray-500 dark:text-gray-400">
                                    {formatPercentage(stat.winRate)} win
                                  </span>
                                </div>
                              </div>
                              <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mb-1">
                                <span>{stat.bets} bets • {stat.wins}W {stat.losses}L</span>
                                <span>ROI: {formatPercentage(stat.roi)}</span>
                              </div>
                              <Progress value={stat.winRate} className="h-1" />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            ))}
          </Tabs>
        </div>

        {/* Recent Bets */}
        <div>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">
            Recent Bets
          </h2>
          
          <Card>
            <CardContent className="p-0">
              {betsLoading ? (
                <div className="p-4">
                  <Skeleton className="h-16 w-full mb-3" />
                  <Skeleton className="h-16 w-full mb-3" />
                  <Skeleton className="h-16 w-full" />
                </div>
              ) : recentBets && recentBets.length > 0 ? (
                <div className="divide-y divide-gray-200 dark:divide-gray-700">
                  {recentBets.slice(0, 5).map((bet: any, index: number) => (
                    <div key={bet.id} className="p-4 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                              {bet.horseName}
                            </h3>
                            <Badge 
                              variant={bet.status === 'won' ? 'default' : bet.status === 'lost' ? 'destructive' : 'secondary'}
                              className={
                                bet.status === 'won' ? 'bg-win-green text-white' : 
                                bet.status === 'placed' ? 'bg-placed-orange text-white' : 
                                ''
                              }
                            >
                              {bet.status === 'won' ? 'Won' : 
                               bet.status === 'lost' ? 'Lost' : 
                               bet.status === 'placed' ? 'Placed' : 
                               'Pending'}
                            </Badge>
                          </div>
                          <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                            <span className="font-medium">{bet.courseName}</span> • 
                            <span className="ml-1">{bet.jockeyName}</span> • 
                            <span className="ml-1 font-medium">{bet.odds}</span>
                          </div>
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-gray-500 dark:text-gray-400">
                              Stake: £{bet.stake.toFixed(2)}
                            </span>
                            {bet.status === 'won' && bet.payout && (
                              <span className="font-semibold text-win-green">
                                Payout: £{bet.payout.toFixed(2)}
                              </span>
                            )}
                            {bet.status === 'placed' && bet.payout && (
                              <span className="font-semibold text-placed-orange">
                                Placed: £{bet.payout.toFixed(2)}
                              </span>
                            )}
                            {bet.status === 'lost' && (
                              <span className="font-semibold text-loss-red">
                                Lost: £{bet.stake.toFixed(2)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center">
                  <div className="text-gray-400 dark:text-gray-500 mb-2">
                    <TrendingUp className="h-12 w-12 mx-auto mb-3" />
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-1">
                    No bets yet
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400">
                    Start placing bets to see your betting history here.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
