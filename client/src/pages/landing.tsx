import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, Users, Trophy, Bell } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-green-50 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-16">
        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold text-gray-900 dark:text-white mb-6">
            Racing Insights Platform
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-8 max-w-3xl mx-auto">
            Transform your horse racing experience with advanced analytics, bet tracking, and league management. 
            Get data-driven insights to improve your racing predictions.
          </p>
          <Button 
            size="lg" 
            className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 text-lg"
            onClick={() => window.location.href = '/api/login'}
          >
            Sign in with Replit
          </Button>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
          <Card className="border-none shadow-lg">
            <CardHeader className="text-center">
              <TrendingUp className="h-12 w-12 text-blue-600 mx-auto mb-4" />
              <CardTitle>Performance Analytics</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Track your betting performance with detailed statistics across courses, jockeys, and trainers.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="border-none shadow-lg">
            <CardHeader className="text-center">
              <Users className="h-12 w-12 text-green-600 mx-auto mb-4" />
              <CardTitle>Private Leagues</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Create competitive leagues with friends and compare betting performance on leaderboards.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="border-none shadow-lg">
            <CardHeader className="text-center">
              <Trophy className="h-12 w-12 text-yellow-600 mx-auto mb-4" />
              <CardTitle>Horse Tracking</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Follow specific horses with personalized notes and get notifications about their races.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="border-none shadow-lg">
            <CardHeader className="text-center">
              <Bell className="h-12 w-12 text-purple-600 mx-auto mb-4" />
              <CardTitle>Live Updates</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Real-time race results and bet outcome tracking with instant notifications.
              </CardDescription>
            </CardContent>
          </Card>
        </div>

        {/* Betting Features */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 mb-16">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
              Comprehensive Bet Management
            </h2>
            <p className="text-gray-600 dark:text-gray-300">
              Record and analyze all your betting activity with advanced tracking features
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-6">
            <div className="text-center">
              <Badge variant="secondary" className="mb-2">Win Bets</Badge>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                Track straight win bets with automatic payout calculations
              </p>
            </div>
            <div className="text-center">
              <Badge variant="secondary" className="mb-2">Each-Way Betting</Badge>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                Support for place betting with separate win/place tracking
              </p>
            </div>
            <div className="text-center">
              <Badge variant="secondary" className="mb-2">Statistical Analysis</Badge>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                Distinguish between monetary outcomes and statistical performance
              </p>
            </div>
          </div>
        </div>

        {/* CTA Section */}
        <div className="text-center">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
            Ready to improve your racing insights?
          </h2>
          <p className="text-gray-600 dark:text-gray-300 mb-6">
            Join the platform and start tracking your racing performance today
          </p>
          <Button 
            size="lg" 
            className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 text-lg"
            onClick={() => window.location.href = '/api/login'}
          >
            Get Started Now
          </Button>
        </div>
      </div>
    </div>
  );
}