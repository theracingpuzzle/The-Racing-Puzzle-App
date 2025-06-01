import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LogOut, Settings, ToggleLeft, ToggleRight } from "lucide-react";

export function AuthHeader() {
  const { user, logout, authEnabled } = useAuth();

  if (!authEnabled) {
    return (
      <div className="bg-amber-50 dark:bg-amber-900/20 border-b border-amber-200 dark:border-amber-800 px-4 py-2">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center space-x-2">
            <Badge variant="outline" className="bg-amber-100 text-amber-800 border-amber-300">
              Preview Mode
            </Badge>
            <span className="text-sm text-amber-700 dark:text-amber-300">
              Authentication is disabled - showing demo data
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              window.location.reload();
            }}
            className="text-xs text-amber-600 border-amber-300 hover:bg-amber-100"
          >
            <Settings className="h-3 w-3 mr-1" />
            Enable Auth
          </Button>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3">
      <div className="flex items-center justify-between max-w-7xl mx-auto">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-racing-blue text-white rounded-full flex items-center justify-center text-sm font-medium">
            {user.initials}
          </div>
          <div>
            <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
              {user.username}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              {user.email}
            </div>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <Badge variant="outline" className="bg-green-100 text-green-800 border-green-300">
            Authenticated
          </Badge>
          <Button
            variant="ghost"
            size="sm"
            onClick={logout}
            className="text-gray-500 hover:text-gray-700"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}