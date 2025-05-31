import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BottomNav } from "@/components/bottom-nav";
import { AuthProvider, withAuth } from "@/lib/auth";
import Racing from "@/pages/racing";
import Tracker from "@/pages/tracker";
import Stats from "@/pages/stats";
import Leagues from "@/pages/leagues";
import Profile from "@/pages/profile";
import Auth from "@/pages/auth";
import NotFound from "@/pages/not-found";

// Protect routes with authentication
const ProtectedRacing = withAuth(Racing);
const ProtectedTracker = withAuth(Tracker);
const ProtectedStats = withAuth(Stats);
const ProtectedLeagues = withAuth(Leagues);
const ProtectedProfile = withAuth(Profile);

function Router() {
  return (
    <div className="min-h-screen bg-background">
      <Switch>
        <Route path="/auth" component={Auth} />
        <Route path="/" component={ProtectedRacing} />
        <Route path="/tracker" component={ProtectedTracker} />
        <Route path="/stats" component={ProtectedStats} />
        <Route path="/leagues" component={ProtectedLeagues} />
        <Route path="/profile" component={ProtectedProfile} />
        <Route component={NotFound} />
      </Switch>
      <BottomNav />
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
