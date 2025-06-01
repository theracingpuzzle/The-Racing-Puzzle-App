import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Trophy, Plus, Users, Crown, Bell, Settings, UserPlus, Copy } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency, formatPercentage } from "@/lib/utils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertLeagueSchema, insertLeagueMemberSchema } from "@shared/schema";
import { z } from "zod";

interface LeagueWithMembers {
  id: number;
  name: string;
  description: string | null;
  createdBy: number;
  isPrivate: boolean;
  inviteCode: string | null;
  createdAt: Date;
  members: Array<{
    id: number;
    leagueId: number;
    userId: number;
    joinedAt: Date;
    user: {
      id: number;
      username: string;
      email: string;
      initials: string;
    };
  }>;
  createdByUser: {
    id: number;
    username: string;
    email: string;
    initials: string;
  };
}

interface LeagueStanding {
  user: {
    id: number;
    username: string;
    email: string;
    initials: string;
  };
  wins: number;
  totalProfit: number;
  roi: number;
  totalBets: number;
}

const createLeagueFormSchema = insertLeagueSchema.extend({
  inviteCode: z.string().min(4, "Invite code must be at least 4 characters").optional(),
});

const joinLeagueFormSchema = z.object({
  inviteCode: z.string().min(1, "Please enter an invite code"),
});

export default function Leagues() {
  const [selectedLeague, setSelectedLeague] = useState<number | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showJoinDialog, setShowJoinDialog] = useState(false);
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();

  const currentUserId = user?.id;

  // Fetch user leagues
  const { data: leagues, isLoading: leaguesLoading } = useQuery<LeagueWithMembers[]>({
    queryKey: ["/api/leagues", currentUserId],
  });

  // Fetch league standings for selected league
  const { data: standings, isLoading: standingsLoading } = useQuery<LeagueStanding[]>({
    queryKey: ["/api/leagues/standings", selectedLeague],
    enabled: !!selectedLeague,
  });

  // Forms
  const createForm = useForm<z.infer<typeof createLeagueFormSchema>>({
    resolver: zodResolver(createLeagueFormSchema),
    defaultValues: {
      name: "",
      description: "",
      createdBy: currentUserId,
      isPrivate: false,
      inviteCode: "",
    },
  });

  const joinForm = useForm<z.infer<typeof joinLeagueFormSchema>>({
    resolver: zodResolver(joinLeagueFormSchema),
    defaultValues: {
      inviteCode: "",
    },
  });

  // Mutations
  const createLeagueMutation = useMutation({
    mutationFn: (data: z.infer<typeof createLeagueFormSchema>) =>
      apiRequest("POST", "/api/leagues", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leagues", currentUserId] });
      setShowCreateDialog(false);
      createForm.reset();
      toast({
        title: "League Created",
        description: "Your league has been created successfully!",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create league. Please try again.",
        variant: "destructive",
      });
    },
  });

  const joinLeagueMutation = useMutation({
    mutationFn: (inviteCode: string) => {
      return apiRequest("POST", "/api/leagues/join", {
        inviteCode,
        userId: currentUserId,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leagues", currentUserId] });
      setShowJoinDialog(false);
      joinForm.reset();
      toast({
        title: "Joined League",
        description: "You have successfully joined the league!",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to join league. Please check the invite code.",
        variant: "destructive",
      });
    },
  });

  const onCreateLeague = (data: z.infer<typeof createLeagueFormSchema>) => {
    const leagueData = {
      ...data,
      inviteCode: data.isPrivate ? data.inviteCode || generateInviteCode() : null,
    };
    createLeagueMutation.mutate(leagueData);
  };

  const onJoinLeague = (data: z.infer<typeof joinLeagueFormSchema>) => {
    joinLeagueMutation.mutate(data.inviteCode);
  };

  const generateInviteCode = () => {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  };

  const copyInviteCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast({
      title: "Copied!",
      description: "Invite code copied to clipboard.",
    });
  };

  // Set first league as selected by default
  if (leagues && leagues.length > 0 && !selectedLeague) {
    setSelectedLeague(leagues[0].id);
  }

  const selectedLeagueData = leagues?.find(league => league.id === selectedLeague);
  const currentUserStanding = standings?.find(standing => standing.user.id === currentUserId);
  const currentUserPosition = standings?.findIndex(standing => standing.user.id === currentUserId) + 1;

  if (leaguesLoading) {
    return (
      <div className="pb-20">
        {/* Header */}
        <header className="bg-racing-blue text-white p-4 sticky top-0 z-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Trophy className="text-gold-accent h-6 w-6" />
              <h1 className="text-lg font-semibold">Leagues</h1>
            </div>
            <div className="relative">
              <Bell className="h-5 w-5" />
              <span className="absolute -top-1 -right-1 bg-loss-red text-xs rounded-full h-4 w-4 flex items-center justify-center text-white">
                3
              </span>
            </div>
          </div>
        </header>

        {/* Loading Skeletons */}
        <div className="p-4 space-y-4">
          <div className="flex space-x-2">
            {[1, 2].map((i) => (
              <Skeleton key={i} className="h-10 w-24" />
            ))}
          </div>
          <Skeleton className="h-32 w-full" />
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
            <Trophy className="text-gold-accent h-6 w-6" />
            <h1 className="text-lg font-semibold">Leagues</h1>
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

      <main className="p-4">
        {/* Action Buttons */}
        <div className="flex space-x-3 mb-6">
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button className="bg-gold-accent hover:bg-orange-600 text-white">
                <Plus className="h-4 w-4 mr-2" />
                Create League
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New League</DialogTitle>
              </DialogHeader>
              <Form {...createForm}>
                <form onSubmit={createForm.handleSubmit(onCreateLeague)} className="space-y-4">
                  <FormField
                    control={createForm.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>League Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter league name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={createForm.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description (Optional)</FormLabel>
                        <FormControl>
                          <Textarea placeholder="Describe your league..." {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={createForm.control}
                    name="isPrivate"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                        <div className="space-y-0.5">
                          <FormLabel>Private League</FormLabel>
                          <div className="text-sm text-gray-500">
                            Require invite code to join
                          </div>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  {createForm.watch("isPrivate") && (
                    <FormField
                      control={createForm.control}
                      name="inviteCode"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Custom Invite Code (Optional)</FormLabel>
                          <FormControl>
                            <Input placeholder="Leave empty to auto-generate" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}

                  <div className="flex space-x-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="flex-1"
                      onClick={() => setShowCreateDialog(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      className="flex-1 bg-racing-blue hover:bg-blue-700"
                      disabled={createLeagueMutation.isPending}
                    >
                      {createLeagueMutation.isPending ? "Creating..." : "Create League"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>

          <Dialog open={showJoinDialog} onOpenChange={setShowJoinDialog}>
            <DialogTrigger asChild>
              <Button variant="outline" className="border-racing-blue text-racing-blue hover:bg-racing-blue hover:text-white">
                <UserPlus className="h-4 w-4 mr-2" />
                Join League
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Join League</DialogTitle>
              </DialogHeader>
              <Form {...joinForm}>
                <form onSubmit={joinForm.handleSubmit(onJoinLeague)} className="space-y-4">
                  <FormField
                    control={joinForm.control}
                    name="inviteCode"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Invite Code</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter invite code" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="flex space-x-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="flex-1"
                      onClick={() => setShowJoinDialog(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      className="flex-1 bg-racing-blue hover:bg-blue-700"
                      disabled={joinLeagueMutation.isPending}
                    >
                      {joinLeagueMutation.isPending ? "Joining..." : "Join League"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        {!leagues || leagues.length === 0 ? (
          <Card className="p-8 text-center">
            <CardContent>
              <Trophy className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                No Leagues Yet
              </h3>
              <p className="text-gray-500 dark:text-gray-400 mb-4">
                Create or join a league to compete with friends and track your betting performance.
              </p>
              <div className="flex space-x-2 justify-center">
                <Button 
                  onClick={() => setShowCreateDialog(true)}
                  className="bg-racing-blue hover:bg-blue-700 text-white"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create League
                </Button>
                <Button 
                  variant="outline"
                  onClick={() => setShowJoinDialog(true)}
                  className="border-racing-blue text-racing-blue hover:bg-racing-blue hover:text-white"
                >
                  <UserPlus className="h-4 w-4 mr-2" />
                  Join League
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {/* My Leagues Summary */}
            <Card className="bg-white dark:bg-gray-800">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Trophy className="h-5 w-5 text-gold-accent" />
                  <span>My Leagues</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {leagues.map((league) => {
                    const myPosition = standings && selectedLeague === league.id 
                      ? standings.findIndex(s => s.user.id === currentUserId) + 1 
                      : "-";
                    const totalMembers = league.members.length;
                    
                    return (
                      <div
                        key={league.id}
                        className="flex items-center justify-between p-3 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer transition-colors"
                        onClick={() => setSelectedLeague(league.id)}
                      >
                        <div className="flex-1">
                          <div className="flex items-center space-x-2">
                            <h3 className="font-medium">{league.name}</h3>
                            {league.isPrivate && (
                              <Badge variant="secondary" className="text-xs">Private</Badge>
                            )}
                          </div>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            {totalMembers} member{totalMembers !== 1 ? 's' : ''}
                          </p>
                        </div>
                        <div className="flex items-center space-x-4 text-right">
                          {league.inviteCode && (
                            <div className="hidden sm:block">
                              <p className="text-xs text-gray-500">Invite Code</p>
                              <code className="text-sm font-mono font-semibold">{league.inviteCode}</code>
                            </div>
                          )}
                          <div>
                            <p className="text-xs text-gray-500">Position</p>
                            <p className="text-lg font-bold text-racing-blue">
                              {myPosition}{myPosition !== "-" ? `/${totalMembers}` : ""}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* League Tabs */}
            <div className="flex space-x-2 overflow-x-auto pb-2">
              {leagues.map((league) => (
                <button
                  key={league.id}
                  onClick={() => setSelectedLeague(league.id)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                    selectedLeague === league.id
                      ? "bg-racing-blue text-white"
                      : "bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                  }`}
                >
                  {league.name}
                  <span className="text-xs block opacity-75">
                    {league.members.length} members
                  </span>
                </button>
              ))}
            </div>

            {selectedLeagueData && (
              <>
                {/* League Info */}
                <Card className="bg-white dark:bg-gray-800">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="flex items-center space-x-2">
                          <span>{selectedLeagueData.name}</span>
                          {selectedLeagueData.isPrivate && (
                            <Badge variant="secondary">Private</Badge>
                          )}
                        </CardTitle>
                        {selectedLeagueData.description && (
                          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                            {selectedLeagueData.description}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center space-x-2">
                        <Users className="h-4 w-4 text-gray-400" />
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                          {selectedLeagueData.members.length}
                        </span>
                      </div>
                    </div>
                  </CardHeader>
                  {selectedLeagueData.isPrivate && selectedLeagueData.inviteCode && (
                    <CardContent>
                      <div className="flex items-center space-x-2 p-2 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <span className="text-sm text-gray-600 dark:text-gray-300">
                          Invite Code:
                        </span>
                        <code className="font-mono text-sm font-semibold">
                          {selectedLeagueData.inviteCode}
                        </code>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => copyInviteCode(selectedLeagueData.inviteCode!)}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                    </CardContent>
                  )}
                </Card>

                {/* Current User Position */}
                {currentUserStanding && (
                  <Card className="bg-racing-blue bg-opacity-10 border-racing-blue border-opacity-20">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-racing-blue text-white rounded-full flex items-center justify-center font-bold">
                            {currentUserPosition}
                          </div>
                          <div>
                            <div className="font-semibold text-gray-900 dark:text-gray-100">
                              Your Position
                            </div>
                            <div className="text-sm text-gray-500 dark:text-gray-400">
                              {currentUserStanding.wins} wins this month
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className={`text-lg font-bold ${
                            currentUserStanding.totalProfit >= 0
                              ? "text-victory-green dark:text-green-400"
                              : "text-loss-red dark:text-red-400"
                          }`}>
                            {formatCurrency(currentUserStanding.totalProfit)}
                          </div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">
                            ROI: {formatPercentage(currentUserStanding.roi)}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* League Standings */}
                <Card className="bg-white dark:bg-gray-800">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle>League Standings</CardTitle>
                      <Trophy className="h-5 w-5 text-gold-accent" />
                    </div>
                  </CardHeader>
                  <CardContent>
                    {standingsLoading ? (
                      <div className="space-y-3">
                        {[1, 2, 3, 4, 5].map((i) => (
                          <Skeleton key={i} className="h-16 w-full" />
                        ))}
                      </div>
                    ) : !standings || standings.length === 0 ? (
                      <div className="text-center py-8">
                        <Trophy className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-500 dark:text-gray-400">
                          No standings data available yet.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {standings.map((standing, index) => {
                          const isCurrentUser = standing.user.id === currentUserId;
                          const position = index + 1;
                          
                          return (
                            <div
                              key={standing.user.id}
                              className={`flex items-center justify-between p-3 rounded-lg transition-colors ${
                                isCurrentUser
                                  ? "bg-racing-blue bg-opacity-10 border border-racing-blue border-opacity-20"
                                  : "bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600"
                              }`}
                            >
                              <div className="flex items-center space-x-3">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                                  position === 1
                                    ? "bg-gold-accent text-racing-blue"
                                    : position === 2
                                    ? "bg-gray-400 text-white"
                                    : position === 3
                                    ? "bg-amber-600 text-white"
                                    : isCurrentUser
                                    ? "bg-racing-blue text-white"
                                    : "bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300"
                                }`}>
                                  {position === 1 && <Crown className="h-4 w-4" />}
                                  {position !== 1 && position}
                                </div>
                                <div>
                                  <div className={`font-semibold ${
                                    isCurrentUser
                                      ? "text-racing-blue dark:text-blue-400"
                                      : "text-gray-900 dark:text-gray-100"
                                  }`}>
                                    {isCurrentUser ? "You" : standing.user.username}
                                  </div>
                                  <div className="text-sm text-gray-500 dark:text-gray-400">
                                    {standing.wins} wins • {standing.totalBets} bets
                                  </div>
                                </div>
                              </div>
                              <div className="text-right">
                                <div className={`text-sm font-bold ${
                                  standing.totalProfit >= 0
                                    ? "text-victory-green dark:text-green-400"
                                    : "text-loss-red dark:text-red-400"
                                }`}>
                                  {formatCurrency(standing.totalProfit)}
                                </div>
                                <div className="text-xs text-gray-500 dark:text-gray-400">
                                  ROI: {formatPercentage(standing.roi)}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
