import { useState } from "react";
import { Heart } from "lucide-react";
import { useShortlist } from "@/hooks/useShortlist";
import { ShortlistPanel } from "@/components/shortlist-panel";

export function GlobalShortlistIndicator() {
  const [showShortlistPanel, setShowShortlistPanel] = useState(false);
  const { shortlistCount } = useShortlist();

  if (shortlistCount === 0) return null;

  return (
    <>
      <button
        onClick={() => setShowShortlistPanel(true)}
        className="fixed bottom-4 right-4 z-40 bg-pink-600 hover:bg-pink-700 text-white rounded-full p-3 shadow-lg transition-all flex items-center space-x-2"
      >
        <Heart className="h-5 w-5 fill-current" />
        <span className="bg-pink-800 text-white rounded-full px-2 py-1 text-xs font-medium">
          {shortlistCount}
        </span>
      </button>
      
      <ShortlistPanel
        isOpen={showShortlistPanel}
        onClose={() => setShowShortlistPanel(false)}
      />
    </>
  );
}