import { Link, useLocation } from "wouter";
import { BookOpen, Binoculars, BarChart3, Trophy, Calendar, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";
import SupportAgent from "@/components/support-agent";

export function BottomNav() {
  const [location] = useLocation();
  const [showChat, setShowChat] = useState(false);

  const navItems = [
    { path: "/", icon: BookOpen, label: "Racing", color: "text-blue-400" },
    { path: "/tracker", icon: Binoculars, label: "Tracker", color: "text-green-400" },
    { path: "/stats", icon: BarChart3, label: "Stats", color: "text-purple-400" },
    { path: "/leagues", icon: Trophy, label: "Leagues", color: "text-amber-400" },
    { path: "/bet-record", icon: Calendar, label: "Record", color: "text-orange-400" },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 backdrop-blur-xl border-t border-slate-700/50 px-2 py-1 shadow-2xl">
      {/* Subtle puzzle pattern background */}
      <div 
        className="absolute inset-0 opacity-5"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.3'%3E%3Ccircle cx='20' cy='20' r='2'/%3E%3Ccircle cx='5' cy='5' r='1'/%3E%3Ccircle cx='35' cy='35' r='1.5'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          backgroundSize: '40px 40px'
        }}
      />

      {/* Gradient overlay for depth */}
      <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 to-slate-800/70 pointer-events-none" />

      <div className="relative flex items-center justify-around">
        {navItems.map(({ path, icon: Icon, label, color }, index) => {
          const isActive = location === path;

          return (
            <Link key={path} href={path}>
              <button
                className={cn(
                  "relative flex flex-col items-center space-y-1 py-2 px-3 rounded-xl transition-all duration-300 ease-out min-w-[64px]",
                  "hover:scale-105 active:scale-95",
                  isActive
                    ? "text-white transform scale-105"
                    : "text-slate-400 hover:text-slate-200"
                )}
              >
                {/* Active background with professional gradient */}
                {isActive && (
                  <>
                    <div className="absolute inset-0 bg-gradient-to-br from-slate-700 to-slate-800 rounded-xl shadow-lg border border-slate-600/50" />
                    <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent rounded-xl" />
                    {/* Subtle glow effect */}
                    <div className="absolute inset-0 bg-slate-600/30 rounded-xl blur-sm" />
                  </>
                )}

                {/* Hover background */}
                {!isActive && (
                  <div className="absolute inset-0 bg-slate-800/50 rounded-xl opacity-0 hover:opacity-100 transition-opacity duration-200 border border-slate-700/30" />
                )}

                {/* Icon with enhanced styling */}
                <div className="relative z-10">
                  <Icon 
                    className={cn(
                      "h-5 w-5 transition-all duration-300",
                      isActive 
                        ? "drop-shadow-sm text-white" 
                        : `hover:scale-110 ${color}`
                    )} 
                  />

                  {/* Active indicator dot */}
                  {isActive && (
                    <div className="absolute -top-1 -right-1 w-2 h-2 bg-amber-400 rounded-full shadow-sm"></div>
                  )}
                </div>

                {/* Label with better typography */}
                <span 
                  className={cn(
                    "relative z-10 text-xs font-medium transition-all duration-300",
                    isActive 
                      ? "font-semibold tracking-wide drop-shadow-sm text-white" 
                      : "tracking-normal"
                  )}
                >
                  {label}
                </span>

                {/* Bottom accent line for active state */}
                {isActive && (
                  <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-8 h-0.5 bg-gradient-to-r from-transparent via-amber-400 to-transparent rounded-full shadow-sm" />
                )}
              </button>
            </Link>
          );
        })}
        
        {/* AI Chat Button */}
        <button
          onClick={() => setShowChat(true)}
          className={cn(
            "relative flex flex-col items-center space-y-1 py-2 px-3 rounded-xl transition-all duration-300 ease-out min-w-[64px]",
            "hover:scale-105 active:scale-95 text-slate-400 hover:text-slate-200"
          )}
        >
          {/* Hover background */}
          <div className="absolute inset-0 bg-slate-800/50 rounded-xl opacity-0 hover:opacity-100 transition-opacity duration-200 border border-slate-700/30" />

          {/* Icon */}
          <div className="relative z-10">
            <MessageCircle className="h-5 w-5 transition-all duration-300 hover:scale-110 text-cyan-400" />
          </div>

          {/* Label */}
          <span className="relative z-10 text-xs font-medium transition-all duration-300 tracking-normal">
            AI Chat
          </span>
        </button>
      </div>

      {/* AI Chat Modal */}
      {showChat && (
        <SupportAgent onClose={() => setShowChat(false)} />
      )}

      {/* Professional accent stripe */}
      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-slate-600 to-transparent opacity-80" />

      {/* Safe area spacing for iOS devices */}
      <div className="h-safe-area-inset-bottom" />
    </nav>
  );
}