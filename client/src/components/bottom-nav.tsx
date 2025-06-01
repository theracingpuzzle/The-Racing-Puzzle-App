import { Link, useLocation } from "wouter";
import { Bookmark, BarChart3, Trophy, User } from "lucide-react";
import { cn } from "@/lib/utils";
import logoImage from "@assets/test.png";

export function BottomNav() {
  const [location] = useLocation();

  const LogoIcon = () => <img src={logoImage} alt="Racing" className="h-5 w-5" />;
  
  const navItems = [
    { path: "/", icon: LogoIcon, label: "Racing" },
    { path: "/tracker", icon: Bookmark, label: "Tracker" },
    { path: "/stats", icon: BarChart3, label: "Stats" },
    { path: "/leagues", icon: Trophy, label: "Leagues" },
    { path: "/profile", icon: User, label: "Profile" },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 px-4 py-2">
      <div className="flex items-center justify-around">
        {navItems.map(({ path, icon: Icon, label }) => {
          const isActive = location === path;
          return (
            <Link key={path} href={path}>
              <button
                className={cn(
                  "flex flex-col items-center space-y-1 py-2 px-3 rounded-lg transition-colors",
                  isActive
                    ? "text-racing-blue dark:text-blue-400"
                    : "text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300"
                )}
              >
                <Icon className="h-5 w-5" />
                <span className="text-xs font-medium">{label}</span>
              </button>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
