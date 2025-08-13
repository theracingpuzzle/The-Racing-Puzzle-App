import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { BetWithDetails } from "@shared/schema";

interface BetUpdateModalProps {
  bet: BetWithDetails | null;
  isOpen: boolean;
  onClose: () => void;
}

export function BetUpdateModal({ bet, isOpen, onClose }: BetUpdateModalProps) {
  // Initialize state with current bet values whenever bet changes
  const [status, setStatus] = useState(bet?.status || "pending");
  const [stake, setStake] = useState(bet?.stake?.toString() || "");
  const [odds, setOdds] = useState(bet?.odds || "");
  const [payout, setPayout] = useState(bet?.payout?.toString() || "");
  const [actualHorseResult, setActualHorseResult] = useState("");

  // Update state when bet changes (when modal opens with different bet)
  useEffect(() => {
    if (bet && isOpen) {
      setStatus(bet.status || "pending");
      setStake(bet.stake?.toString() || "");
      setOdds(bet.odds || "");
      setPayout(bet.payout?.toString() || "");
      setActualHorseResult("");
    }
  }, [bet, isOpen]);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const updateBetMutation = useMutation({
    mutationFn: async (data: { status: string; stake?: number; odds?: string; payout?: number; actualHorseResult?: string }) => {
      if (!bet) throw new Error("No bet selected");
      const response = await fetch(`/api/bets/${bet.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to update bet");
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Bet updated successfully",
      });
      // Invalidate all bet and statistics related queries
      queryClient.invalidateQueries({ queryKey: ["/api/bets/1"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats/jockeys"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats/trainers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats/courses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats/monthly"] });
      onClose();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update bet",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation: require odds for outcome updates
    if (status !== "pending" && !odds) {
      toast({
        title: "Odds Required",
        description: "Please enter odds before updating the bet outcome",
        variant: "destructive",
      });
      return;
    }
    
    const updateData: any = { status };
    
    // Always include stake when provided
    if (stake) {
      updateData.stake = parseFloat(stake);
    }
    
    // Always include odds when provided (required for non-pending status)
    if (odds) {
      updateData.odds = odds;
    }
    
    // Always include payout when provided
    if (payout) {
      updateData.payout = parseFloat(payout);
    }
    
    if (actualHorseResult) {
      updateData.actualHorseResult = actualHorseResult;
    }
    
    updateBetMutation.mutate(updateData);
  };

  const calculatePayout = () => {
    if ((status === "won" || status === "placed") && stake && odds) {
      let decimalOdds = 2.0;
      
      // Handle fractional odds (e.g., "2/1", "5/2")
      if (odds.includes('/')) {
        const [numerator, denominator] = odds.split('/').map(parseFloat);
        if (numerator && denominator) {
          decimalOdds = (numerator / denominator) + 1; // Convert to decimal odds
        }
      } else {
        // Handle decimal odds (e.g., "3.0")
        decimalOdds = parseFloat(odds.replace(/[^\d.]/g, '')) || 2.0;
      }
      
      let calculatedPayout = 0;
      const stakeAmount = parseFloat(stake);
      
      if (status === "won") {
        // Full payout for win
        calculatedPayout = stakeAmount * decimalOdds;
      } else if (status === "placed") {
        // Each-way calculation: return stake + place portion
        if (bet?.betType === "each_way") {
          // Standard each-way: 1/4 odds for place, return stake
          const placeOdds = ((decimalOdds - 1) / 4) + 1;
          calculatedPayout = (stakeAmount / 2) * placeOdds + (stakeAmount / 2); // place return + stake back
        } else {
          // Simple place bet: 1/4 of win odds typically
          const placeOdds = ((decimalOdds - 1) / 4) + 1;
          calculatedPayout = stakeAmount * placeOdds;
        }
      }
      
      setPayout(calculatedPayout.toFixed(2));
    } else if (status === "lost") {
      setPayout("0");
    } else if (status === "void") {
      setPayout(stake); // Return stake for void bets
    }
  };

  if (!bet) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Update Bet: {bet.horseName}</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="status">Bet Outcome</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger>
                <SelectValue placeholder="Select outcome" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="won">Won</SelectItem>
                <SelectItem value="lost">Lost</SelectItem>
                <SelectItem value="placed">Placed</SelectItem>
                <SelectItem value="void">Void</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {(bet?.betType === "win" || bet?.betType === "insure") && (
            <div className="space-y-2">
              <Label htmlFor="actualResult">Actual Horse Result</Label>
              <Select value={actualHorseResult} onValueChange={setActualHorseResult}>
                <SelectTrigger>
                  <SelectValue placeholder="How did the horse finish?" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="won">Won the race</SelectItem>
                  <SelectItem value="placed">Placed (2nd/3rd)</SelectItem>
                  <SelectItem value="lost">Did not place</SelectItem>
                </SelectContent>
              </Select>
              {bet?.betType === "win" && actualHorseResult === "placed" && (
                <p className="text-sm text-amber-600">
                  Win bet on placed horse = Loss monetarily, but counts as "placed" for statistics
                </p>
              )}
              {bet?.betType === "insure" && actualHorseResult === "placed" && (
                <p className="text-sm text-blue-600">
                  Insure bet on placed horse = Stake returned (void bet), counts as "placed" for statistics
                </p>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="stake">Stake (£)</Label>
              <Input
                id="stake"
                type="number"
                step="0.01"
                value={stake}
                onChange={(e) => setStake(e.target.value)}
                placeholder="10.00"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="betType">Bet Type</Label>
              <div className="px-3 py-2 bg-gray-100 dark:bg-gray-700 rounded-md text-sm font-medium">
                {bet?.betType === "each_way" ? "Each Way" : 
                 bet?.betType === "win" ? "Win" :
                 bet?.betType === "insure" ? "Insure" :
                 bet?.betType ? bet.betType.charAt(0).toUpperCase() + bet.betType.slice(1) : "Unknown"}
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="odds">Odds</Label>
              <Input
                id="odds"
                value={odds}
                onChange={(e) => setOdds(e.target.value)}
                placeholder="2/1 or 3.0"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="ground">Ground</Label>
              <div className="px-3 py-2 bg-gray-100 dark:bg-gray-700 rounded-md text-sm font-medium">
                {(() => {
                  if (!bet?.ground) return "Unknown";
                  // Apply same normalization logic as in the display
                  let ground = bet.ground;
                  if (ground.includes(':')) {
                    ground = ground.split(':')[1].trim();
                  }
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
                  
                  return ground.split(' ').slice(0, 3).join(' ') || "Unknown";
                })()}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="payout">Payout (£)</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={calculatePayout}
                disabled={!stake || !odds}
              >
                Calculate
              </Button>
            </div>
            <Input
              id="payout"
              type="number"
              step="0.01"
              value={payout}
              onChange={(e) => setPayout(e.target.value)}
              placeholder="20.00"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={updateBetMutation.isPending}>
              {updateBetMutation.isPending ? "Updating..." : "Update Bet"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}