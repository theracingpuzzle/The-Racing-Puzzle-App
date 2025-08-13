// import { useAuth } from "@/lib/auth"; // Temporarily disabled
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { LogOut, Settings, CreditCard, Bell, Crown, Star, Trophy, Users, User, MessageCircle } from "lucide-react";
import { useLocation } from "wouter";
import { NotificationBell } from "@/components/notification-bell";
import logoImage from "@assets/test.png";
import { useState } from "react";
import SupportAgent from "@/components/support-agent";

export function AuthHeader() {
  // const { user, logout } = useAuth(); // Temporarily disabled
  const [, setLocation] = useLocation();
  const [showChat, setShowChat] = useState(false);

  // Temporarily show header without authentication
  const user = { username: "Guest", email: "guest@example.com" };

  // Generate initials from username
  const initials = user.username 
    ? user.username.charAt(0).toUpperCase() + (user.username.charAt(1) || '').toUpperCase()
    : 'U';

  // User tier configuration
  const userTier = "Premium"; // "Free", "Premium", "VIP"

  const getTierConfig = (tier: string) => {
    switch(tier) {
      case "VIP":
        return {
          badge: "VIP",
          badgeColor: "bg-gradient-to-r from-violet-600 to-purple-600",
          avatarBg: "bg-gradient-to-br from-violet-500 to-purple-600",
          icon: Crown,
          iconColor: "text-violet-500"
        };
      case "Premium":
        return {
          badge: "PRO",
          badgeColor: "bg-gradient-to-r from-amber-500 to-orange-500",
          avatarBg: "bg-gradient-to-br from-amber-500 to-orange-500",
          icon: Star,
          iconColor: "text-amber-500"
        };
      default:
        return {
          badge: null,
          badgeColor: "",
          avatarBg: "bg-gradient-to-br from-slate-500 to-slate-600",
          icon: Users,
          iconColor: "text-slate-500"
        };
    }
  };

  const tierConfig = getTierConfig(userTier);

  return (
    <header className="relative bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white sticky top-0 z-50 shadow-lg overflow-hidden">
      {/* Subtle puzzle pattern background */}
      <div 
        className="absolute inset-0 opacity-10"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.3'%3E%3Ccircle cx='30' cy='30' r='4'/%3E%3Ccircle cx='10' cy='10' r='2'/%3E%3Ccircle cx='50' cy='50' r='3'/%3E%3Ccircle cx='10' cy='50' r='2'/%3E%3Ccircle cx='50' cy='10' r='3'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          backgroundSize: '60px 60px'
        }}
      />

      {/* Gradient overlay for depth */}
      <div className="absolute inset-0 bg-gradient-to-r from-slate-900/90 via-slate-800/85 to-slate-900/90"></div>

      {/* Decorative elements */}
      <div className="absolute top-2 right-20 w-12 h-12 border border-slate-700 rounded-full opacity-20"></div>
      <div className="absolute top-4 right-40 w-6 h-6 border border-slate-600 rounded-full opacity-30"></div>
      <div className="absolute bottom-2 right-32 w-3 h-3 bg-slate-700 rounded-full opacity-40"></div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo section */}
          <div className="flex items-center space-x-4 group cursor-pointer" onClick={() => setLocation("/")}>
            <div className="relative">
              <div className="w-10 h-10 bg-white rounded-xl p-2 shadow-sm group-hover:shadow-md transition-all duration-200 group-hover:scale-105">
                <img src={logoImage} alt="Logo" className="w-full h-full object-contain filter brightness-0" />
              </div>
            </div>

            <div className="flex flex-col">
              <h1 className="text-xl font-bold text-white group-hover:text-slate-200 transition-colors duration-200">
                The Racing Puzzle
              </h1>
              <div className="text-sm text-slate-400 font-medium">
                Professional Racing Analytics
              </div>
            </div>
          </div>

          {/* User section */}
          <div className="flex items-center space-x-4">
            {/* User info - visible on larger screens */}
            <div className="hidden lg:flex items-center space-x-3">
              <div className="text-right">
                <div className="flex items-center space-x-2">
                  <span className="text-sm font-semibold text-white truncate max-w-32">
                    {user.username || user.email}
                  </span>
                  {tierConfig.badge && (
                    <Badge className={`${tierConfig.badgeColor} text-xs font-medium text-white border-0 px-2 py-1 shadow-lg`}>
                      <tierConfig.icon className="w-3 h-3 mr-1" />
                      {tierConfig.badge}
                    </Badge>
                  )}
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  Member since 2024
                </div>
              </div>
            </div>

            {/* Notifications */}
            <div className="relative">
              <Button
                variant="ghost"
                size="sm"
                className="relative h-10 w-10 rounded-xl bg-slate-800/50 border border-slate-700/50 hover:bg-slate-700/50 hover:border-slate-600/50 transition-all duration-200 backdrop-blur-sm text-white"
              >
                <Bell className="h-5 w-5 text-slate-300" />
                <span className="absolute -top-1 -right-1 h-3 w-3 bg-gradient-to-r from-amber-500 to-orange-500 rounded-full border-2 border-slate-800"></span>
              </Button>
            </div>

            {/* User avatar dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="relative group">
                  <div className={`relative h-10 w-10 ${tierConfig.avatarBg} rounded-xl flex items-center justify-center text-white font-semibold text-sm shadow-lg hover:shadow-xl transition-all duration-200 group-hover:scale-105 border border-white/10`}>
                    {initials}

                    {/* Tier indicator */}
                    {tierConfig.badge && (
                      <div className="absolute -top-1 -right-1 w-4 h-4 bg-slate-800 rounded-full flex items-center justify-center shadow-sm border border-slate-700">
                        <tierConfig.icon className={`w-2.5 h-2.5 ${tierConfig.iconColor}`} />
                      </div>
                    )}
                  </div>
                </button>
              </DropdownMenuTrigger>

              <DropdownMenuContent 
                align="end" 
                className="w-64 bg-white border border-slate-200 shadow-xl rounded-xl p-0 mt-2"
              >
                {/* User info in dropdown */}
                <div className="px-4 py-3 border-b border-slate-100 bg-slate-50">
                  <div className="flex items-center space-x-3">
                    <div className={`h-10 w-10 ${tierConfig.avatarBg} rounded-xl flex items-center justify-center text-white font-semibold text-sm relative shadow-lg border border-white/10`}>
                      {initials}
                      {tierConfig.badge && (
                        <div className="absolute -top-1 -right-1 w-4 h-4 bg-slate-800 rounded-full flex items-center justify-center shadow-sm border border-slate-700">
                          <tierConfig.icon className={`w-2.5 h-2.5 ${tierConfig.iconColor}`} />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-slate-900 truncate">
                        {user.username || user.email}
                      </div>
                      <div className="text-sm text-slate-500">
                        Member since 2024
                      </div>
                      {tierConfig.badge && (
                        <Badge className={`${tierConfig.badgeColor} text-xs font-medium text-white border-0 mt-1 px-2 py-0.5 shadow-lg`}>
                          <tierConfig.icon className="w-3 h-3 mr-1" />
                          {tierConfig.badge}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                {/* Menu items */}
                <div className="p-1">
                  <DropdownMenuItem 
                    onClick={() => setLocation("/profile")}
                    className="flex items-center px-3 py-2 rounded-lg hover:bg-slate-50 cursor-pointer transition-colors duration-200"
                  >
                    <User className="h-4 w-4 mr-3 text-slate-500" />
                    <span className="font-medium text-slate-700">Profile Settings</span>
                  </DropdownMenuItem>

                  <DropdownMenuItem 
                    onClick={() => setLocation("/subscriptions")}
                    className="flex items-center px-3 py-2 rounded-lg hover:bg-amber-50 cursor-pointer transition-colors duration-200"
                  >
                    <Crown className="h-4 w-4 mr-3 text-amber-500" />
                    <span className="font-medium text-slate-700">Premium Features</span>
                  </DropdownMenuItem>

                  <DropdownMenuItem 
                    onClick={() => setShowChat(true)}
                    className="flex items-center px-3 py-2 rounded-lg hover:bg-cyan-50 cursor-pointer transition-colors duration-200"
                  >
                    <MessageCircle className="h-4 w-4 mr-3 text-cyan-500" />
                    <span className="font-medium text-slate-700">AI Chat</span>
                  </DropdownMenuItem>

                  <DropdownMenuItem 
                    onClick={() => setLocation("/billing")}
                    className="flex items-center px-3 py-2 rounded-lg hover:bg-slate-50 cursor-pointer transition-colors duration-200"
                  >
                    <CreditCard className="h-4 w-4 mr-3 text-slate-500" />
                    <span className="font-medium text-slate-700">Billing</span>
                  </DropdownMenuItem>

                  <div className="border-t border-slate-100 my-1" />

                  <DropdownMenuItem 
                    onClick={() => setLocation("/login")}
                    className="flex items-center px-3 py-2 rounded-lg hover:bg-red-50 cursor-pointer transition-colors duration-200 text-red-600"
                  >
                    <LogOut className="h-4 w-4 mr-3" />
                    <span className="font-medium">Sign In</span>
                  </DropdownMenuItem>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {/* AI Chat Modal */}
      {showChat && (
        <SupportAgent onClose={() => setShowChat(false)} />
      )}
    </header>
  );
}