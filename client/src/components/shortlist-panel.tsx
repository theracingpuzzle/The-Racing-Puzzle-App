import { Heart, X, Clock, TrendingUp } from "lucide-react";
import { useShortlist, type ShortlistItem } from "@/hooks/useShortlist";

interface ShortlistPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ShortlistPanel({ isOpen, onClose }: ShortlistPanelProps) {
  const { shortlist, removeFromShortlist, clearShortlist, shortlistCount } = useShortlist();

  if (!isOpen) return null;

  const formatTime = (timeStr: string) => {
    const time = new Date(timeStr);
    return time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const groupByRace = (items: ShortlistItem[]) => {
    const groups: { [key: string]: ShortlistItem[] } = {};
    items.forEach(item => {
      const key = `${item.courseName} ${item.raceTime}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(item);
    });
    return groups;
  };

  const raceGroups = groupByRace(shortlist);

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center sm:justify-center">
      <div className="bg-white dark:bg-gray-800 w-full sm:w-auto sm:min-w-[600px] sm:max-w-[800px] h-[85vh] sm:h-auto sm:max-h-[80vh] rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-gray-700">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-pink-100 dark:bg-pink-900 rounded-lg">
              <Heart className="h-5 w-5 text-pink-600 dark:text-pink-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-gray-100">Your Shortlist</h2>
              <p className="text-sm text-slate-600 dark:text-gray-400">{shortlistCount} horses selected</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            {shortlistCount > 0 && (
              <button
                onClick={clearShortlist}
                className="px-3 py-1.5 text-sm bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
              >
                Clear All
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 hover:bg-slate-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              <X className="h-5 w-5 text-slate-500" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {shortlistCount === 0 ? (
            <div className="text-center py-12">
              <Heart className="h-12 w-12 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-slate-900 dark:text-gray-100 mb-2">No horses shortlisted</h3>
              <p className="text-slate-600 dark:text-gray-400">Start browsing races and swipe right or tap the heart icon to add horses to your shortlist.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {Object.entries(raceGroups).map(([raceKey, horses]) => (
                <div key={raceKey} className="border border-slate-200 dark:border-gray-700 rounded-xl overflow-hidden">
                  <div className="bg-slate-50 dark:bg-gray-700 px-4 py-3 border-b border-slate-200 dark:border-gray-600">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold text-slate-900 dark:text-gray-100">{horses[0].courseName}</h3>
                        <p className="text-sm text-slate-600 dark:text-gray-400 flex items-center">
                          <Clock className="h-4 w-4 mr-1" />
                          {horses[0].raceTime} • {horses[0].raceName}
                        </p>
                      </div>
                      <div className="text-sm text-slate-500 dark:text-gray-400">
                        {horses.length} horse{horses.length !== 1 ? 's' : ''}
                      </div>
                    </div>
                  </div>
                  
                  <div className="divide-y divide-slate-200 dark:divide-gray-600">
                    {horses.map((horse) => (
                      <div key={horse.id} className="p-4 hover:bg-slate-50 dark:hover:bg-gray-700/50 transition-colors">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3">
                              <h4 className="font-medium text-slate-900 dark:text-gray-100">{horse.name}</h4>
                              <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded text-xs font-medium">
                                {horse.odds}
                              </span>
                            </div>
                            <div className="flex items-center space-x-4 mt-1 text-sm text-slate-600 dark:text-gray-400">
                              <span>J: {horse.jockeyName}</span>
                              <span>T: {horse.trainerName}</span>
                            </div>
                            <div className="text-xs text-slate-500 dark:text-gray-400 mt-1">
                              Added {new Date(horse.addedAt).toLocaleString()}
                            </div>
                          </div>
                          
                          <button
                            onClick={() => removeFromShortlist(horse.id)}
                            className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {shortlistCount > 0 && (
          <div className="border-t border-slate-200 dark:border-gray-700 p-4">
            <div className="flex items-center justify-between">
              <div className="text-sm text-slate-600 dark:text-gray-400">
                <TrendingUp className="h-4 w-4 inline mr-1" />
                Shortlist persists across page navigation
              </div>
              <button
                onClick={onClose}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Continue Browsing
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}