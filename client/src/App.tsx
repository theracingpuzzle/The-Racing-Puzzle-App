import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BottomNav } from "@/components/bottom-nav";
import { AuthHeader } from "@/components/auth-header";
import { GlobalShortlistIndicator } from "@/components/global-shortlist-indicator";
// import { useAuth } from "@/lib/auth"; // Temporarily disabled for direct access
import SupportAgent from "@/components/support-agent"; // ADD THIS IMPORT
import Racing from "@/pages/racing";
import RaceSchedule from "@/pages/race-schedule";
import Tracker from "@/pages/tracker";
import Stats from "@/pages/stats";
import Leagues from "@/pages/leagues";
import Profile from "@/pages/profile";
import Subscriptions from "@/pages/subscriptions";
import BetRecord from "@/pages/bet-record";
import Admin from "@/pages/admin";
import Login from "@/pages/login";
import Register from "@/pages/register";
import NotFound from "@/pages/not-found";

function Router() {
  const [location] = useLocation();
  // Remove authentication requirement - direct access to racing page
  return (
    <div className="min-h-screen bg-background">
      <AuthHeader />
      <Switch>
        <Route path="/" component={Racing} />
        <Route path="/racing" component={Racing} />
        <Route path="/schedule" component={RaceSchedule} />
        <Route path="/tracker" component={Tracker} />
        <Route path="/stats" component={Stats} />
        <Route path="/leagues" component={Leagues} />
        <Route path="/subscriptions" component={Subscriptions} />
        <Route path="/bet-record" component={BetRecord} />
        <Route path="/profile" component={Profile} />
        <Route path="/admin" component={Admin} />
        <Route path="/login" component={Login} />
        <Route path="/register" component={Register} />
        <Route component={NotFound} />
      </Switch>
      <BottomNav />
      <GlobalShortlistIndicator />
      <SupportAgent />
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;