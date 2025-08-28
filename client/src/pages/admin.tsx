import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, RefreshCw, Calendar, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

export default function Admin() {
  const { toast } = useToast();
  const [lastFetchTime, setLastFetchTime] = useState<string | null>(null);

  // Check scheduler status - handle auth errors gracefully
  const { data: schedulerStatus, isLoading: statusLoading } = useQuery<{
    status: string;
    message: string;
    nextFetch?: string;
  }>({
    queryKey: ["/api/racing-data/status"],
    refetchInterval: 30000, // Refresh every 30 seconds
    retry: false, // Don't retry on auth errors
  });

  // Manual fetch mutation
  const fetchDataMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/racing-data/fetch");
      return await response.json();
    },
    onSuccess: (data: { success?: boolean; message?: string }) => {
      setLastFetchTime(new Date().toLocaleString());
      toast({
        title: "Racing Data Updated",
        description: data.message || "Racing data has been fetched successfully",
      });
      // Invalidate today's races to refresh the racing page
      queryClient.invalidateQueries({ queryKey: ["/api/races/today"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Fetch Failed",
        description: error.message || "Failed to fetch racing data",
        variant: "destructive",
      });
    },
  });

  const handleManualFetch = () => {
    fetchDataMutation.mutate();
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
          Admin Dashboard
        </h1>
        <Badge variant="outline" className="text-sm">
          Racing Data Management
        </Badge>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Scheduler Status Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Daily Scheduler Status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {statusLoading ? (
              <div className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Checking status...</span>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <Badge 
                    variant={schedulerStatus?.status === "active" ? "default" : "destructive"}
                  >
                    {schedulerStatus?.status === "active" ? "Active" : "Inactive"}
                  </Badge>
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    {schedulerStatus?.message}
                  </span>
                </div>
                
                {schedulerStatus?.nextFetch && (
                  <div className="flex items-center gap-2 text-sm">
                    <Calendar className="h-4 w-4" />
                    <span>Next automated fetch: Daily at 6:00 AM</span>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Manual Fetch Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <RefreshCw className="h-5 w-5" />
              Manual Data Fetch
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Fetch today's racing data from Racing Post immediately
            </p>
            
            <Button
              onClick={handleManualFetch}
              disabled={fetchDataMutation.isPending}
              className="w-full bg-racing-blue hover:bg-blue-700"
            >
              {fetchDataMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Fetching Racing Data...
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Fetch Today's Racing Data
                </>
              )}
            </Button>

            {lastFetchTime && (
              <div className="text-sm text-green-600 dark:text-green-400">
                Last manual fetch: {lastFetchTime}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Information Card */}
      <Card>
        <CardHeader>
          <CardTitle>Racing Data System</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <h4 className="font-semibold mb-2">Automated Schedule</h4>
              <ul className="text-sm space-y-1 text-gray-600 dark:text-gray-400">
                <li>• Daily fetch at 6:00 AM</li>
                <li>• Automatic import to database</li>
                <li>• Updates Today's Racecards page</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-2">Data Sources</h4>
              <ul className="text-sm space-y-1 text-gray-600 dark:text-gray-400">
                <li>• Racing Post website</li>
                <li>• Live course information</li>
                <li>• Current runner details</li>
                <li>• Going conditions</li>
              </ul>
            </div>
          </div>
          
          <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            <p className="text-sm text-blue-800 dark:text-blue-200">
              <strong>Note:</strong> Manual fetch will immediately update the "Today's Racecards" 
              page with current Racing Post data. Use this to get fresh data outside of the 
              scheduled 6:00 AM automatic fetch.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}