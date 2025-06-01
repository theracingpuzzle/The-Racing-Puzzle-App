import { motion, useMotionValue, useTransform, PanInfo } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SwipeableRunnerCardProps {
  runner: {
    id: number;
    runnerNumber: number;
    odds: string;
    silkUrl?: string | null;
    horse: {
      name: string;
      age: number;
      weight: string;
      form: string;
    };
    jockey: {
      name: string;
    };
    trainer: {
      name: string;
    };
  };
  onSwipeLeft: () => void;
  onSwipeRight: () => void;
  className?: string;
}

export function SwipeableRunnerCard({
  runner,
  onSwipeLeft,
  onSwipeRight,
  className,
}: SwipeableRunnerCardProps) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 0, 200], [-15, 0, 15]);
  const opacity = useTransform(x, [-200, -100, 0, 100, 200], [0, 0.5, 1, 0.5, 0]);

  const handleDragEnd = (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const offset = info.offset.x;
    const velocity = info.velocity.x;
    const swipeThreshold = 100;

    if (offset > swipeThreshold || velocity > 500) {
      // Swipe right - Shortlist
      onSwipeRight();
    } else if (offset < -swipeThreshold || velocity < -500) {
      // Swipe left - Skip
      onSwipeLeft();
    } else {
      // Return to center
      x.set(0);
    }
  };

  return (
    <motion.div
      className={cn("relative", className)}
      style={{ x, rotate, opacity }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.7}
      onDragEnd={handleDragEnd}
      whileDrag={{ cursor: "grabbing" }}
    >
      {/* Swipe indicators */}
      <div className="absolute inset-0 flex items-center justify-between pointer-events-none z-10">
        <div className="bg-loss-red text-white px-4 py-2 rounded-r-lg font-bold opacity-0 transform -translate-x-full transition-all duration-200"
             style={{ 
               opacity: Math.max(0, Math.min(1, -x.get() / 100)),
               transform: `translateX(${Math.max(-100, Math.min(0, x.get() / 2))}%)`
             }}>
          SKIP
        </div>
        <div className="bg-victory-green text-white px-4 py-2 rounded-l-lg font-bold opacity-0 transform translate-x-full transition-all duration-200"
             style={{ 
               opacity: Math.max(0, Math.min(1, x.get() / 100)),
               transform: `translateX(${Math.min(100, Math.max(0, -x.get() / 2))}%)`
             }}>
          SHORTLIST
        </div>
      </div>

      <Card className="w-full max-w-sm bg-white dark:bg-gray-800 shadow-lg cursor-grab active:cursor-grabbing">
        <CardContent className="p-6 text-center">
          <div className="mb-4">
            <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-3 overflow-hidden border-2 border-racing-blue">
              {runner.silkUrl ? (
                <img 
                  src={runner.silkUrl} 
                  alt={`${runner.jockey.name} silk`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-racing-blue flex items-center justify-center">
                  <span className="text-2xl font-bold text-white">
                    {runner.runnerNumber}
                  </span>
                </div>
              )}
            </div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-1">
              {runner.horse.name}
            </h3>
            <div className="text-sm text-gray-600 dark:text-gray-400 mb-3">
              #{runner.runnerNumber}
            </div>
          </div>

          <div className="space-y-2 text-sm text-gray-600 dark:text-gray-300 mb-6">
            <div className="flex justify-between">
              <span>Jockey:</span>
              <span className="font-medium">{runner.jockey.name}</span>
            </div>
            <div className="flex justify-between">
              <span>Trainer:</span>
              <span className="font-medium">{runner.trainer.name}</span>
            </div>
            <div className="flex justify-between">
              <span>Age:</span>
              <span className="font-medium">{runner.horse.age}</span>
            </div>
            <div className="flex justify-between">
              <span>Weight:</span>
              <span className="font-medium">{runner.horse.weight}</span>
            </div>
            <div className="flex justify-between">
              <span>Form:</span>
              <span className="font-medium">{runner.horse.form}</span>
            </div>
          </div>

          <div className="flex space-x-3">
            <Button
              onClick={onSwipeLeft}
              variant="outline"
              className="flex-1 border-loss-red text-loss-red hover:bg-loss-red hover:text-white"
            >
              Skip
            </Button>
            <Button
              onClick={onSwipeRight}
              className="flex-1 bg-victory-green hover:bg-green-600 text-white"
            >
              Shortlist
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}