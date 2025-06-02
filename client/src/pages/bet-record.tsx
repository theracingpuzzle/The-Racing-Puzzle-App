import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { NotificationBell } from "@/components/notification-bell";
import { BetUpdateModal } from "@/components/bet-update-modal";
import { PlusCircle, Edit3, Calendar, TrendingUp, TrendingDown } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useState } from "react";
import { format } from "date-fns";
import type { BetWithDetails } from "@shared/schema";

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

  const { data: bets = [], isLoading } = useQuery<Bet[]>({
    queryKey: [`/api/bets/${user?.id}`],
    enabled: !!user?.id,
  });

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

  // Sort bets by creation date (newest first)
  const sortedBets = [...bets].sort((a, b) => 
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <header className="bg-racing-blue text-white p-4 sticky top-0 z-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Calendar className="text-gold-accent h-6 w-6" />
              <h1 className="text-lg font-semibold">Bet Record</h1>
            </div>
            <NotificationBell />
          </div>
        </header>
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

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-20">
      <header className="bg-racing-blue text-white p-4 sticky top-0 z-50">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Calendar className="text-gold-accent h-6 w-6" />
            <h1 className="text-lg font-semibold">Bet Record</h1>
          </div>
          <NotificationBell />
        </div>
      </header>

      <main className="p-4">
        {sortedBets.length === 0 ? (
          <Card className="bg-white dark:bg-gray-800">
            <CardContent className="p-8 text-center">
              <PlusCircle className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                No bets recorded yet
              </h3>
              <p className="text-gray-500 dark:text-gray-400">
                Start placing bets to see your complete betting history here.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                All Bets ({sortedBets.length})
              </h2>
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
                  </CardContent>
                </Card>
              );
            })}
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