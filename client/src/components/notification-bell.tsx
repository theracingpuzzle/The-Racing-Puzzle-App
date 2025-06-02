import { Bell } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";

export function NotificationBell() {
  const { user } = useAuth();
  const currentUserId = user?.id;

  const { data: userStats } = useQuery({
    queryKey: ["/api/stats", currentUserId],
    queryFn: async () => {
      const response = await fetch(`/api/stats/${currentUserId}`);
      if (!response.ok) throw new Error('Failed to fetch stats');
      return response.json();
    },
    enabled: !!currentUserId,
  });

  if (!userStats?.pending || userStats.pending === 0) {
    return null;
  }

  return (
    <div className="relative">
      <Bell className="h-5 w-5 text-gold-accent" />
      <span className="absolute -top-1 -right-1 bg-loss-red text-xs rounded-full h-4 w-4 flex items-center justify-center text-white">
        {userStats.pending}
      </span>
    </div>
  );
}