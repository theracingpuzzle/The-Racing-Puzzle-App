import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Rabbit, Bell, Plus } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { RaceCard } from "@/components/race-card";
import { formatCurrency } from "@/lib/utils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { type RaceWithEntries, type Course } from "@shared/schema";

export default function Racing() {
  const [selectedCourse, setSelectedCourse] = useState<number | null>(null);
  const [selectedHorses, setSelectedHorses] = useState<number[]>([]);
  const [favorites, setFavorites] = useState<number[]>([]);
  const { toast } = useToast();

  // Mock current user ID - in a real app this would come from auth
  const currentUserId = 1;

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
      queryClient.invalidateQueries({ queryKey: ["/api/favorites", currentUserId] });
    },
  });

  const removeFavoriteMutation = useMutation({
    mutationFn: (raceEntryId: number) =>
      apiRequest("DELETE", `/api/favorites/${currentUserId}/${raceEntryId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/favorites", currentUserId] });
    },
  });

  const placeBetsMutation = useMutation({
    mutationFn: async (selections: number[]) => {
      const betPromises = selections.map((raceEntryId) =>
        apiRequest("POST", "/api/bets", {
          userId: currentUserId,
          raceEntryId,
          stake: 10, // Default £10 stake
          odds: "5/1", // Would get actual odds from selection
          oddsDecimal: 6.0,
          betType: "win",
        })
      );
      await Promise.all(betPromises);
    },
    onSuccess: () => {
      setSelectedHorses([]);
      toast({
        title: "Bets Placed Successfully",
        description: `${selectedHorses.length} bets have been placed.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/bets", currentUserId] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to place bets. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Filter races by selected course
  const filteredRaces = races?.filter(
    (race) => !selectedCourse || race.course.id === selectedCourse
  ) || [];

  // Get grouped races by course for course tabs
  const racesByCourse = races?.reduce((acc, race) => {
    const courseName = race.course.name;
    if (!acc[courseName]) {
      acc[courseName] = [];
    }
    acc[courseName].push(race);
    return acc;
  }, {} as Record<string, RaceWithEntries[]>) || {};

  const handleToggleFavorite = (raceEntryId: number) => {
    if (favorites.includes(raceEntryId)) {
      setFavorites(favorites.filter((id) => id !== raceEntryId));
      removeFavoriteMutation.mutate(raceEntryId);
    } else {
      setFavorites([...favorites, raceEntryId]);
      addFavoriteMutation.mutate(raceEntryId);
    }
  };

  const handleSelectHorse = (raceEntryId: number) => {
    if (selectedHorses.includes(raceEntryId)) {
      setSelectedHorses(selectedHorses.filter((id) => id !== raceEntryId));
    } else {
      setSelectedHorses([...selectedHorses, raceEntryId]);
    }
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
    placeBetsMutation.mutate(selectedHorses);
  };

  if (racesLoading || coursesLoading) {
    return (
      <div className="pb-20">
        {/* Header */}
        <header className="bg-racing-blue text-white p-4 sticky top-0 z-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Rabbit className="text-gold-accent h-6 w-6" />
              <h1 className="text-lg font-semibold">RaceTracker Pro</h1>
            </div>
            <div className="flex items-center space-x-3">
              <div className="relative">
                <Bell className="h-5 w-5" />
                <span className="absolute -top-1 -right-1 bg-loss-red text-xs rounded-full h-4 w-4 flex items-center justify-center text-white">
                  3
                </span>
              </div>
              <div className="w-8 h-8 bg-gold-accent rounded-full flex items-center justify-center">
                <span className="text-sm font-semibold text-racing-blue">JD</span>
              </div>
            </div>
          </div>
        </header>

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
    .filter((entry) => selectedHorses.includes(entry.id));

  return (
    <div className="pb-20">
      {/* Header */}
      <header className="bg-racing-blue text-white p-4 sticky top-0 z-50">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Rabbit className="text-gold-accent h-6 w-6" />
            <h1 className="text-lg font-semibold">RaceTracker Pro</h1>
          </div>
          <div className="flex items-center space-x-3">
            <div className="relative">
              <Bell className="h-5 w-5" />
              <span className="absolute -top-1 -right-1 bg-loss-red text-xs rounded-full h-4 w-4 flex items-center justify-center text-white">
                3
              </span>
            </div>
            <div className="w-8 h-8 bg-gold-accent rounded-full flex items-center justify-center">
              <span className="text-sm font-semibold text-racing-blue">JD</span>
            </div>
          </div>
        </div>
      </header>

      <main>
        {/* Today's Racing Section */}
        <section className="p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
              Today's Racing
            </h2>
            <span className="text-sm text-gray-500 dark:text-gray-400">
              {new Date().toLocaleDateString("en-GB", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </span>
          </div>

          {/* Course Tabs */}
          <div className="flex space-x-3 overflow-x-auto pb-3 mb-4">
            <button
              className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                !selectedCourse
                  ? "bg-racing-blue text-white"
                  : "bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
              }`}
              onClick={() => setSelectedCourse(null)}
            >
              All Courses
              <span className="text-xs block opacity-75">
                {races?.length || 0} races
              </span>
            </button>
            {Object.entries(racesByCourse).map(([courseName, courseRaces]) => (
              <button
                key={courseName}
                className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                  selectedCourse === courseRaces[0]?.course.id
                    ? "bg-racing-blue text-white"
                    : "bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                }`}
                onClick={() => setSelectedCourse(courseRaces[0]?.course.id)}
              >
                {courseName}
                <span className="text-xs block opacity-75">
                  {courseRaces.length} races
                </span>
              </button>
            ))}
          </div>

          {/* Race Cards */}
          <div className="space-y-4">
            {filteredRaces.length === 0 ? (
              <Card className="p-8 text-center">
                <CardContent>
                  <Rabbit className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                    No Races Available
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400">
                    {selectedCourse
                      ? "No races found for the selected course today."
                      : "No races scheduled for today."}
                  </p>
                </CardContent>
              </Card>
            ) : (
              filteredRaces.map((race) => (
                <RaceCard
                  key={race.id}
                  race={race}
                  favorites={favorites}
                  onToggleFavorite={handleToggleFavorite}
                  onSelectHorse={handleSelectHorse}
                />
              ))
            )}
          </div>
        </section>

        {/* My Selections Section */}
        {selectedHorses.length > 0 && (
          <section className="p-4 bg-white dark:bg-gray-800 border-t border-gray-100 dark:border-gray-700">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                My Selections
              </h3>
              <Badge variant="secondary" className="bg-victory-green text-white">
                {selectedHorses.length} horses
              </Badge>
            </div>

            <div className="space-y-3 mb-4">
              {selectedRaceEntries.map((entry) => {
                const race = filteredRaces.find((r) => r.id === entry.raceId);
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
                          R{race?.raceNumber} {race?.course.name}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold text-racing-blue dark:text-blue-400">
                        {entry.odds}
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
                  Place Bets ({selectedHorses.length}) - {formatCurrency(selectedHorses.length * 10)}
                </>
              )}
            </Button>
          </section>
        )}
      </main>

      {/* Floating Action Button */}
      <button className="fixed bottom-20 right-4 w-14 h-14 bg-gold-accent text-white rounded-full shadow-lg flex items-center justify-center hover:bg-orange-600 transition-colors z-40">
        <Plus className="h-6 w-6" />
      </button>
    </div>
  );
}
