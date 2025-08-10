import { motion, useMotionValue, useTransform, PanInfo } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Star, X, Heart, Trophy, TrendingUp, Clock } from "lucide-react";

interface SwipeableRunnerCardProps {
  runner: {
    id: number;
    number: number;
    name: string;
    age: number;
    weight: string;
    form: string;
    jockey: string;
    trainer: string;
    odds: string;
    silkUrl?: string | null;
    rpr?: number;
    ts?: number;
    comment?: string;
    spotlight?: string;
    fullData?: {
      quotes?: Array<{
        date: string;
        course: string;
        distance_f: string;
        quote: string;
      }>;
    };
  };
  onSwipeLeft: () => void;
  onSwipeRight: () => void;
  mode?: string; // ADD THIS LINE
  className?: string;
}

export function SwipeableRunnerCard({
  runner,
  onSwipeLeft,
  onSwipeRight,
  mode = "selection", // ADD THIS LINE
  className,
}: SwipeableRunnerCardProps) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-300, 0, 300], [-15, 0, 15]);
  const opacity = useTransform(x, [-300, -150, 0, 150, 300], [0, 0.5, 1, 0.5, 0]);
  const scale = useTransform(x, [-300, 0, 300], [0.85, 1, 0.85]);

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

  // Generate silk design as SVG
  const generateSilkSVG = (runnerNumber: number) => {
    const colors = ['#2563eb', '#dc2626', '#059669', '#7c3aed', '#ea580c'];
    const color = colors[(runnerNumber - 1) % colors.length];

    return (
      <svg viewBox="0 0 200 240" className="w-full h-full">
        {/* Jockey silks body */}
        <path
          d="M60 80 L60 200 L140 200 L140 80 L125 60 L75 60 Z"
          fill={color}
          stroke="#1e293b"
          strokeWidth="3"
        />
        {/* Cap */}
        <ellipse
          cx="100"
          cy="40"
          rx="35"
          ry="25"
          fill={color}
          stroke="#1e293b"
          strokeWidth="3"
        />
        {/* Cap peak */}
        <ellipse
          cx="100"
          cy="35"
          rx="40"
          ry="8"
          fill={color}
          stroke="#1e293b"
          strokeWidth="2"
        />
        {/* Arms */}
        <rect x="40" y="80" width="25" height="70" fill={color} stroke="#1e293b" strokeWidth="3" rx="12" />
        <rect x="135" y="80" width="25" height="70" fill={color} stroke="#1e293b" strokeWidth="3" rx="12" />
      </svg>
    );
  };

  // Parse form to show recent performance
  const getFormIndicators = (form: string) => {
    return form.split('').slice(0, 5).map((result, index) => (
      <div
        key={index}
        className={cn(
          "w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold",
          result === '1' ? "bg-yellow-500 text-white" :
          result === '2' ? "bg-slate-400 text-white" :
          result === '3' ? "bg-amber-700 text-white" :
          result === 'F' ? "bg-red-500 text-white" :
          "bg-slate-200 text-slate-600"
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
        scale: 1.02,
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

      {/* Compact card design */}
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden w-full max-w-sm">

        <div className="p-6">
          {/* Horse name, number and odds - compact header */}
          <div className="text-center mb-4">
            <div className="flex items-center justify-center gap-3 mb-2">
              <div className="w-8 h-8 bg-slate-900 rounded-full flex items-center justify-center">
                <span className="text-white font-bold text-sm">{runner.number}</span>
              </div>
              <h2 className="text-xl font-bold text-slate-900 uppercase tracking-wide">
                {runner.name}
              </h2>
            </div>
            <div className="text-3xl font-bold text-blue-600">{runner.odds}</div>
          </div>

          {/* Side-by-side layout: Silk + Details */}
          <div className="flex gap-4 mb-4">
            {/* Compact silk display */}
            <div className="flex-shrink-0">
              <div className="w-20 h-24 relative">
                {runner.silkUrl ? (
                  <img
                    src={runner.silkUrl}
                    alt={`${runner.jockey} silks`}
                    className="w-full h-full object-contain"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'none';
                      const sibling = target.nextElementSibling as HTMLElement;
                      if (sibling) sibling.style.display = 'block';
                    }}
                  />
                ) : null}
                <div
                  style={{ display: runner.silkUrl ? 'none' : 'block' }}
                  className="w-full h-full"
                >
                  {generateSilkSVG(runner.number)}
                </div>
              </div>
            </div>

            {/* Compact details grid */}
            <div className="flex-1 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Jockey:</span>
                <span className="font-semibold text-slate-900">{runner.jockey}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Trainer:</span>
                <span className="font-semibold text-slate-900">{runner.trainer}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Age:</span>
                <span className="font-semibold text-slate-900">{runner.age}yo</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Weight:</span>
                <span className="font-semibold text-slate-900">{runner.weight}</span>
              </div>
            </div>
          </div>

          {/* Form indicators - compact */}
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-slate-600">Form</span>
              <div className="flex space-x-1">
                {getFormIndicators(runner.form)}
              </div>
            </div>
          </div>

          {/* Ratings - compact */}
          {(runner.rpr || runner.ts) && (
            <div className="flex justify-center gap-2 mb-4">
              {runner.rpr && (
                <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-full text-xs font-semibold">
                  RPR {runner.rpr}
                </span>
              )}
              {runner.ts && (
                <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded-full text-xs font-semibold">
                  TS {runner.ts}
                </span>
              )}
            </div>
          )}

          {/* Analysis Section - Show full analysis in shortlist mode */}
          {(runner.comment || runner.spotlight || runner.fullData?.quotes) && (
            <div className="mb-4">
              {mode === "shortlist" ? (
                // Full analysis for shortlist mode
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-slate-700 leading-relaxed shadow-sm max-h-64 overflow-y-auto">
                  <div className="flex items-center mb-3">
                    <div className="w-2 h-2 bg-yellow-500 rounded-full mr-2 flex-shrink-0"></div>
                    <span className="font-bold text-yellow-700 uppercase tracking-wide text-xs">Full Analysis</span>
                  </div>
                  
                  {runner.comment && (
                    <div className="mb-4">
                      <h4 className="font-semibold text-yellow-800 text-sm mb-2">Expert Comment</h4>
                      <p className="text-slate-800 leading-relaxed text-sm">
                        {runner.comment}
                      </p>
                    </div>
                  )}

                  {runner.spotlight && (
                    <div className="mb-4">
                      <h4 className="font-semibold text-yellow-800 text-sm mb-2">Spotlight</h4>
                      <p className="text-slate-800 leading-relaxed text-sm">
                        {runner.spotlight}
                      </p>
                    </div>
                  )}

                  {runner.fullData?.quotes && runner.fullData.quotes.length > 0 && (
                    <div className="mb-2">
                      <h4 className="font-semibold text-yellow-800 text-sm mb-2">Recent Quotes</h4>
                      <div className="space-y-3">
                        {runner.fullData.quotes.slice(0, 3).map((quote, index) => (
                          <div key={index} className="pl-3 border-l-2 border-yellow-300">
                            <p className="text-xs text-slate-700 mb-1 font-medium">
                              {quote.date} - {quote.course} ({quote.distance_f}f)
                            </p>
                            <p className="text-sm text-slate-800 leading-relaxed italic">
                              "{quote.quote}"
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                // Compact version for selection mode
                <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <div className="text-xs font-medium text-yellow-700 mb-1">
                    {runner.spotlight ? 'SPOTLIGHT' : 'COMMENT'}
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {(runner.spotlight || runner.comment)?.slice(0, 100)}
                    {((runner.spotlight || runner.comment)?.length || 0) > 100 ? '...' : ''}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Action buttons - compact */}
          <div className="flex space-x-2">
            <Button
              onClick={onSwipeLeft}
              variant="outline"
              className="flex-1 border-2 border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300 transition-all duration-200 py-2"
              size="sm"
            >
              <X className="w-4 h-4 mr-1" />
              {mode === "shortlist" ? "Remove" : "Pass"}
            </Button>
            <Button
              onClick={onSwipeRight}
              className="flex-1 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white shadow-lg transition-all duration-200 py-2"
              size="sm"
            >
              <Heart className="w-4 h-4 mr-1" />
              {mode === "shortlist" ? "Keep" : "Like"}
            </Button>
          </div>

          {/* Swipe hint - compact */}
          <div className="text-center mt-3">
            <div className="text-xs text-slate-400 flex items-center justify-center space-x-2">
              <span>← {mode === "shortlist" ? "Remove" : "Pass"}</span>
              <span>•</span>
              <span>{mode === "shortlist" ? "Keep" : "Like"} →</span>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}