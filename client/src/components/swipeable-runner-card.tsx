import { motion, useMotionValue, useTransform, PanInfo } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Star, X, Heart, Trophy, TrendingUp, Clock } from "lucide-react";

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
  const rotate = useTransform(x, [-300, 0, 300], [-20, 0, 20]);
  const opacity = useTransform(x, [-300, -150, 0, 150, 300], [0, 0.5, 1, 0.5, 0]);
  const scale = useTransform(x, [-300, 0, 300], [0.8, 1, 0.8]);

  const handleDragEnd = (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const offset = info.offset.x;
    const velocity = info.velocity.x;
    const swipeThreshold = 120;

    if (offset > swipeThreshold || velocity > 500) {
      onSwipeRight();
    } else if (offset < -swipeThreshold || velocity < -500) {
      onSwipeLeft();
    } else {
      x.set(0);
    }
  };

  // Parse form to show recent performance
  const getFormIndicators = (form: string) => {
    return form.split('').slice(0, 5).map((result, index) => (
      <div
        key={index}
        className={cn(
          "w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold",
          result === '1' ? "bg-yellow-500 text-white" :
          result === '2' ? "bg-gray-400 text-white" :
          result === '3' ? "bg-amber-700 text-white" :
          "bg-gray-200 text-gray-600"
        )}
      >
        {result}
      </div>
    ));
  };

  return (
    <motion.div
      className={cn("relative cursor-grab active:cursor-grabbing", className)}
      style={{ x, rotate, opacity, scale }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.3}
      onDragEnd={handleDragEnd}
      whileDrag={{ 
        cursor: "grabbing",
        scale: 1.05,
        transition: { duration: 0.1 }
      }}
    >
      {/* Swipe indicators */}
      <motion.div 
        className="absolute left-4 top-1/2 transform -translate-y-1/2 z-20 pointer-events-none"
        style={{ 
          opacity: useTransform(x, [-200, -50, 0], [1, 0.5, 0]),
          scale: useTransform(x, [-200, -50, 0], [1.2, 0.8, 0.5])
        }}
      >
        <div className="bg-red-500 text-white p-3 rounded-full shadow-lg">
          <X className="w-6 h-6" />
        </div>
      </motion.div>

      <motion.div 
        className="absolute right-4 top-1/2 transform -translate-y-1/2 z-20 pointer-events-none"
        style={{ 
          opacity: useTransform(x, [0, 50, 200], [0, 0.5, 1]),
          scale: useTransform(x, [0, 50, 200], [0.5, 0.8, 1.2])
        }}
      >
        <div className="bg-green-500 text-white p-3 rounded-full shadow-lg">
          <Heart className="w-6 h-6" />
        </div>
      </motion.div>

      <Card className="w-full max-w-sm bg-gradient-to-br from-white to-gray-50 shadow-xl border-0 overflow-hidden">
        {/* Header with number and odds */}
        <div className="relative bg-gradient-to-r from-slate-800 to-slate-900 text-white p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center">
                <span className="text-xl font-bold text-slate-800">
                  {runner.runnerNumber}
                </span>
              </div>
              <div>
                <div className="text-sm text-slate-300">Runner #{runner.runnerNumber}</div>
                <div className="text-lg font-bold">{runner.odds}</div>
              </div>
            </div>
            <Badge className="bg-yellow-500 text-black font-bold">
              {runner.odds}
            </Badge>
          </div>

          {/* Decorative pattern */}
          <div className="absolute top-0 right-0 w-20 h-20 opacity-10">
            <div className="w-full h-full bg-white rounded-full transform translate-x-6 -translate-y-6"></div>
          </div>
        </div>

        <CardContent className="p-6">
          {/* Horse name and silk */}
          <div className="text-center mb-6">
            <div className="w-20 h-20 mx-auto mb-4 relative">
              {runner.silkUrl ? (
                <div className="w-full h-full rounded-full overflow-hidden border-4 border-slate-200 shadow-lg">
                  <img 
                    src={runner.silkUrl} 
                    alt={`${runner.jockey.name} silk`}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-slate-600 to-slate-800 rounded-full flex items-center justify-center border-4 border-slate-200 shadow-lg">
                  <Trophy className="w-8 h-8 text-white" />
                </div>
              )}
              <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center border-2 border-white">
                <TrendingUp className="w-3 h-3 text-white" />
              </div>
            </div>

            <h3 className="text-2xl font-bold text-slate-900 mb-1">
              {runner.horse.name}
            </h3>
            <div className="text-sm text-slate-500">
              {runner.horse.age} years old • {runner.horse.weight}
            </div>
          </div>

          {/* Form indicators */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-slate-600">Recent Form</span>
              <Clock className="w-4 h-4 text-slate-400" />
            </div>
            <div className="flex space-x-1">
              {getFormIndicators(runner.horse.form)}
            </div>
          </div>

          {/* Details grid */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-slate-50 rounded-lg p-3">
              <div className="text-xs text-slate-500 uppercase tracking-wide">Jockey</div>
              <div className="text-sm font-semibold text-slate-900 mt-1">
                {runner.jockey.name}
              </div>
            </div>
            <div className="bg-slate-50 rounded-lg p-3">
              <div className="text-xs text-slate-500 uppercase tracking-wide">Trainer</div>
              <div className="text-sm font-semibold text-slate-900 mt-1">
                {runner.trainer.name}
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex space-x-3">
            <Button
              onClick={onSwipeLeft}
              variant="outline"
              className="flex-1 border-2 border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300 transition-all duration-200"
              size="lg"
            >
              <X className="w-4 h-4 mr-2" />
              Pass
            </Button>
            <Button
              onClick={onSwipeRight}
              className="flex-1 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white shadow-lg transition-all duration-200"
              size="lg"
            >
              <Heart className="w-4 h-4 mr-2" />
              Shortlist
            </Button>
          </div>

          {/* Swipe hint */}
          <div className="text-center mt-4">
            <div className="text-xs text-slate-400 flex items-center justify-center space-x-2">
              <span>Swipe left to pass</span>
              <span>•</span>
              <span>Swipe right to shortlist</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}