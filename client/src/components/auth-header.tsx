import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { LogOut, Settings, CreditCard, ChevronDown, Bell } from "lucide-react";
import { useLocation } from "wouter";
import { NotificationBell } from "@/components/notification-bell";
import logoImage from "@assets/test.png";

export function AuthHeader() {
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();

  if (!user) {
    return null;
  }

  // Generate initials from username
  const initials = user.username 
    ? user.username.charAt(0).toUpperCase() + (user.username.charAt(1) || '').toUpperCase()
    : 'U';

  return (
    <header className="bg-racing-blue text-white p-4 sticky top-0 z-50">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <img src={logoImage} alt="Logo" className="h-6 w-6" />
          <h1 className="text-lg font-semibold">The Racing Puzzle</h1>
        </div>
        <div className="flex items-center space-x-3">
          <div className="text-sm">
            <span className="text-gold-accent">{user.email}</span>
          </div>
          <NotificationBell />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="w-8 h-8 bg-gold-accent rounded-full flex items-center justify-center hover:bg-orange-500 transition-colors">
                <span className="text-sm font-semibold text-racing-blue">
                  {initials}
                </span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-white text-black">
              <DropdownMenuItem onClick={() => setLocation("/profile")}>
                <Settings className="h-4 w-4 mr-2" />
                Profile
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setLocation("/subscriptions")}>
                <CreditCard className="h-4 w-4 mr-2" />
                Premium
              </DropdownMenuItem>
              <DropdownMenuItem onClick={async () => {
                try {
                  await logout();
                  setLocation("/login");
                } catch (error) {
                  console.error("Logout failed:", error);
                }
              }}>
                <LogOut className="h-4 w-4 mr-2" />
                Log Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}