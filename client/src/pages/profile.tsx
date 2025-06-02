import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { User, Settings, Bell, Moon, Sun, LogOut, Shield, HelpCircle, Info, CreditCard, Crown, Star } from "lucide-react";
import { useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { NotificationBell } from "@/components/notification-bell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency, formatPercentage, formatDate } from "@/lib/utils";

interface UserProfile {
  id: number;
  username: string;
  email: string;
  initials: string;
  createdAt: Date;
}

interface UserStats {
  totalBets: number;
  wins: number;
  losses: number;
  pending: number;
  totalProfit: number;
  totalStaked: number;
  winRate: number;
}

export default function Profile() {
  const [darkMode, setDarkMode] = useState(false);
  const [notifications, setNotifications] = useState(true);
  const [emailNotifications, setEmailNotifications] = useState(false);
  const { user: userProfile, logout } = useAuth();
  const [, setLocation] = useLocation();

  const currentUserId = userProfile?.id || 1;

  // Fetch user statistics
  const { data: userStats, isLoading: statsLoading } = useQuery<UserStats>({
    queryKey: ["/api/stats", currentUserId],
  });

  const handleSignOut = () => {
    logout();
    window.location.href = "/auth";
  };

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
    // Implementation would persist theme preference
    document.documentElement.classList.toggle("dark", !darkMode);
  };

  if (statsLoading) {
    return (
      <div className="pb-20">
        {/* Header */}
        <header className="bg-racing-blue text-white p-4 sticky top-0 z-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <User className="text-gold-accent h-6 w-6" />
              <h1 className="text-lg font-semibold">Profile</h1>
            </div>
            <NotificationBell />
          </div>
        </header>

        {/* Loading Skeletons */}
        <div className="p-4 space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="pb-20">
      {/* Header */}
      <header className="bg-racing-blue text-white p-4 sticky top-0 z-50">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <User className="text-gold-accent h-6 w-6" />
            <h1 className="text-lg font-semibold">Profile</h1>
          </div>
          <NotificationBell />
        </div>
      </header>

      <main className="p-4 space-y-6">
        {/* User Profile Card */}
        <Card className="bg-white dark:bg-gray-800">
          <CardContent className="p-6">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center">
                <span className="text-xl font-bold text-white">
                  {userProfile?.username ? userProfile.username.charAt(0).toUpperCase() + (userProfile.username.charAt(1) || '').toUpperCase() : "U"}
                </span>
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                  {userProfile?.username || "User"}
                </h2>
                <p className="text-gray-500 dark:text-gray-400">
                  {userProfile?.email || "user@example.com"}
                </p>
                <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
                  Racing enthusiast
                </p>
              </div>
              <Button variant="outline" size="sm">
                <Settings className="h-4 w-4 mr-2" />
                Edit
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Quick Stats */}
        <Card className="bg-white dark:bg-gray-800">
          <CardHeader>
            <CardTitle>Your Betting Stats</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className={`text-2xl font-bold ${
                  (userStats?.totalProfit || 0) >= 0 
                    ? "text-victory-green dark:text-green-400" 
                    : "text-loss-red dark:text-red-400"
                }`}>
                  {formatCurrency(userStats?.totalProfit || 0)}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">Total P&L</div>
              </div>
              
              <div className="text-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="text-2xl font-bold text-racing-blue dark:text-blue-400">
                  {formatPercentage(userStats?.winRate || 0)}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">Win Rate</div>
              </div>

              <div className="text-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {userStats?.totalBets || 0}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">Total Bets</div>
              </div>

              <div className="text-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {userStats?.wins || 0}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">Wins</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Account Status */}
        <Card className="bg-white dark:bg-gray-800">
          <CardHeader>
            <CardTitle>Account Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Shield className="h-4 w-4 text-victory-green" />
                <span className="text-sm text-gray-700 dark:text-gray-300">Account Verified</span>
              </div>
              <Badge className="bg-victory-green text-white">Active</Badge>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-700 dark:text-gray-300">Email Verified</span>
              <Badge variant="secondary" className="bg-victory-green text-white">✓</Badge>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-700 dark:text-gray-300">Two-Factor Auth</span>
              <Badge variant="outline">Not Set Up</Badge>
            </div>
          </CardContent>
        </Card>

        {/* Subscription */}
        <Card className="bg-white dark:bg-gray-800">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Crown className="h-5 w-5 text-gold-accent" />
              <span>Premium Subscription</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gray-200 dark:bg-gray-600 rounded-full flex items-center justify-center">
                  <Star className="h-5 w-5 text-gray-500" />
                </div>
                <div>
                  <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    Free Plan
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    Basic features included
                  </div>
                </div>
              </div>
              <Badge variant="outline">Current</Badge>
            </div>
            
            <Button 
              onClick={() => setLocation("/subscriptions")}
              className="w-full bg-gold-accent hover:bg-orange-500 text-racing-blue font-semibold"
            >
              <CreditCard className="h-4 w-4 mr-2" />
              Upgrade to Premium
            </Button>
            
            <div className="text-xs text-gray-500 dark:text-gray-400 text-center">
              Unlock advanced analytics, custom alerts, and more features
            </div>
          </CardContent>
        </Card>

        {/* Settings */}
        <Card className="bg-white dark:bg-gray-800">
          <CardHeader>
            <CardTitle>Preferences</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                {darkMode ? (
                  <Moon className="h-4 w-4 text-gray-500" />
                ) : (
                  <Sun className="h-4 w-4 text-gray-500" />
                )}
                <div>
                  <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    Dark Mode
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    Toggle dark theme
                  </div>
                </div>
              </div>
              <Switch checked={darkMode} onCheckedChange={toggleDarkMode} />
            </div>

            <Separator />

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Bell className="h-4 w-4 text-gray-500" />
                <div>
                  <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    Push Notifications
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    Get notified about race updates
                  </div>
                </div>
              </div>
              <Switch checked={notifications} onCheckedChange={setNotifications} />
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Bell className="h-4 w-4 text-gray-500" />
                <div>
                  <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    Email Notifications
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    Receive updates via email
                  </div>
                </div>
              </div>
              <Switch checked={emailNotifications} onCheckedChange={setEmailNotifications} />
            </div>
          </CardContent>
        </Card>

        {/* Help & Support */}
        <Card className="bg-white dark:bg-gray-800">
          <CardHeader>
            <CardTitle>Help & Support</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button variant="ghost" className="w-full justify-start">
              <HelpCircle className="h-4 w-4 mr-3" />
              Help Center
            </Button>
            
            <Button variant="ghost" className="w-full justify-start">
              <Info className="h-4 w-4 mr-3" />
              About The Racing Puzzle
            </Button>
            
            <Button variant="ghost" className="w-full justify-start">
              <Shield className="h-4 w-4 mr-3" />
              Privacy Policy
            </Button>
          </CardContent>
        </Card>

        {/* Sign Out */}
        <Card className="bg-white dark:bg-gray-800 border-loss-red border-opacity-20">
          <CardContent className="p-4">
            <Button
              variant="ghost"
              onClick={handleSignOut}
              className="w-full text-loss-red hover:bg-loss-red hover:text-white"
            >
              <LogOut className="h-4 w-4 mr-3" />
              Sign Out
            </Button>
          </CardContent>
        </Card>

        {/* App Version */}
        <div className="text-center text-xs text-gray-400 dark:text-gray-500">
          The Racing Puzzle v1.0.0
        </div>
      </main>
    </div>
  );
}
