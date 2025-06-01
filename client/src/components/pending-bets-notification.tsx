import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bell, Clock, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/lib/auth";
import { BetUpdateModal } from "./bet-update-modal";
import type { BetWithDetails } from "@shared/schema";

export function PendingBetsNotification() {
  const { user } = useAuth();
  const [selectedBet, setSelectedBet] = useState<BetWithDetails | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { data: bets = [] } = useQuery({
    queryKey: ["/api/bets", user?.id],
    enabled: !!user?.id,
  });

  const pendingBets = (bets as BetWithDetails[]).filter((bet: BetWithDetails) => bet.status === "pending");

  if (pendingBets.length === 0) {
    return null;
  }

  const handleUpdateBet = (bet: BetWithDetails) => {
    setSelectedBet(bet);
    setIsModalOpen(true);
  };

  return (
    <>
      <Card className="bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Bell className="h-5 w-5 text-amber-600" />
              <CardTitle className="text-lg text-amber-800 dark:text-amber-200">
                Pending Bets
              </CardTitle>
              <Badge variant="secondary" className="bg-amber-100 text-amber-800">
                {pendingBets.length}
              </Badge>
            </div>
          </div>
          <CardDescription className="text-amber-700 dark:text-amber-300">
            You have {pendingBets.length} bet{pendingBets.length !== 1 ? 's' : ''} waiting for results
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-3">
          {pendingBets.slice(0, 3).map((bet: BetWithDetails) => (
            <div
              key={bet.id}
              className="flex items-center justify-between p-3 bg-white dark:bg-gray-800 rounded-lg border border-amber-200 dark:border-amber-700"
            >
              <div className="flex items-center space-x-3">
                <Clock className="h-4 w-4 text-amber-600" />
                <div>
                  <div className="font-medium text-gray-900 dark:text-gray-100">
                    {bet.horseName}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    {bet.courseName} • £{bet.stake} @ {bet.odds}
                  </div>
                </div>
              </div>
              
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleUpdateBet(bet)}
                className="text-amber-700 border-amber-300 hover:bg-amber-100"
              >
                <TrendingUp className="h-3 w-3 mr-1" />
                Update
              </Button>
            </div>
          ))}
          
          {pendingBets.length > 3 && (
            <div className="text-center pt-2">
              <span className="text-sm text-amber-600 dark:text-amber-400">
                +{pendingBets.length - 3} more pending bet{pendingBets.length - 3 !== 1 ? 's' : ''}
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      <BetUpdateModal
        bet={selectedBet}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedBet(null);
        }}
      />
    </>
  );
}