import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import {
  Bell,
  Plus,
  Grid,
  List,
  Star,
  X,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import logoImage from "@assets/test.png";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency, formatOdds } from "@/lib/utils";
import { SwipeContainer } from "@/components/swipe-container";
import { NotificationBell } from "@/components/notification-bell";
import { apiRequest } from "@/lib/queryClient";
import { type RaceWithEntries, type Course } from "@shared/schema";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RaceCard } from "@/components/race-card";
import { SwipeableRunnerCard } from "@/components/swipeable-runner-card";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { cn } from "@/lib/utils";

// Manual bet entry schema
const manualBetSchema = z.object({
  selection: z.string().min(1, "Selection is required"),
  racecourse: z.string().min(1, "Racecourse is required"),
  jockey: z.string().min(1, "Jockey is required"),
  trainer: z.string().min(1, "Trainer is required"),
  stake: z.number().min(0.01, "Stake must be at least £0.01"),
  betType: z.string().min(1, "Bet type is required"),
  outcome: z.enum(["won", "lost", "placed", "pending"], {
    required_error: "Outcome is required",
  }),
  odds: z.string().optional(),
});

type ManualBetForm = z.infer<typeof manualBetSchema>;

export default function Racing() {
  const [selectedCourse, setSelectedCourse] = useState<number | null>(null);
  const [selectedRace, setSelectedRace] = useState<number | null>(null);
  const [selectedHorses, setSelectedHorses] = useState<
    { id: number; stake: number }[]
  >([]);
  const [shortlistedHorses, setShortlistedHorses] = useState<number[]>([]);
  const [favorites, setFavorites] = useState<number[]>([]);
  const [currentRunnerIndex, setCurrentRunnerIndex] = useState(0);
  const [viewMode, setViewMode] = useState<"table" | "card">("table");
  const [showShortlistOnly, setShowShortlistOnly] = useState(false);
  const [defaultStake, setDefaultStake] = useState(10);
  const [showStakeDialog, setShowStakeDialog] = useState(false);
  const [selectedRunnerForStake, setSelectedRunnerForStake] = useState<
    number | null
  >(null);
  const [showSelectionModal, setShowSelectionModal] = useState(false);
  const [showManualBetModal, setShowManualBetModal] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  // Manual bet form
  const manualBetForm = useForm<ManualBetForm>({
    resolver: zodResolver(manualBetSchema),
    defaultValues: {
      selection: "",
      racecourse: "",
      jockey: "",
      trainer: "",
      stake: 10,
      betType: "win",
      outcome: "pending",
      odds: "",
    },
  });

  const currentUserId = user?.id || 1;

  // Fetch today's races
  const { data: races, isLoading: racesLoading } = useQuery<RaceWithEntries[]>({
    queryKey: ["/api/races/today"],
  });

  // Fetch courses
  const { data: courses, isLoading: coursesLoading } = useQuery<Course[]>({
    queryKey: ["/api/courses"],
  });

  // Fetch user favorites
  const { data: userFavorites } = useQuery({
    queryKey: ["/api/favorites", currentUserId],
  });

  // Mutations
  const addFavoriteMutation = useMutation({
    mutationFn: (raceEntryId: number) =>
      apiRequest("POST", "/api/favorites", {
        userId: currentUserId,
        raceEntryId,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/favorites", currentUserId],
      });
    },
  });

  const removeFavoriteMutation = useMutation({
    mutationFn: (raceEntryId: number) =>
      apiRequest("DELETE", `/api/favorites/${currentUserId}/${raceEntryId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/favorites", currentUserId],
      });
    },
  });

  const placeBetsMutation = useMutation({
    mutationFn: async (selections: { id: number; stake: number }[]) => {
      const betPromises = selections.map((selection) => {
        const raceEntry = runners.find((r) => r.id === selection.id);
        if (!raceEntry || !selectedRaceData) return Promise.resolve();

        return apiRequest("POST", "/api/bets", {
          userId: currentUserId,
          raceEntryId: selection.id,
          stake: selection.stake,
          odds: raceEntry.odds || "5/1",
          oddsDecimal: raceEntry.oddsDecimal || 6.0,
          betType: "win",
        });
      });
      await Promise.all(betPromises.filter(Boolean));
    },
    onSuccess: () => {
      const totalStake = selectedHorses.reduce((sum, h) => sum + h.stake, 0);
      setSelectedHorses([]);
      toast({
        title: "Bets Placed Successfully",
        description: `${selectedHorses.length} bets placed. Total stake: £${totalStake}`,
      });
      // Invalidate specific user's bets and stats to trigger immediate refresh
      queryClient.invalidateQueries({ queryKey: ["/api/bets", currentUserId] });
      queryClient.invalidateQueries({
        queryKey: ["/api/stats", currentUserId],
      });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to place bets. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Add horse to tracked horses mutation
  const addTrackedHorseMutation = useMutation({
    mutationFn: async (horseData: {
      horseId: number;
      horseName: string;
      trainerId: number;
      trainerName: string;
    }) => {
      return apiRequest("POST", "/api/tracked-horses", {
        userId: currentUserId,
        horseId: horseData.horseId,
        trainerId: horseData.trainerId,
        notes: `Added ${horseData.horseName} from racing`,
      });
    },
    onSuccess: () => {
      toast({
        title: "Horse Tracked",
        description: "Horse added to your tracked horses successfully.",
      });
      queryClient.invalidateQueries({
        queryKey: ["/api/tracked-horses", currentUserId],
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add horse to tracked horses.",
        variant: "destructive",
      });
    },
  });

  // Manual bet entry mutation
  const manualBetMutation = useMutation({
    mutationFn: async (betData: ManualBetForm) => {
      // Convert odds to decimal if needed
      let oddsDecimal = 1.0;
      if (betData.odds && betData.odds.includes("/")) {
        const [num, den] = betData.odds.split("/").map(Number);
        oddsDecimal = num / den + 1;
      } else if (betData.odds && !isNaN(Number(betData.odds))) {
        oddsDecimal = Number(betData.odds);
      }

      return apiRequest("POST", "/api/bets", {
        raceEntryId: null, // Manual bets don't have race entries
        stake: betData.stake,
        odds: betData.odds || "1/1",
        oddsDecimal: oddsDecimal,
        betType: betData.betType,
        status: betData.outcome,
        payout: null,
        horseName: betData.selection,
        courseName: betData.racecourse,
        jockeyName: betData.jockey,
        trainerName: betData.trainer,
        ground: "Good",
        raceTime: new Date().toISOString(),
        raceName: "Manual Entry",
        statisticalOutcome: betData.outcome,
      });
    },
    onSuccess: () => {
      toast({
        title: "Bet Added",
        description: "Manual bet entry added successfully.",
      });
      setShowManualBetModal(false);
      manualBetForm.reset();
      queryClient.invalidateQueries({ queryKey: ["/api/bets", currentUserId] });
      queryClient.invalidateQueries({
        queryKey: ["/api/stats", currentUserId],
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add manual bet entry.",
        variant: "destructive",
      });
    },
  });

  // Filter races by selected course
  const filteredRaces =
    races?.filter(
      (race) => !selectedCourse || race.course.id === selectedCourse,
    ) || [];

  // Get grouped races by course for course tabs
  const racesByCourse =
    races?.reduce(
      (acc, race) => {
        const courseName = race.course.name;
        if (!acc[courseName]) {
          acc[courseName] = [];
        }
        acc[courseName].push(race);
        return acc;
      },
      {} as Record<string, RaceWithEntries[]>,
    ) || {};

  // Get selected race data
  const selectedRaceData = selectedRace
    ? filteredRaces.find((r) => r.id === selectedRace)
    : null;
  const allRunners = selectedRaceData?.entries || [];
  const runners = showShortlistOnly
    ? allRunners.filter((runner) => shortlistedHorses.includes(runner.id))
    : allRunners;
  const currentRunner = runners[currentRunnerIndex];

  const handleToggleFavorite = (raceEntryId: number) => {
    if (favorites.includes(raceEntryId)) {
      setFavorites(favorites.filter((id) => id !== raceEntryId));
      removeFavoriteMutation.mutate(raceEntryId);
    } else {
      setFavorites([...favorites, raceEntryId]);
      addFavoriteMutation.mutate(raceEntryId);
    }
  };

  const handleShortlistHorse = (raceEntryId: number) => {
    if (!shortlistedHorses.includes(raceEntryId)) {
      setShortlistedHorses([...shortlistedHorses, raceEntryId]);
      toast({
        title: "Horse Shortlisted",
        description: "Horse added to your shortlist for this race.",
      });
    }
  };

  const handleTrackHorse = (runner: any) => {
    addTrackedHorseMutation.mutate({
      horseId: runner.horse.id,
      notes: `Trainer: ${runner.trainer.name}`,
    });
  };

  const handleSelectHorse = (raceEntryId: number, stake?: number) => {
    const existingSelection = selectedHorses.find((h) => h.id === raceEntryId);
    if (existingSelection) {
      setSelectedHorses(selectedHorses.filter((h) => h.id !== raceEntryId));
    } else {
      setSelectedRunnerForStake(raceEntryId);
      setShowStakeDialog(true);
    }
  };

  const handleAddSelectionWithStake = (raceEntryId: number, stake: number) => {
    setSelectedHorses([...selectedHorses, { id: raceEntryId, stake }]);
    setShowStakeDialog(false);
    setSelectedRunnerForStake(null);

    const runner = runners.find((r) => r.id === raceEntryId);
    if (runner) {
      toast({
        title: "Selection Added",
        description: `${runner.horse.name} added with £${stake} stake.`,
      });
    }
  };

  const handleSwipeLeft = () => {
    // Swipe left = No/Eliminate (write-off)
    if (currentRunnerIndex < runners.length - 1) {
      setCurrentRunnerIndex(currentRunnerIndex + 1);
    } else {
      // End of runners, go back to race selection
      setSelectedRace(null);
      setCurrentRunnerIndex(0);
    }
  };

  const handleSwipeRight = () => {
    // Swipe right = Shortlist (no stake, just narrow down)
    if (currentRunner) {
      handleShortlistHorse(currentRunner.id);
    }

    if (currentRunnerIndex < runners.length - 1) {
      setCurrentRunnerIndex(currentRunnerIndex + 1);
    } else {
      // End of runners, go back to race selection
      setSelectedRace(null);
      setCurrentRunnerIndex(0);
    }
  };

  const handleRaceSelect = (raceId: number) => {
    setSelectedRace(raceId);
    setCurrentRunnerIndex(0);
    setViewMode("table");
  };

  const handleBackToRaces = () => {
    setSelectedRace(null);
    setCurrentRunnerIndex(0);
    setViewMode("table");
  };

  const handleManualBetSubmit = (data: ManualBetForm) => {
    manualBetMutation.mutate(data);
  };

  const handleBackToCourses = () => {
    setSelectedCourse(null);
    setSelectedRace(null);
    setCurrentRunnerIndex(0);
  };

  const handlePlaceBets = () => {
    if (selectedHorses.length === 0) {
      toast({
        title: "No Selections",
        description: "Please select at least one horse to place bets.",
        variant: "destructive",
      });
      return;
    }

    const invalidStakes = selectedHorses.filter((h) => h.stake <= 0);
    if (invalidStakes.length > 0) {
      toast({
        title: "Invalid Stakes",
        description: "All stakes must be greater than £0.",
        variant: "destructive",
      });
      return;
    }

    placeBetsMutation.mutate(selectedHorses);
  };

  if (racesLoading || coursesLoading) {
    return (
      <div className="pb-20">
        {/* Loading Skeletons */}
        <div className="p-4 space-y-4">
          <Skeleton className="h-8 w-48" />
          <div className="flex space-x-3 overflow-x-auto pb-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-16 w-24 flex-shrink-0" />
            ))}
          </div>
          {[1, 2].map((i) => (
            <Skeleton key={i} className="h-64 w-full" />
          ))}
        </div>
      </div>
    );
  }

  const selectedRaceEntries = filteredRaces
    .flatMap((race) => race.entries)
    .filter((entry) => selectedHorses.some((h) => h.id === entry.id))
    .map((entry) => ({
      ...entry,
      stake: selectedHorses.find((h) => h.id === entry.id)?.stake || 0,
    }));

  return (
    <div className="pb-20">
      {/* Floating Shopping Cart Button */}
      {selectedHorses.length > 0 && (
        <div className="fixed top-20 right-4 z-40">
          <div className="relative">
            <Button
              onClick={() => setShowSelectionModal(true)}
              size="sm"
              className="bg-gold-accent hover:bg-orange-600 text-racing-blue h-10 w-10 p-0 rounded-full shadow-lg"
            >
              <ShoppingCart className="h-4 w-4" />
            </Button>
            <span className="absolute -top-1 -right-1 bg-racing-blue text-xs rounded-full h-5 w-5 flex items-center justify-center text-white">
              {selectedHorses.length}
            </span>
          </div>
        </div>
      )}

      <main>
        {/* Course Selection View */}
        {!selectedCourse && (
          <section className="p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                Today's Racecards
              </h2>
              <div className="flex items-center space-x-3">
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  {new Date().toLocaleDateString("en-GB", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
                <Dialog
                  open={showManualBetModal}
                  onOpenChange={setShowManualBetModal}
                >
                  <DialogTrigger asChild>
                    <Button className="bg-gold-accent hover:bg-orange-600 text-white">
                      <Plus className="h-4 w-4 mr-2" />
                      Add Bet
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[500px]">
                    <DialogHeader>
                      <DialogTitle>Add Manual Bet</DialogTitle>
                    </DialogHeader>
                    <Form {...manualBetForm}>
                      <form
                        onSubmit={manualBetForm.handleSubmit(
                          handleManualBetSubmit,
                        )}
                        className="space-y-4"
                      >
                        <FormField
                          control={manualBetForm.control}
                          name="selection"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Selection (Horse Name)</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="e.g. Thunder Strike"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={manualBetForm.control}
                          name="racecourse"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Racecourse</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="e.g. Cheltenham"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <div className="grid grid-cols-2 gap-4">
                          <FormField
                            control={manualBetForm.control}
                            name="jockey"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Jockey</FormLabel>
                                <FormControl>
                                  <Input
                                    placeholder="e.g. A. P. McCoy"
                                    {...field}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={manualBetForm.control}
                            name="trainer"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Trainer</FormLabel>
                                <FormControl>
                                  <Input
                                    placeholder="e.g. P. F. Nicholls"
                                    {...field}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <FormField
                            control={manualBetForm.control}
                            name="stake"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Stake (£)</FormLabel>
                                <FormControl>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    min="0.01"
                                    placeholder="10.00"
                                    {...field}
                                    onChange={(e) =>
                                      field.onChange(
                                        parseFloat(e.target.value) || 0,
                                      )
                                    }
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={manualBetForm.control}
                            name="odds"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Odds (Optional)</FormLabel>
                                <FormControl>
                                  <Input
                                    placeholder="e.g. 5/1 or 6.0"
                                    {...field}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <FormField
                            control={manualBetForm.control}
                            name="betType"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Bet Type</FormLabel>
                                <Select
                                  onValueChange={field.onChange}
                                  defaultValue={field.value}
                                >
                                  <FormControl>
                                    <SelectTrigger>
                                      <SelectValue placeholder="Select bet type" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    <SelectItem value="win">Win</SelectItem>
                                    <SelectItem value="place">Place</SelectItem>
                                    <SelectItem value="each-way">
                                      Each Way
                                    </SelectItem>
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={manualBetForm.control}
                            name="outcome"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Outcome</FormLabel>
                                <Select
                                  onValueChange={field.onChange}
                                  defaultValue={field.value}
                                >
                                  <FormControl>
                                    <SelectTrigger>
                                      <SelectValue placeholder="Select outcome" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    <SelectItem value="pending">
                                      Pending
                                    </SelectItem>
                                    <SelectItem value="won">Won</SelectItem>
                                    <SelectItem value="lost">Lost</SelectItem>
                                    <SelectItem value="placed">
                                      Placed
                                    </SelectItem>
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>

                        <div className="flex justify-end space-x-3">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setShowManualBetModal(false)}
                          >
                            Cancel
                          </Button>
                          <Button
                            type="submit"
                            className="bg-gold-accent hover:bg-orange-600 text-white"
                          >
                            Add Bet
                          </Button>
                        </div>
                      </form>
                    </Form>
                  </DialogContent>
                </Dialog>
              </div>
            </div>

            <div className="grid gap-4">
              {Object.entries(racesByCourse).map(
                ([courseName, courseRaces]) => (
                  <Card
                    key={courseName}
                    className="cursor-pointer hover:shadow-md transition-shadow bg-white dark:bg-gray-800"
                    onClick={() => setSelectedCourse(courseRaces[0]?.course.id)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                            {courseName}
                          </h3>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            {courseRaces[0]?.course.location}
                          </p>
                        </div>
                        <div className="text-right">
                          <Badge className="bg-racing-blue text-white">
                            {courseRaces.length} races
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ),
              )}
            </div>
          </section>
        )}

        {/* Race Selection View */}
        {selectedCourse && !selectedRace && (
          <section className="p-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleBackToCourses}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ← Back
                </Button>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                  {filteredRaces[0]?.course.name} Races
                </h2>
              </div>
            </div>

            <div className="space-y-3">
              {filteredRaces.map((race) => (
                <Card
                  key={race.id}
                  className="cursor-pointer hover:shadow-md transition-shadow bg-white dark:bg-gray-800"
                  onClick={() => handleRaceSelect(race.id)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="bg-racing-blue text-white rounded-lg px-2 py-1 text-sm font-semibold">
                          R{race.raceNumber}
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                            {race.name}
                          </h3>
                          <div className="text-sm text-gray-500 dark:text-gray-400">
                            {race.distance} • {race.class} • {race.ground}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                          {new Date(race.raceTime).toLocaleTimeString("en-GB", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </div>
                        <Badge variant="secondary">
                          {race.entries.length} runners
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        )}

        {/* Race Details View */}
        {selectedRace && selectedRaceData && (
          <section className="p-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleBackToRaces}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ← Back
                </Button>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                    {selectedRaceData.name}
                  </h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {selectedRaceData.distance} • {selectedRaceData.class} •{" "}
                    {selectedRaceData.ground}
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                {/* Shortlist Filter */}
                {shortlistedHorses.length > 0 && (
                  <Button
                    variant={showShortlistOnly ? "default" : "outline"}
                    size="sm"
                    onClick={() => setShowShortlistOnly(!showShortlistOnly)}
                    className="h-8"
                  >
                    Shortlist ({shortlistedHorses.length})
                  </Button>
                )}

                {/* View Toggle */}
                <div className="flex items-center bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
                  <Button
                    variant={viewMode === "table" ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setViewMode("table")}
                    className="h-8 px-3"
                  >
                    <List className="h-4 w-4" />
                  </Button>
                  <Button
                    variant={viewMode === "card" ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setViewMode("card")}
                    className="h-8 px-3"
                  >
                    <Grid className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Table View */}
            {viewMode === "table" && (
              <div className="space-y-2">
                <div className="grid grid-cols-12 gap-2 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide px-3 py-2">
                  <div className="col-span-1">No.</div>
                  <div className="col-span-1">Silk</div>
                  <div className="col-span-4">Horse</div>
                  <div className="col-span-2">Jockey</div>
                  <div className="col-span-2">Trainer</div>
                  <div className="col-span-1">Odds</div>
                  <div className="col-span-1"></div>
                </div>

                {runners.map((runner, index) => (
                  <Card
                    key={runner.id}
                    className="bg-white dark:bg-gray-800 hover:shadow-md transition-shadow"
                  >
                    <CardContent className="p-3">
                      <div className="grid grid-cols-12 gap-2 items-center">
                        {/* Runner Number */}
                        <div className="col-span-1">
                          <div className="w-8 h-8 bg-racing-blue rounded-full flex items-center justify-center text-white font-bold text-sm">
                            {runner.runnerNumber}
                          </div>
                        </div>

                        {/* Jockey Silks */}
                        <div className="col-span-1">
                          <div className="w-6 h-6 flex items-center justify-center">
                            <img
                              src={
                                runner.silkUrl ||
                                `https://www.rp-assets.com/svg/default.svg`
                              }
                              alt={`${runner.jockey.name} silks`}
                              className="w-6 h-6 object-contain"
                              onError={(e) => {
                                // Fallback to colored circle if silk image fails
                                e.currentTarget.style.display = "none";
                                e.currentTarget.nextElementSibling.style.display =
                                  "block";
                              }}
                            />
                            <div
                              className="w-6 h-6 rounded-full border-2 border-gray-300 hidden"
                              style={{
                                backgroundColor: `hsl(${(runner.runnerNumber * 137.5) % 360}, 70%, 60%)`,
                              }}
                            />
                          </div>
                        </div>

                        {/* Horse Details */}
                        <div className="col-span-4">
                          <div className="font-semibold text-gray-900 dark:text-gray-100">
                            {runner.horse.name}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {runner.horse.age}yo • {runner.horse.weight} • Form:{" "}
                            {runner.horse.form}
                          </div>
                        </div>

                        {/* Jockey */}
                        <div className="col-span-2">
                          <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                            {runner.jockey.name}
                          </div>
                        </div>

                        {/* Trainer */}
                        <div className="col-span-2">
                          <div className="text-sm text-gray-600 dark:text-gray-300">
                            {runner.trainer.name}
                          </div>
                        </div>

                        {/* Odds */}
                        <div className="col-span-1">
                          <div className="text-sm font-bold text-racing-blue dark:text-blue-400">
                            {runner.odds}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="col-span-1 flex items-center justify-end space-x-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleTrackHorse(runner)}
                            className="h-8 w-8 p-0"
                            disabled={addTrackedHorseMutation.isPending}
                          >
                            <Star className="h-4 w-4 text-gold-accent hover:fill-gold-accent" />
                          </Button>
                          <Button
                            variant={
                              selectedHorses.some((h) => h.id === runner.id)
                                ? "default"
                                : "outline"
                            }
                            size="sm"
                            onClick={() => handleSelectHorse(runner.id)}
                            className="h-8 px-2 text-xs"
                          >
                            {selectedHorses.some((h) => h.id === runner.id)
                              ? "✓"
                              : "+"}
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* Card View */}
            {viewMode === "card" && currentRunner && (
              <div className="h-full flex flex-col">
                <div className="mb-4">
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Runner {currentRunnerIndex + 1} of {runners.length}
                  </p>
                </div>

                {/* Progress Bar */}
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mb-6">
                  <div
                    className="bg-racing-blue h-2 rounded-full transition-all duration-300"
                    style={{
                      width: `${((currentRunnerIndex + 1) / runners.length) * 100}%`,
                    }}
                  />
                </div>

                {/* Current Runner Card */}
                <div className="flex-1 flex items-center justify-center">
                  <SwipeableRunnerCard
                    runner={currentRunner}
                    onSwipeLeft={handleSwipeLeft}
                    onSwipeRight={handleSwipeRight}
                  />
                </div>

                {/* Swipe Instructions */}
                <div className="text-center text-sm text-gray-500 dark:text-gray-400 mt-4">
                  Swipe left to eliminate, swipe right to shortlist
                </div>
              </div>
            )}

            {/* End of Card View - Show Selections */}
            {viewMode === "card" && !currentRunner && runners.length > 0 && (
              <div className="text-center mb-6">
                <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
                  Race Complete!
                </h3>
                <p className="text-gray-500 dark:text-gray-400 mb-4">
                  You've reviewed all runners in {selectedRaceData.name}
                </p>
                <div className="flex space-x-3">
                  <Button
                    onClick={() => {
                      setViewMode("table");
                      setCurrentRunnerIndex(0);
                    }}
                    variant="outline"
                    className="flex-1"
                  >
                    View All Runners
                  </Button>
                  <Button
                    onClick={handleBackToRaces}
                    variant="outline"
                    className="flex-1"
                  >
                    Select Another Race
                  </Button>
                </div>
              </div>
            )}
          </section>
        )}

        {/* My Selections Section - Always visible if selections exist */}
        {selectedHorses.length > 0 && (
          <section className="p-4 bg-white dark:bg-gray-800 border-t border-gray-100 dark:border-gray-700">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                My Selections
              </h3>
              <Badge
                variant="secondary"
                className="bg-victory-green text-white"
              >
                {selectedHorses.length} horses
              </Badge>
            </div>

            <div className="space-y-3 mb-4">
              {selectedRaceEntries.map((entry) => {
                const race = races?.find((r) =>
                  r.entries.some((e) => e.id === entry.id),
                );
                return (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-racing-blue rounded-lg flex items-center justify-center text-white font-bold text-sm">
                        {entry.runnerNumber}
                      </div>
                      <div>
                        <div className="font-semibold text-gray-900 dark:text-gray-100">
                          {entry.horse.name}
                        </div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          R{race?.raceNumber} {race?.course.name} • £
                          {entry.stake} stake
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold text-racing-blue dark:text-blue-400">
                        {entry.odds}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        Potential: £
                        {(entry.stake * entry.oddsDecimal).toFixed(2)}
                      </div>
                      <button
                        className="text-xs text-loss-red hover:underline"
                        onClick={() => handleSelectHorse(entry.id)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <Button
              onClick={handlePlaceBets}
              disabled={placeBetsMutation.isPending}
              className="w-full bg-gold-accent hover:bg-orange-600 text-white font-semibold py-3"
            >
              {placeBetsMutation.isPending ? (
                "Placing Bets..."
              ) : (
                <>
                  Place Bets ({selectedHorses.length}) -{" "}
                  {formatCurrency(
                    selectedHorses.reduce((sum, h) => sum + h.stake, 0),
                  )}
                </>
              )}
            </Button>
          </section>
        )}
      </main>

      {/* Stake Selection Dialog */}
      <Dialog open={showStakeDialog} onOpenChange={setShowStakeDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Set Stake Amount</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Stake Amount (£)</label>
              <Input
                type="number"
                value={defaultStake}
                onChange={(e) => setDefaultStake(Number(e.target.value))}
                min="1"
                step="1"
                className="mt-1"
              />
            </div>
            <div className="flex space-x-3">
              <Button
                variant="outline"
                onClick={() => setShowStakeDialog(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={() =>
                  selectedRunnerForStake &&
                  handleAddSelectionWithStake(
                    selectedRunnerForStake,
                    defaultStake,
                  )
                }
                className="flex-1 bg-gold-accent hover:bg-orange-600"
              >
                Add Selection
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Selection Modal */}
      <Dialog open={showSelectionModal} onOpenChange={setShowSelectionModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>Your Selections</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowSelectionModal(false)}
                className="h-6 w-6 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {selectedHorses.length === 0 ? (
              <p className="text-gray-500 text-center py-4">
                No selections yet
              </p>
            ) : (
              <>
                <div className="space-y-3 max-h-60 overflow-y-auto">
                  {selectedHorses.map((selection) => {
                    const raceEntry = runners.find(
                      (r) => r.id === selection.id,
                    );
                    const race = races?.find((r) =>
                      r.entries.some((e) => e.id === selection.id),
                    );
                    if (!raceEntry || !race) return null;

                    return (
                      <div
                        key={selection.id}
                        className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
                      >
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-racing-blue rounded-lg flex items-center justify-center text-white font-bold text-xs">
                            {raceEntry.runnerNumber}
                          </div>
                          <div>
                            <div className="font-semibold text-sm text-gray-900 dark:text-gray-100">
                              {raceEntry.horse.name}
                            </div>
                            <div className="text-xs text-gray-500 dark:text-gray-400">
                              {race.course.name} • £{selection.stake}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <div className="text-xs font-bold text-racing-blue dark:text-blue-400">
                            {raceEntry.odds}
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleSelectHorse(selection.id)}
                            className="h-6 w-6 p-0 text-red-500 hover:text-red-700"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="border-t pt-4">
                  <div className="flex justify-between items-center mb-3">
                    <span className="font-semibold">Total Stake:</span>
                    <span className="font-bold text-racing-blue">
                      {formatCurrency(
                        selectedHorses.reduce((sum, h) => sum + h.stake, 0),
                      )}
                    </span>
                  </div>
                  <Button
                    onClick={() => {
                      handlePlaceBets();
                      setShowSelectionModal(false);
                    }}
                    disabled={placeBetsMutation.isPending}
                    className="w-full bg-gold-accent hover:bg-orange-600 text-racing-blue font-semibold"
                  >
                    {placeBetsMutation.isPending
                      ? "Placing Bets..."
                      : "Place All Bets"}
                  </Button>
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Manual Bet Entry Modal */}
      <Dialog open={showManualBetModal} onOpenChange={setShowManualBetModal}>
        <DialogContent className="sm:max-w-[500px] z-50">
          <DialogHeader>
            <DialogTitle>Add Manual Bet</DialogTitle>
          </DialogHeader>
          <Form {...manualBetForm}>
            <form
              onSubmit={manualBetForm.handleSubmit(handleManualBetSubmit)}
              className="space-y-4"
            >
              <FormField
                control={manualBetForm.control}
                name="selection"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Selection (Horse Name)</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Thunder Strike" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={manualBetForm.control}
                name="racecourse"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Racecourse</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Cheltenham" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={manualBetForm.control}
                  name="jockey"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Jockey</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. R. Walsh" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={manualBetForm.control}
                  name="trainer"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Trainer</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. W. Mullins" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={manualBetForm.control}
                  name="stake"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Stake (£)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          min="0.01"
                          placeholder="10.00"
                          {...field}
                          onChange={(e) =>
                            field.onChange(parseFloat(e.target.value) || 0)
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={manualBetForm.control}
                  name="odds"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Odds (Optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. 5/1, 3.50" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={manualBetForm.control}
                  name="betType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Bet Type</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select bet type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="win">Win</SelectItem>
                          <SelectItem value="place">Place</SelectItem>
                          <SelectItem value="each-way">Each Way</SelectItem>
                          <SelectItem value="forecast">Forecast</SelectItem>
                          <SelectItem value="tricast">Tricast</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={manualBetForm.control}
                  name="outcome"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Outcome</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select outcome" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="won">Won</SelectItem>
                          <SelectItem value="lost">Lost</SelectItem>
                          <SelectItem value="pending">Pending</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowManualBetModal(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={manualBetMutation.isPending}
                  className="bg-racing-blue hover:bg-blue-700 text-white"
                >
                  {manualBetMutation.isPending ? "Adding..." : "Add Bet"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
