import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BottomNav } from "@/components/bottom-nav";
import { AuthHeader } from "@/components/auth-header";
import { AuthProvider, withAuth, useAuth } from "@/lib/auth";
import Racing from "@/pages/racing";
import Tracker from "@/pages/tracker";
import Stats from "@/pages/stats";
import Leagues from "@/pages/leagues";
import Profile from "@/pages/profile";
import Subscriptions from "@/pages/subscriptions";
import BetRecord from "@/pages/bet-record";
import Auth from "@/pages/auth";
import NotFound from "@/pages/not-found";

// Protect routes with authentication
const ProtectedRacing = withAuth(Racing);
const ProtectedTracker = withAuth(Tracker);
const ProtectedStats = withAuth(Stats);
const ProtectedLeagues = withAuth(Leagues);
const ProtectedProfile = withAuth(Profile);
const ProtectedSubscriptions = withAuth(Subscriptions);
const ProtectedBetRecord = withAuth(BetRecord);

function Router() {
  const [location] = useLocation();
  const { user, authEnabled } = useAuth();
  
  // Show bottom nav only when user is logged in and not on auth page
  const showBottomNav = user && location !== "/auth";
  
  return (
    <div className="min-h-screen bg-background">
      <AuthHeader />
      <Switch>
        <Route path="/auth" component={Auth} />
        <Route path="/racing" component={ProtectedRacing} />
        <Route path="/" component={ProtectedRacing} />
        <Route path="/tracker" component={ProtectedTracker} />
        <Route path="/stats" component={ProtectedStats} />
        <Route path="/leagues" component={ProtectedLeagues} />
        <Route path="/subscriptions" component={ProtectedSubscriptions} />
        <Route path="/bet-record" component={ProtectedBetRecord} />
        <Route path="/profile" component={ProtectedProfile} />
        <Route component={NotFound} />
      </Switch>
      {showBottomNav && <BottomNav />}
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
