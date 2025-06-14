import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BottomNav } from "@/components/bottom-nav";
import { AuthHeader } from "@/components/auth-header";
import { useAuth } from "@/lib/auth";
import SupportAgent from "@/components/support-agent"; // ADD THIS IMPORT
import Racing from "@/pages/racing";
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
  const { user, isAuthenticated, isLoading } = useAuth();

  // Show loading spinner while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Show bottom nav only when user is logged in
  const showBottomNav = isAuthenticated;

  return (
    <div className="min-h-screen bg-background">
      {isAuthenticated && <AuthHeader />}
      <Switch>
        {isAuthenticated ? (
          <>
            <Route path="/" component={Racing} />
            <Route path="/racing" component={Racing} />
            <Route path="/tracker" component={Tracker} />
            <Route path="/stats" component={Stats} />
            <Route path="/leagues" component={Leagues} />
            <Route path="/subscriptions" component={Subscriptions} />
            <Route path="/bet-record" component={BetRecord} />
            <Route path="/profile" component={Profile} />
            <Route path="/admin" component={Admin} />
          </>
        ) : (
          <>
            <Route path="/" component={Login} />
            <Route path="/login" component={Login} />
            <Route path="/register" component={Register} />
          </>
        )}
        <Route component={NotFound} />
      </Switch>
      {showBottomNav && <BottomNav />}

      {/* ADD SUPPORT AGENT HERE - only show when authenticated */}
      {isAuthenticated && <SupportAgent />}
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