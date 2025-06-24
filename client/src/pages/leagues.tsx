import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Trophy, Plus, Users, Crown, Bell, Settings, UserPlus, Copy, Database } from "lucide-react";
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
import { NotificationBell } from "@/components/notification-bell";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertLeagueSchema, insertLeagueMemberSchema } from "@shared/schema";
import { z } from "zod";

// Demo mode configuration - set to false for production
const ENABLE_DEMO_MODE = true; // Change to false for production

// Demo data - doesn't affect database
const DEMO_LEAGUES: LeagueWithMembers[] = [
  {
    id: -1,
    name: "Racing Legends",
    description: "Elite punters competing for bragging rights",
    createdBy: -1,
    isPrivate: false,
    inviteCode: null,
    createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
    members: [
      {
        id: -1,
        leagueId: -1,
        userId: -1,
        joinedAt: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000),
        user: { id: -1, username: "You", email: "demo@example.com", initials: "YO" }
      },
      {
        id: -2,
        leagueId: -1,
        userId: -2,
        joinedAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000),
        user: { id: -2, username: "RacingPro", email: "pro@example.com", initials: "RP" }
      },
      {
        id: -3,
        leagueId: -1,
        userId: -3,
        joinedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
        user: { id: -3, username: "BettingKing", email: "king@example.com", initials: "BK" }
      },
      {
        id: -4,
        leagueId: -1,
        userId: -4,
        joinedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
        user: { id: -4, username: "LuckyPunter", email: "lucky@example.com", initials: "LP" }
      },
      {
        id: -5,
        leagueId: -1,
        userId: -5,
        joinedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        user: { id: -5, username: "FormStudy", email: "form@example.com", initials: "FS" }
      }
    ],
    createdByUser: { id: -2, username: "RacingPro", email: "pro@example.com", initials: "RP" }
  },
  {
    id: -2,
    name: "Weekend Warriors",
    description: "Casual betting league for weekend races",
    createdBy: -1,
    isPrivate: true,
    inviteCode: "RACE24",
    createdAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
    members: [
      {
        id: -6,
        leagueId: -2,
        userId: -1,
        joinedAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
        user: { id: -1, username: "You", email: "demo@example.com", initials: "YO" }
      },
      {
        id: -7,
        leagueId: -2,
        userId: -6,
        joinedAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000),
        user: { id: -6, username: "CasualBet", email: "casual@example.com", initials: "CB" }
      },
      {
        id: -8,
        leagueId: -2,
        userId: -7,
        joinedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
        user: { id: -7, username: "WeekendFun", email: "weekend@example.com", initials: "WF" }
      }
    ],
    createdByUser: { id: -1, username: "You", email: "demo@example.com", initials: "YO" }
  }
];

const DEMO_STANDINGS: Record<number, LeagueStanding[]> = {
  [-1]: [
    {
      user: { id: -2, username: "RacingPro", email: "pro@example.com", initials: "RP" },
      wins: 23,
      totalProfit: 347.50,
      roi: 15.2,
      totalBets: 45
    },
    {
      user: { id: -1, username: "You", email: "demo@example.com", initials: "YO" },
      wins: 18,
      totalProfit: 189.25,
      roi: 12.1,
      totalBets: 38
    },
    {
      user: { id: -3, username: "BettingKing", email: "king@example.com", initials: "BK" },
      wins: 15,
      totalProfit: 156.75,
      roi: 8.9,
      totalBets: 42
    },
    {
      user: { id: -4, username: "LuckyPunter", email: "lucky@example.com", initials: "LP" },
      wins: 12,
      totalProfit: -23.50,
      roi: -2.1,
      totalBets: 35
    },
    {
      user: { id: -5, username: "FormStudy", email: "form@example.com", initials: "FS" },
      wins: 8,
      totalProfit: -67.25,
      roi: -5.8,
      totalBets: 29
    }
  ],
  [-2]: [
    {
      user: { id: -1, username: "You", email: "demo@example.com", initials: "YO" },
      wins: 12,
      totalProfit: 89.50,
      roi: 18.3,
      totalBets: 22
    },
    {
      user: { id: -6, username: "CasualBet", email: "casual@example.com", initials: "CB" },
      wins: 9,
      totalProfit: 45.75,
      roi: 11.2,
      totalBets: 18
    },
    {
      user: { id: -7, username: "WeekendFun", email: "weekend@example.com", initials: "WF" },
      wins: 6,
      totalProfit: -12.25,
      roi: -3.4,
      totalBets: 15
    }
  ]
};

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

const createLeagueFormSchema = insertLeagueSchema.omit({ inviteCode: true });

const joinLeagueFormSchema = z.object({
  inviteCode: z.string().min(1, "Please enter an invite code"),
});

export default function Leagues() {
  const [selectedLeague, setSelectedLeague] = useState<number | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showJoinDialog, setShowJoinDialog] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(ENABLE_DEMO_MODE);
  const [demoLeagues, setDemoLeagues] = useState<LeagueWithMembers[]>(DEMO_LEAGUES);
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();

  const currentUserId = user?.id || -1; // Use -1 for demo mode

  // Fetch user leagues (only when not in demo mode)
  const { data: realLeagues, isLoading: leaguesLoading } = useQuery<LeagueWithMembers[]>({
    queryKey: ["/api/leagues", currentUserId],
    queryFn: async () => {
      const response = await fetch(`/api/leagues?userId=${currentUserId}`);
      if (!response.ok) throw new Error('Failed to fetch leagues');
      return response.json();
    },
    enabled: !!currentUserId && !isDemoMode && currentUserId !== -1,
  });

  // Get display data (demo or real)
  const leagues = isDemoMode ? demoLeagues : realLeagues;

  // Fetch league standings for selected league (only when not in demo mode)
  const { data: realStandings, isLoading: standingsLoading } = useQuery<LeagueStanding[]>({
    queryKey: ["/api/leagues/standings", selectedLeague],
    enabled: !!selectedLeague && !isDemoMode && selectedLeague > 0,
  });

  // Get standings data (demo or real)
  const standings = isDemoMode && selectedLeague ? DEMO_STANDINGS[selectedLeague] : realStandings;

  // Forms
  const createForm = useForm<z.infer<typeof createLeagueFormSchema>>({
    resolver: zodResolver(createLeagueFormSchema),
    defaultValues: {
      name: "",
      description: "",
      createdBy: currentUserId,
      isPrivate: false,
    },
  });

  const joinForm = useForm<z.infer<typeof joinLeagueFormSchema>>({
    resolver: zodResolver(joinLeagueFormSchema),
    defaultValues: {
      inviteCode: "",
    },
  });

  // Demo-safe mutations
  const createLeagueMutation = useMutation({
    mutationFn: async (data: z.infer<typeof createLeagueFormSchema>) => {
      if (isDemoMode) {
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 1000));

        // Add to demo data
        const newLeagueId = Math.min(...demoLeagues.map(l => l.id)) - 1;
        const newMemberId = Math.min(...demoLeagues.flatMap(l => l.members.map(m => m.id))) - 1;

        const newLeague: LeagueWithMembers = {
          id: newLeagueId,
          name: data.name,
          description: data.description || null,
          createdBy: currentUserId,
          isPrivate: data.isPrivate,
          inviteCode: data.isPrivate ? generateInviteCode() : null,
          createdAt: new Date(),
          members: [
            {
              id: newMemberId,
              leagueId: newLeagueId,
              userId: currentUserId,
              joinedAt: new Date(),
              user: { id: currentUserId, username: "You", email: "demo@example.com", initials: "YO" }
            }
          ],
          createdByUser: { id: currentUserId, username: "You", email: "demo@example.com", initials: "YO" }
        };

        // Add creator to demo standings with £0 profit in first place
        DEMO_STANDINGS[newLeagueId] = [
          {
            user: { id: currentUserId, username: "You", email: "demo@example.com", initials: "YO" },
            wins: 0,
            totalProfit: 0,
            roi: 0,
            totalBets: 0
          }
        ];

        setDemoLeagues(prev => [...prev, newLeague]);
        return newLeague;
      } else {
        // Real API call - the backend should handle adding the creator as a member
        return apiRequest("POST", "/api/leagues", {
          ...data,
          createdBy: currentUserId
        });
      }
    },
    onSuccess: (newLeague) => {
      if (!isDemoMode) {
        queryClient.invalidateQueries({ queryKey: ["/api/leagues", currentUserId] });
      } else {
        // Auto-select the new league in demo mode
        setSelectedLeague(newLeague.id);
      }
      setShowCreateDialog(false);
      createForm.reset();
      toast({
        title: "League Created",
        description: isDemoMode 
          ? "Demo league created and you're automatically a member!"
          : "Your league has been created and you're automatically a member!",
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
    mutationFn: async (inviteCode: string) => {
      if (isDemoMode) {
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 800));

        // Simulate joining a league
        if (inviteCode === "DEMO123") {
          const newLeagueId = -99;
          const newMemberId = Math.min(...demoLeagues.flatMap(l => l.members.map(m => m.id))) - 1;

          const newLeague: LeagueWithMembers = {
            id: newLeagueId,
            name: "Demo Joined League",
            description: "You joined this demo league",
            createdBy: -100,
            isPrivate: true,
            inviteCode: "DEMO123",
            createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
            members: [
              {
                id: newMemberId,
                leagueId: newLeagueId,
                userId: currentUserId,
                joinedAt: new Date(),
                user: { id: currentUserId, username: "You", email: "demo@example.com", initials: "YO" }
              },
              {
                id: newMemberId - 1,
                leagueId: newLeagueId,
                userId: -100,
                joinedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
                user: { id: -100, username: "LeagueCreator", email: "creator@example.com", initials: "LC" }
              }
            ],
            createdByUser: { id: -100, username: "LeagueCreator", email: "creator@example.com", initials: "LC" }
          };

          // Add standings with you starting at £0 in last place, creator in first
          DEMO_STANDINGS[newLeagueId] = [
            {
              user: { id: -100, username: "LeagueCreator", email: "creator@example.com", initials: "LC" },
              wins: 15,
              totalProfit: 234.50,
              roi: 12.8,
              totalBets: 32
            },
            {
              user: { id: currentUserId, username: "You", email: "demo@example.com", initials: "YO" },
              wins: 0,
              totalProfit: 0,
              roi: 0,
              totalBets: 0
            }
          ];

          setDemoLeagues(prev => [...prev, newLeague]);
          return newLeague;
        } else {
          throw new Error("Invalid invite code");
        }
      } else {
        return apiRequest("POST", "/api/leagues/join", {
          inviteCode,
          userId: currentUserId,
        });
      }
    },
    onSuccess: (joinedLeague) => {
      if (!isDemoMode) {
        queryClient.invalidateQueries({ queryKey: ["/api/leagues", currentUserId] });
      } else {
        // Auto-select the joined league in demo mode
        setSelectedLeague(joinedLeague.id);
      }
      setShowJoinDialog(false);
      joinForm.reset();
      toast({
        title: "Joined League",
        description: isDemoMode 
          ? "Demo league joined! You start with £0 profit."
          : "You have successfully joined the league!",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: isDemoMode 
          ? "Failed to join league. Try 'DEMO123' for demo."
          : "Failed to join league. Please check the invite code.",
        variant: "destructive",
      });
    },
  });

  const onCreateLeague = (data: z.infer<typeof createLeagueFormSchema>) => {
    const leagueData = {
      ...data,
      inviteCode: data.isPrivate ? generateInviteCode() : null,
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

  const toggleDemoMode = () => {
    if (!ENABLE_DEMO_MODE) return; // Prevent toggling in production

    setIsDemoMode(!isDemoMode);
    if (!isDemoMode) {
      // Reset demo data when entering demo mode
      setDemoLeagues(DEMO_LEAGUES);
      setSelectedLeague(-1); // Set to first demo league
      toast({
        title: "Demo Mode Enabled",
        description: "You're now viewing demo leagues. Changes won't affect your database.",
      });
    } else {
      setSelectedLeague(null);
      toast({
        title: "Demo Mode Disabled",
        description: "You're now viewing live data.",
      });
    }
  };

  // Set first league as selected by default
  if (leagues && leagues.length > 0 && !selectedLeague) {
    setSelectedLeague(leagues[0].id);
  }

  const selectedLeagueData = leagues?.find(league => league.id === selectedLeague);
  const currentUserStanding = standings?.find(standing => standing.user.id === currentUserId);
  const currentUserPosition = standings?.findIndex(standing => standing.user.id === currentUserId) + 1;

  if (leaguesLoading && !isDemoMode) {
    return (
      <div className="pb-20">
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
    <div className="pb-20 relative">
      {/* Coming Soon Overlay */}
      <div className="absolute inset-0 bg-white/90 backdrop-blur-sm z-50 flex items-center justify-center">
        <div className="text-center p-8 max-w-md mx-auto">
          <div className="mb-6">
            <Trophy className="h-16 w-16 text-yellow-500 mx-auto mb-4" />
            <h2 className="text-3xl font-bold text-slate-900 mb-2">Coming Soon</h2>
            <p className="text-lg text-slate-600 mb-4">
              Leagues feature is being perfected
            </p>
            <p className="text-sm text-slate-500">
              Create private competitions with friends, track performance, and compete for bragging rights. This feature will be available in the next update.
            </p>
          </div>
          <div className="bg-slate-100 rounded-lg p-4">
            <p className="text-xs text-slate-500 font-medium">
              Stay tuned for the full leagues experience!
            </p>
          </div>
        </div>
      </div>
      
      <main className="p-4">
        {/* Action Buttons */}
        <div className="flex space-x-3 mb-6">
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

          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button className="bg-gold-accent hover:bg-orange-600 text-white">
                <Plus className="h-4 w-4 mr-2" />
                Create League
                {isDemoMode && (
                  <Badge variant="secondary" className="ml-2 text-xs">Demo</Badge>
                )}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  Create New League
                  {isDemoMode && (
                    <span className="text-sm font-normal text-blue-600 dark:text-blue-400 block">
                      (Demo mode - won't save to database)
                    </span>
                  )}
                </DialogTitle>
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
                {isDemoMode && (
                  <Badge variant="secondary" className="ml-2 text-xs">Demo</Badge>
                )}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  Join League
                  {isDemoMode && (
                    <span className="text-sm font-normal text-blue-600 dark:text-blue-400 block">
                      (Demo mode - try code "DEMO123")
                    </span>
                  )}
                </DialogTitle>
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
                          <Input 
                            placeholder={isDemoMode ? "Try 'DEMO123'" : "Enter invite code"} 
                            {...field} 
                          />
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

          {/* Demo Mode Indicator */}
          {isDemoMode && (
            <div className="flex items-center space-x-2 px-3 py-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
              <Database className="h-4 w-4 text-blue-600" />
              <span className="text-sm text-blue-700 dark:text-blue-300 font-medium">
                Demo Mode Active
              </span>
            </div>
          )}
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
                {isDemoMode && (
                  <span className="block mt-2 text-blue-600 dark:text-blue-400 text-sm">
                    You're in demo mode - try creating or joining a league!
                  </span>
                )}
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
            {/* Rest of the component remains the same... */}
            {/* My Leagues Summary */}
            <Card className="bg-white dark:bg-gray-800">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Trophy className="h-5 w-5 text-gold-accent" />
                  <span>My Leagues</span>
                  {isDemoMode && (
                    <Badge variant="secondary" className="text-xs">Demo Data</Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {leagues.map((league) => {
                    const totalMembers = league.members.length;
                    const isMyLeague = league.members.some(member => member.userId === currentUserId);
                    const myPosition = isMyLeague ? "Member" : "-";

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
                          {isDemoMode && (
                            <Badge variant="outline" className="text-blue-600 border-blue-300">Demo</Badge>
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
                              {isDemoMode && (
                                <Badge variant="outline" className="ml-2 text-xs">Demo</Badge>
                              )}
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
                      <CardTitle className="flex items-center space-x-2">
                        <span>League Standings</span>
                        {isDemoMode && (
                          <Badge variant="outline" className="text-blue-600 border-blue-300">Demo Data</Badge>
                        )}
                      </CardTitle>
                      <Trophy className="h-5 w-5 text-gold-accent" />
                    </div>
                  </CardHeader>
                  <CardContent>
                    {standingsLoading && !isDemoMode ? (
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
                          {isDemoMode && (
                            <span className="block mt-2 text-blue-600 dark:text-blue-400 text-sm">
                              Switch leagues or exit demo mode to see different data.
                            </span>
                          )}
                        </p>
                        {/* Show new league creator in first place with £0 */}
                        {selectedLeagueData && selectedLeagueData.members.length === 1 && selectedLeagueData.createdBy === currentUserId && (
                          <div className="mt-6 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                            <div className="flex items-center justify-center space-x-3">
                              <div className="w-10 h-10 bg-gold-accent text-racing-blue rounded-full flex items-center justify-center font-bold">
                                <Crown className="h-5 w-5" />
                              </div>
                              <div className="text-center">
                                <div className="font-semibold text-gray-900 dark:text-gray-100">
                                  You (League Creator)
                                </div>
                                <div className="text-sm text-gray-500 dark:text-gray-400">
                                  0 wins • 0 bets
                                </div>
                              </div>
                              <div className="text-center">
                                <div className="text-lg font-bold text-gray-600 dark:text-gray-400">
                                  £0.00
                                </div>
                                <div className="text-xs text-gray-500 dark:text-gray-400">
                                  ROI: 0%
                                </div>
                              </div>
                            </div>
                            <p className="text-xs text-center text-gray-600 dark:text-gray-400 mt-3">
                              🎉 You're leading this new league! Start placing bets to build your position.
                            </p>
                          </div>
                        )}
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
                                  ? "bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600"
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
                                    ? "bg-gray-600 text-white"
                                    : "bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300"
                                }`}>
                                  {position === 1 && <Crown className="h-4 w-4" />}
                                  {position !== 1 && position}
                                </div>
                                <div>
                                  <div className={`font-semibold ${
                                    isCurrentUser
                                      ? "text-gray-900 dark:text-gray-100"
                                      : "text-gray-900 dark:text-gray-100"
                                  }`}>
                                    {isCurrentUser ? "You" : standing.user.username}
                                    {isDemoMode && isCurrentUser && (
                                      <span className="text-xs text-blue-500 ml-1">(Demo)</span>
                                    )}
                                    {/* Show if they're the league creator */}
                                    {selectedLeagueData?.createdBy === standing.user.id && (
                                      <span className="text-xs text-gold-accent ml-1">👑 Creator</span>
                                    )}
                                  </div>
                                  <div className="text-sm text-gray-500 dark:text-gray-400">
                                    {standing.wins} wins • {standing.totalBets} bets
                                    {/* Show encouraging message for £0 profit */}
                                    {standing.totalProfit === 0 && standing.totalBets === 0 && isCurrentUser && (
                                      <span className="text-gray-600 dark:text-gray-400 ml-1">• Ready to start!</span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <div className="text-right">
                                <div className={`text-sm font-bold ${
                                  standing.totalProfit >= 0
                                    ? standing.totalProfit === 0 
                                      ? "text-gray-600 dark:text-gray-400" 
                                      : "text-victory-green dark:text-green-400"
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