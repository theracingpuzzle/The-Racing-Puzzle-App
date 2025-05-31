import { Card } from "@/components/ui/card";
import { SwipeContainer } from "./swipe-container";
import { HorseCard } from "./horse-card";
import { formatTime, getTimeUntilRace } from "@/lib/utils";
import { type RaceWithEntries } from "@shared/schema";

interface RaceCardProps {
  race: RaceWithEntries;
  favorites: number[];
  onToggleFavorite: (raceEntryId: number) => void;
  onSelectHorse: (raceEntryId: number) => void;
}

export function RaceCard({
  race,
  favorites,
  onToggleFavorite,
  onSelectHorse,
}: RaceCardProps) {
  const raceTime = new Date(race.raceTime);
  const timeUntil = getTimeUntilRace(raceTime);

  return (
    <Card className="p-4 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700">
      <div className="flex items-center justify-between mb-4">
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
            {formatTime(raceTime)}
          </div>
          <div className="text-xs text-victory-green dark:text-green-400">
            {timeUntil}
          </div>
        </div>
      </div>

      <SwipeContainer className="mb-2">
        {race.entries.map((entry) => (
          <HorseCard
            key={entry.id}
            horse={{
              id: entry.horse.id,
              name: entry.horse.name,
              runnerNumber: entry.runnerNumber,
              odds: entry.odds,
              form: entry.horse.form,
              age: entry.horse.age,
              weight: entry.horse.weight,
            }}
            jockey={entry.jockey}
            trainer={entry.trainer}
            isFavorite={favorites.includes(entry.id)}
            onToggleFavorite={() => onToggleFavorite(entry.id)}
            onSelect={() => onSelectHorse(entry.id)}
            className="h-full"
          />
        ))}
      </SwipeContainer>
    </Card>
  );
}
