import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface HorseCardProps {
  horse: {
    id: number;
    name: string;
    runnerNumber: number;
    odds: string;
    form: string;
    age: number;
    weight: string;
  };
  jockey: {
    name: string;
  };
  trainer: {
    name: string;
  };
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  onSelect?: () => void;
  className?: string;
}

export function HorseCard({
  horse,
  jockey,
  trainer,
  isFavorite = false,
  onToggleFavorite,
  onSelect,
  className,
}: HorseCardProps) {
  return (
    <Card className={cn("p-4 relative bg-gray-50 dark:bg-gray-800", className)}>
      <button
        className={cn(
          "absolute top-3 right-3 transition-colors",
          isFavorite
            ? "text-gold-accent dark:text-yellow-400"
            : "text-gray-400 dark:text-gray-500 hover:text-gold-accent dark:hover:text-yellow-400"
        )}
        onClick={onToggleFavorite}
      >
        <Star
          className={cn("h-5 w-5", isFavorite && "fill-current")}
        />
      </button>

      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="font-semibold text-gray-900 dark:text-gray-100 leading-tight">
            {horse.name}
          </h3>
          <div className="text-sm text-gray-500 dark:text-gray-400">
            #{horse.runnerNumber}
          </div>
        </div>
        <div className="text-right">
          <div className="text-xl font-bold text-racing-blue dark:text-blue-400">
            {horse.odds}
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-400">
            {horse.form}
          </div>
        </div>
      </div>

      <div className="space-y-1 text-sm text-gray-600 dark:text-gray-300 mb-4">
        <div>
          <span className="font-medium">J:</span> {jockey.name}
        </div>
        <div>
          <span className="font-medium">T:</span> {trainer.name}
        </div>
        <div>
          <span className="font-medium">Age:</span> {horse.age} • 
          <span className="font-medium"> Weight:</span> {horse.weight}
        </div>
      </div>

      <Button
        onClick={onSelect}
        className="w-full bg-victory-green hover:bg-green-600 text-white"
      >
        Select
      </Button>
    </Card>
  );
}
