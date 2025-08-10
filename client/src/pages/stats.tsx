import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { 
  TrendingUp, 
  TrendingDown, 
  Target, 
  Trophy, 
  Calendar,
  MapPin,
  Star,
  DollarSign,
  BarChart3,
  PieChart,
  Activity,
  Award,
  Users,
  Clock,
  Filter,
  Download,
  Eye,
  Zap
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { PendingBetsNotification } from "@/components/pending-bets-notification";
import { formatCurrency, formatPercentage } from "@/lib/utils";

interface UserStats {
  totalBets: number;
  wins: number;
  losses: number;
  pending: number;
  totalProfit: number;
  totalStaked: number;
  winRate: number;
  totalReturns: number;
  roi: number;
  averageOdds: number;
  biggestWin: number;
  biggestLoss: number;
  currentStreak: { type: "winning" | "losing"; count: number };
  activeDays: number;
}

interface CategoryStats {
  category: string;
  bets: number;
  wins: number;
  losses: number;
  profit: number;
  staked: number;
  winRate: number;
  roi: number;
}

interface MonthlyStats {
  month: string;
  profit: number;
  bets: number;
  strikeRate: number;
}

interface ConnectionStats {
  name: string;
  bets: number;
  wins: number;
  profit: number;
  roi: number;
  strikeRate: number;
}

const StatCard = ({ title, value, subtitle, trend, icon: Icon, color = "blue" }) => {
  const colorClasses = {
    blue: "from-blue-500 to-blue-600",
    green: "from-green-500 to-green-600", 
    red: "from-red-500 to-red-600",
    purple: "from-purple-500 to-purple-600",
    orange: "from-orange-500 to-orange-600",
    yellow: "from-yellow-500 to-yellow-600"
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-200 dark:border-gray-700 shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden">
      <div className={`bg-gradient-to-r ${colorClasses[color]} p-4`}>
        <div className="flex items-center justify-between text-white">
          <div>
            <h3 className="text-sm font-medium opacity-90">{title}</h3>
            <p className="text-2xl font-bold">{value}</p>
            {subtitle && <p className="text-xs opacity-75 mt-1">{subtitle}</p>}
          </div>
          <Icon className="h-8 w-8 opacity-80" />
        </div>
      </div>
      {trend && (
        <div className="p-3 bg-slate-50 dark:bg-gray-700">
          <div className={`flex items-center text-sm ${trend > 0 ? 'text-green-600' : 'text-red-600'}`}>
            {trend > 0 ? <TrendingUp className="h-4 w-4 mr-1" /> : <TrendingDown className="h-4 w-4 mr-1" />}
            {Math.abs(trend)}% vs last month
          </div>
        </div>
      )}
    </div>
  );
};

const PerformanceTable = ({ title, data, columns, icon: Icon }) => {
  if (!data || data.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-200 dark:border-gray-700 shadow-lg p-6">
        <div className="text-center py-8">
          <Icon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500 dark:text-gray-400">No data available</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-200 dark:border-gray-700 shadow-lg">
      <div className="p-6 border-b border-slate-200 dark:border-gray-700">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
            <Icon className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-gray-100">{title}</h3>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50 dark:bg-gray-700">
            <tr>
              {columns.map((col, index) => (
                <th key={index} className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-gray-400 uppercase tracking-wider">
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-gray-700">
            {data.slice(0, 5).map((row, index) => (
              <tr key={index} className="hover:bg-slate-50 dark:hover:bg-gray-700 transition-colors">
                {columns.map((col, colIndex) => (
                  <td key={colIndex} className="px-6 py-4 whitespace-nowrap">
                    {col.render ? col.render(row[col.key], row) : (
                      <span className={`text-sm ${col.key === 'profit' ? (row[col.key] > 0 ? 'text-green-600 font-semibold' : 'text-red-600 font-semibold') : 'text-slate-900 dark:text-gray-100'}`}>
                        {col.key === 'profit' && row[col.key] > 0 ? '+' : ''}
                        {typeof row[col.key] === 'number' && col.key !== 'bets' && col.key !== 'wins' ? `${row[col.key].toFixed(1)}${col.suffix || ''}` : row[col.key]}
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const MonthlyChart = ({ data }) => {
  if (!data || data.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-200 dark:border-gray-700 shadow-lg p-6">
        <div className="text-center py-8">
          <BarChart3 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500 dark:text-gray-400">No monthly data available</p>
        </div>
      </div>
    );
  }

  const maxProfit = Math.max(...data.map(d => d.profit));
  const minProfit = Math.min(...data.map(d => d.profit));
  const range = maxProfit - minProfit;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-200 dark:border-gray-700 shadow-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-green-100 dark:bg-green-900 rounded-lg">
            <BarChart3 className="h-5 w-5 text-green-600 dark:text-green-400" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-gray-100">Monthly Performance</h3>
        </div>
        <div className="flex space-x-2">
          <span className="px-3 py-1 bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300 rounded-full text-xs font-medium">Profit</span>
          <span className="px-3 py-1 bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300 rounded-full text-xs font-medium">Strike Rate</span>
        </div>
      </div>

      <div className="flex items-end justify-between h-64 space-x-4">
        {data.map((month, index) => {
          const height = range > 0 ? Math.max(((month.profit - minProfit) / range) * 200, 20) : 100;
          const isProfit = month.profit > 0;

          return (
            <div key={index} className="flex-1 flex flex-col items-center">
              <div className="flex flex-col items-center mb-2 space-y-1">
                <span className="text-xs font-medium text-slate-600 dark:text-gray-400">{month.strikeRate}%</span>
                <span className={`text-sm font-bold ${isProfit ? 'text-green-600' : 'text-red-600'}`}>
                  £{Math.abs(month.profit).toFixed(0)}
                </span>
              </div>
              <div 
                className={`w-full rounded-t-lg transition-all duration-500 ${
                  isProfit ? 'bg-gradient-to-t from-green-500 to-green-400' : 'bg-gradient-to-t from-red-500 to-red-400'
                }`}
                style={{ height: `${height}px` }}
              />
              <div className="mt-2 text-center">
                <div className="text-xs font-medium text-slate-900 dark:text-gray-100">{month.month}</div>
                <div className="text-xs text-slate-500 dark:text-gray-400">{month.bets} bets</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// Demo data for development and testing
const demoUserStats: UserStats = {
  totalBets: 247,
  wins: 86,
  losses: 161,
  pending: 3,
  totalProfit: 421.30,
  totalStaked: 2470.00,
  winRate: 34.8,
  totalReturns: 2891.30,
  roi: 17.1,
  averageOdds: 4.2,
  biggestWin: 180.50,
  biggestLoss: -45.00,
  currentStreak: { type: "losing", count: 3 },
  activeDays: 89
};

const demoMonthlyStats: MonthlyStats[] = [
  { month: "Jan", profit: 45.20, bets: 32, strikeRate: 31.3 },
  { month: "Feb", profit: -23.50, bets: 28, strikeRate: 28.6 },
  { month: "Mar", profit: 89.60, bets: 41, strikeRate: 39.0 },
  { month: "Apr", profit: 134.80, bets: 38, strikeRate: 42.1 },
  { month: "May", profit: 67.40, bets: 35, strikeRate: 37.1 },
  { month: "Jun", profit: 107.80, bets: 43, strikeRate: 41.9 }
];

const demoJockeyStats: ConnectionStats[] = [
  { name: "R. Moore", bets: 18, wins: 8, profit: 89.40, roi: 24.8, strikeRate: 44.4 },
  { name: "W. Buick", bets: 15, wins: 6, profit: 67.20, roi: 22.4, strikeRate: 40.0 },
  { name: "T. Marquand", bets: 12, wins: 4, profit: 34.50, roi: 19.2, strikeRate: 33.3 },
  { name: "H. Doyle", bets: 14, wins: 3, profit: -12.30, roi: -8.8, strikeRate: 21.4 },
  { name: "J. Spencer", bets: 9, wins: 5, profit: 45.60, roi: 25.3, strikeRate: 55.6 },
  { name: "J. Crowley", bets: 11, wins: 2, profit: -18.40, roi: -16.7, strikeRate: 18.2 },
  { name: "L. Dettori", bets: 8, wins: 4, profit: 23.80, roi: 14.9, strikeRate: 50.0 }
];

const demoTrainerStats: ConnectionStats[] = [
  { name: "C. Appleby", bets: 22, wins: 9, profit: 98.70, roi: 22.4, strikeRate: 40.9 },
  { name: "J. Gosden", bets: 19, wins: 7, profit: 56.80, roi: 14.9, strikeRate: 36.8 },
  { name: "A. Balding", bets: 16, wins: 8, profit: 78.40, roi: 24.5, strikeRate: 50.0 },
  { name: "M. Johnston", bets: 13, wins: 3, profit: -18.90, roi: -14.5, strikeRate: 23.1 },
  { name: "W. Haggas", bets: 11, wins: 6, profit: 43.20, roi: 19.6, strikeRate: 54.5 },
  { name: "J. Fanshawe", bets: 10, wins: 2, profit: -22.10, roi: -22.1, strikeRate: 20.0 },
  { name: "R. Hannon", bets: 14, wins: 5, profit: 12.30, roi: 8.8, strikeRate: 35.7 }
];

const demoCourseStats: ConnectionStats[] = [
  { name: "Newmarket", bets: 34, wins: 14, profit: 127.80, roi: 18.8, strikeRate: 41.2 },
  { name: "York", bets: 28, wins: 11, profit: 89.40, roi: 15.9, strikeRate: 39.3 },
  { name: "Ascot", bets: 25, wins: 8, profit: 67.20, roi: 13.4, strikeRate: 32.0 },
  { name: "Goodwood", bets: 22, wins: 12, profit: 98.60, roi: 22.4, strikeRate: 54.5 },
  { name: "Doncaster", bets: 18, wins: 5, profit: -23.40, roi: -6.5, strikeRate: 27.8 },
  { name: "Chester", bets: 15, wins: 6, profit: 34.20, roi: 11.4, strikeRate: 40.0 },
  { name: "Sandown", bets: 12, wins: 3, profit: -15.60, roi: -13.0, strikeRate: 25.0 }
];

const demoCategoryStats: CategoryStats[] = [
  { category: "Newmarket", bets: 34, wins: 14, losses: 20, profit: 127.80, staked: 680.00, winRate: 41.2, roi: 18.8 },
  { category: "York", bets: 28, wins: 11, losses: 17, profit: 89.40, staked: 560.00, winRate: 39.3, roi: 15.9 },
  { category: "Ascot", bets: 25, wins: 8, losses: 17, profit: 67.20, staked: 500.00, winRate: 32.0, roi: 13.4 },
  { category: "Goodwood", bets: 22, wins: 12, losses: 10, profit: 98.60, staked: 440.00, winRate: 54.5, roi: 22.4 },
  { category: "Doncaster", bets: 18, wins: 5, losses: 13, profit: -23.40, staked: 360.00, winRate: 27.8, roi: -6.5 }
];

export default function Stats() {
  const [timeFilter, setTimeFilter] = useState("6m");
  const [selectedTab, setSelectedTab] = useState("overview");
  const [selectedCategory, setSelectedCategory] = useState("course");
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const isDemoMode = user?.username === "test";
  const currentUserId = user?.id || 1;

  // Fetch user statistics
  const { data: userStats, isLoading: statsLoading } = useQuery<UserStats>({
    queryKey: ["/api/stats", currentUserId, timeFilter, isDemoMode],
    queryFn: async () => {
      if (isDemoMode) {
        // Simulate API delay for demo
        await new Promise(resolve => setTimeout(resolve, 500));
        return demoUserStats;
      }
      const response = await fetch(`/api/stats/${currentUserId}?period=${timeFilter}`);
      if (!response.ok) throw new Error('Failed to fetch stats');
      return response.json();
    },
    enabled: isDemoMode || !!currentUserId,
    staleTime: isDemoMode ? Infinity : 5 * 60 * 1000, // Demo data never goes stale
  });

  // Fetch monthly statistics
  const { data: monthlyStats, isLoading: monthlyLoading } = useQuery<MonthlyStats[]>({
    queryKey: ["/api/stats/monthly", currentUserId, timeFilter, isDemoMode],
    queryFn: async () => {
      if (isDemoMode) {
        await new Promise(resolve => setTimeout(resolve, 300));
        return demoMonthlyStats;
      }
      const response = await fetch(`/api/stats/${currentUserId}/monthly?period=${timeFilter}`);
      if (!response.ok) throw new Error('Failed to fetch monthly stats');
      return response.json();
    },
    enabled: isDemoMode || !!currentUserId,
    staleTime: isDemoMode ? Infinity : 5 * 60 * 1000,
  });

  // Fetch category statistics
  const { data: categoryStats, isLoading: categoryLoading } = useQuery<CategoryStats[]>({
    queryKey: ["/api/stats", currentUserId, selectedCategory, isDemoMode],
    queryFn: async () => {
      if (isDemoMode) {
        await new Promise(resolve => setTimeout(resolve, 200));
        return demoCategoryStats;
      }
      const response = await fetch(`/api/stats/${currentUserId}/${selectedCategory}`);
      if (!response.ok) throw new Error('Failed to fetch category stats');
      return response.json();
    },
    enabled: isDemoMode || !!currentUserId,
    staleTime: isDemoMode ? Infinity : 5 * 60 * 1000,
  });

  // Fetch jockey statistics
  const { data: jockeyStats, isLoading: jockeyLoading } = useQuery<ConnectionStats[]>({
    queryKey: ["/api/stats/jockeys", currentUserId, isDemoMode],
    queryFn: async () => {
      if (isDemoMode) {
        await new Promise(resolve => setTimeout(resolve, 250));
        return demoJockeyStats;
      }
      const response = await fetch(`/api/stats/${currentUserId}/jockeys`);
      if (!response.ok) throw new Error('Failed to fetch jockey stats');
      const data = await response.json();
      // Transform API data to match interface: map 'category' to 'name' and calculate strikeRate
      return data.map((item: any) => ({
        name: item.category,
        bets: item.bets,
        wins: item.wins,
        profit: item.profit,
        roi: item.roi,
        strikeRate: item.winRate || 0
      })).sort((a, b) => b.profit - a.profit); // Sort by profit descending
    },
    enabled: isDemoMode || !!currentUserId,
    staleTime: isDemoMode ? Infinity : 5 * 60 * 1000,
  });

  // Fetch trainer statistics
  const { data: trainerStats, isLoading: trainerLoading } = useQuery<ConnectionStats[]>({
    queryKey: ["/api/stats/trainers", currentUserId, isDemoMode],
    queryFn: async () => {
      if (isDemoMode) {
        await new Promise(resolve => setTimeout(resolve, 200));
        return demoTrainerStats;
      }
      const response = await fetch(`/api/stats/${currentUserId}/trainers`);
      if (!response.ok) throw new Error('Failed to fetch trainer stats');
      const data = await response.json();
      // Transform API data to match interface: map 'category' to 'name' and calculate strikeRate
      return data.map((item: any) => ({
        name: item.category,
        bets: item.bets,
        wins: item.wins,
        profit: item.profit,
        roi: item.roi,
        strikeRate: item.winRate || 0
      })).sort((a, b) => b.profit - a.profit); // Sort by profit descending
    },
    enabled: isDemoMode || !!currentUserId,
    staleTime: isDemoMode ? Infinity : 5 * 60 * 1000,
  });

  // Fetch course statistics
  const { data: courseStats, isLoading: courseLoading } = useQuery<ConnectionStats[]>({
    queryKey: ["/api/stats/courses", currentUserId, isDemoMode],
    queryFn: async () => {
      if (isDemoMode) {
        await new Promise(resolve => setTimeout(resolve, 300));
        return demoCourseStats;
      }
      const response = await fetch(`/api/stats/${currentUserId}/courses`);
      if (!response.ok) throw new Error('Failed to fetch course stats');
      const data = await response.json();
      // Transform API data to match interface: map 'category' to 'name' and calculate strikeRate
      return data.map((item: any) => ({
        name: item.category,
        bets: item.bets,
        wins: item.wins,
        profit: item.profit,
        roi: item.roi,
        strikeRate: item.winRate || 0
      })).sort((a, b) => b.profit - a.profit); // Sort by profit descending
    },
    enabled: isDemoMode || !!currentUserId,
    staleTime: isDemoMode ? Infinity : 5 * 60 * 1000,
  });

  const { data: distanceStats, isLoading: distanceLoading } = useQuery<ConnectionStats[]>({
    queryKey: ["/api/stats/distances", currentUserId, isDemoMode],
    queryFn: async () => {
      if (isDemoMode) {
        await new Promise(resolve => setTimeout(resolve, 200));
        return [
          { name: "5f", bets: 8, wins: 3, profit: 12.50, roi: 15.6, strikeRate: 37.5 },
          { name: "6f", bets: 12, wins: 2, profit: -4.75, roi: -9.6, strikeRate: 16.7 },
          { name: "7f", bets: 6, wins: 2, profit: 8.25, roi: 22.9, strikeRate: 33.3 },
          { name: "1m", bets: 15, wins: 4, profit: -2.80, roi: -3.7, strikeRate: 26.7 }
        ];
      }
      const response = await fetch(`/api/stats/${currentUserId}/distances`);
      if (!response.ok) throw new Error('Failed to fetch distance stats');
      const data = await response.json();
      return data.map((item: any) => ({
        name: item.category,
        bets: item.bets,
        wins: item.wins,
        profit: item.profit,
        roi: item.roi,
        strikeRate: item.winRate || 0
      })).sort((a, b) => b.profit - a.profit);
    },
    enabled: isDemoMode || !!currentUserId,
    staleTime: isDemoMode ? Infinity : 5 * 60 * 1000,
  });

  const { data: groundStats, isLoading: groundLoading } = useQuery<ConnectionStats[]>({
    queryKey: ["/api/stats/ground", currentUserId, isDemoMode],
    queryFn: async () => {
      if (isDemoMode) {
        await new Promise(resolve => setTimeout(resolve, 250));
        return [
          { name: "Good", bets: 25, wins: 8, profit: 18.45, roi: 12.3, strikeRate: 32.0 },
          { name: "Good to Firm", bets: 10, wins: 2, profit: -8.50, roi: -17.0, strikeRate: 20.0 },
          { name: "Soft", bets: 6, wins: 1, profit: -2.25, roi: -9.4, strikeRate: 16.7 }
        ];
      }
      const response = await fetch(`/api/stats/${currentUserId}/ground`);
      if (!response.ok) throw new Error('Failed to fetch ground stats');
      const data = await response.json();
      return data.map((item: any) => ({
        name: item.category,
        bets: item.bets,
        wins: item.wins,
        profit: item.profit,
        roi: item.roi,
        strikeRate: item.winRate || 0
      })).sort((a, b) => b.profit - a.profit);
    },
    enabled: isDemoMode || !!currentUserId,
    staleTime: isDemoMode ? Infinity : 5 * 60 * 1000,
  });

  const tabs = [
    { id: "overview", name: "Overview", icon: BarChart3 },
    { id: "connections", name: "Connections", icon: Users },
    { id: "courses", name: "Courses", icon: MapPin },
    { id: "conditions", name: "Conditions", icon: Target },
    { id: "analysis", name: "Analysis", icon: Target }
  ];

  const connectionColumns = [
    { key: 'name', header: 'Name' },
    { key: 'bets', header: 'Bets' },
    { key: 'wins', header: 'Wins' },
    { key: 'strikeRate', header: 'Strike Rate', suffix: '%' },
    { key: 'profit', header: 'Profit', render: (value) => (
      <span className={`font-semibold ${value > 0 ? 'text-green-600' : 'text-red-600'}`}>
        {value > 0 ? '+' : ''}£{Math.abs(value).toFixed(2)}
      </span>
    )},
    { key: 'roi', header: 'ROI', suffix: '%' }
  ];

  if ((statsLoading && !isDemoMode) || (isDemoMode && statsLoading)) {
    return (
      <div className="pb-20">
        <div className="p-4 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))}
          </div>
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-gray-900 pb-20">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-slate-200 dark:border-gray-700">
        <div className="px-4 sm:px-6 py-4">
          {/* Mobile-optimized layout */}
          <div className="flex flex-col space-y-3 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
            <div className="flex-1 min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-gray-100 truncate">
                {isDemoMode ? "Demo Racing Stats" : "Your Racing Stats"}
              </h1>
              <p className="text-slate-600 dark:text-gray-400 text-sm sm:text-base mt-1 hidden sm:block">
                {isDemoMode ? "Sample performance analytics and insights" : "Personal performance analytics and insights"}
              </p>
            </div>
            
            {/* Controls row - mobile responsive */}
            <div className="flex items-center justify-between sm:justify-end space-x-2 sm:space-x-3">
              {isDemoMode && (
                <Badge variant="outline" className="text-blue-600 border-blue-300 text-xs hidden sm:inline-flex">
                  Demo Mode (Test User)
                </Badge>
              )}
              
              <select 
                value={timeFilter}
                onChange={(e) => setTimeFilter(e.target.value)}
                className="px-2 py-1.5 sm:px-4 sm:py-2 border border-slate-300 dark:border-gray-600 rounded-lg text-xs sm:text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 min-w-0 flex-1 sm:flex-none"
              >
                <option value="1m">Last 30 Days</option>
                <option value="3m">Last 3 Months</option>
                <option value="6m">Last 6 Months</option>
                <option value="1y">Last Year</option>
                <option value="all">All Time</option>
              </select>
              
              <button className="px-2 py-1.5 sm:px-4 sm:py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-1 sm:space-x-2 text-xs sm:text-sm whitespace-nowrap">
                <Download className="h-3 w-3 sm:h-4 sm:w-4" />
                <span className="hidden sm:inline">Export</span>
              </button>
            </div>
          </div>

          {/* Demo mode badge for mobile */}
          {isDemoMode && (
            <div className="mt-2 sm:hidden">
              <Badge variant="outline" className="text-blue-600 border-blue-300 text-xs">
                Demo Mode (Test User)
              </Badge>
            </div>
          )}
        </div>
      </div>

      {/* Pending Bets Notification - only show when not in demo mode */}
      {!isDemoMode && (
        <div className="px-4 sm:px-6 py-4">
          <PendingBetsNotification />
        </div>
      )}

      {/* Tab Navigation */}
      <div className="bg-white dark:bg-gray-800 border-b border-slate-200 dark:border-gray-700">
        <div className="px-4 sm:px-6">
          <nav className="flex space-x-6 overflow-x-auto scrollbar-hide">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSelectedTab(tab.id)}
                className={`py-4 px-2 border-b-2 font-medium text-sm transition-colors whitespace-nowrap flex-shrink-0 ${
                  selectedTab === tab.id
                    ? "border-blue-500 text-blue-600"
                    : "border-transparent text-slate-500 dark:text-gray-400 hover:text-slate-700 dark:hover:text-gray-300 hover:border-slate-300 dark:hover:border-gray-600"
                }`}
              >
                <div className="flex items-center space-x-2">
                  <tab.icon className="h-4 w-4" />
                  <span>{tab.name}</span>
                </div>
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Content */}
      <div className="px-4 sm:px-6 py-6">
        {selectedTab === "overview" && (
          <div className="space-y-6">
            {/* Key Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard
                title="Total Profit"
                value={formatCurrency(userStats?.totalProfit || 0)}
                subtitle={`${userStats?.totalBets || 0} bets • ${userStats?.activeDays || 0} days`}
                trend={12.3}
                icon={DollarSign}
                color="green"
              />
              <StatCard
                title="Strike Rate"
                value={formatPercentage(userStats?.winRate || 0)}
                subtitle={`${userStats?.wins || 0} winners`}
                trend={-2.1}
                icon={Target}
                color="blue"
              />
              <StatCard
                title="ROI"
                value={formatPercentage(userStats?.roi || 0)}
                subtitle={formatCurrency(userStats?.totalReturns || 0) + " returns"}
                trend={8.7}
                icon={TrendingUp}
                color="purple"
              />
              {/* Current Streak - Custom Design */}
              <div className={`rounded-2xl border border-slate-200 dark:border-gray-700 shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden ${
                userStats?.currentStreak?.type === "winning" ? "bg-green-500" : 
                userStats?.currentStreak?.type === "losing" ? "bg-red-500" : "bg-gray-500"
              }`}>
                <div className="p-4">
                  <div className="flex items-center justify-between text-white">
                    <div>
                      <h3 className="text-sm font-medium opacity-90">Current Streak</h3>
                      <p className="text-2xl font-bold">
                        {userStats?.currentStreak?.count || 0} {
                          userStats?.currentStreak?.count === 0 ? "pending" :
                          userStats?.currentStreak?.type === "winning" ? "" :
                          userStats?.currentStreak?.type === "losing" ? "" : "pending"
                        }
                      </p>
                      <p className="text-xs opacity-75 mt-1">
                        {userStats?.currentStreak?.type === "winning" ? "Winning streak" : 
                         userStats?.currentStreak?.type === "losing" ? "Losing streak" : "No active streak"}
                      </p>
                    </div>
                    <Zap className="h-8 w-8 opacity-80" />
                  </div>
                </div>
              </div>
            </div>

            {/* Monthly Performance Chart */}
            <MonthlyChart data={monthlyStats} />

            {/* Quick Insights */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-200 dark:border-gray-700 shadow-lg p-6">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="p-2 bg-yellow-100 dark:bg-yellow-900 rounded-lg">
                    <Award className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-gray-100">Best Performers</h3>
                </div>
                <div className="space-y-4">
                  {jockeyStats && jockeyStats[0] && (
                    <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                      <div>
                        <p className="font-medium text-green-900 dark:text-green-100">Best Jockey</p>
                        <p className="text-sm text-green-700 dark:text-green-300">{jockeyStats[0].name} • {jockeyStats[0].strikeRate}% SR</p>
                      </div>
                      <span className={`font-bold ${jockeyStats[0].profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {jockeyStats[0].profit >= 0 ? '+' : ''}{formatCurrency(jockeyStats[0].profit)}
                      </span>
                    </div>
                  )}
                  {courseStats && courseStats[0] && (
                    <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                      <div>
                        <p className="font-medium text-blue-900 dark:text-blue-100">Best Course</p>
                        <p className="text-sm text-blue-700 dark:text-blue-300">{courseStats[0].name} • {courseStats[0].strikeRate}% SR</p>
                      </div>
                      <span className={`font-bold ${courseStats[0].profit >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
                        {courseStats[0].profit >= 0 ? '+' : ''}{formatCurrency(courseStats[0].profit)}
                      </span>
                    </div>
                  )}
                  {trainerStats && trainerStats[0] && (
                    <div className="flex items-center justify-between p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                      <div>
                        <p className="font-medium text-purple-900 dark:text-purple-100">Best Trainer</p>
                        <p className="text-sm text-purple-700 dark:text-purple-300">{trainerStats[0].name} • {trainerStats[0].strikeRate}% SR</p>
                      </div>
                      <span className={`font-bold ${trainerStats[0].profit >= 0 ? 'text-purple-600' : 'text-red-600'}`}>
                        {trainerStats[0].profit >= 0 ? '+' : ''}{formatCurrency(trainerStats[0].profit)}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-200 dark:border-gray-700 shadow-lg p-6">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="p-2 bg-red-100 dark:bg-red-900 rounded-lg">
                    <Activity className="h-5 w-5 text-red-600 dark:text-red-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-gray-100">Areas to Improve</h3>
                </div>
                <div className="space-y-4">
                  {/* Show worst performing categories */}
                  {jockeyStats && jockeyStats.filter(j => j.profit < 0).slice(0, 2).map((jockey, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
                      <div>
                        <p className="font-medium text-red-900 dark:text-red-100">Avoid {jockey.name}</p>
                        <p className="text-sm text-red-700 dark:text-red-300">{jockey.bets} bets • {jockey.strikeRate}% SR</p>
                      </div>
                      <span className="text-red-600 font-bold">{formatCurrency(jockey.profit)}</span>
                    </div>
                  ))}
                  {courseStats && courseStats.filter(c => c.profit < 0).slice(0, 1).map((course, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
                      <div>
                        <p className="font-medium text-orange-900 dark:text-orange-100">{course.name} Struggles</p>
                        <p className="text-sm text-orange-700 dark:text-orange-300">{course.bets} bets • {course.strikeRate}% SR</p>
                      </div>
                      <span className="text-orange-600 font-bold">{formatCurrency(course.profit)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {selectedTab === "connections" && (
          <div className="space-y-6">
            <PerformanceTable
              title="Jockey Performance"
              data={jockeyStats}
              columns={connectionColumns}
              icon={Users}
            />
            <PerformanceTable
              title="Trainer Performance"
              data={trainerStats}
              columns={connectionColumns}
              icon={Award}
            />
          </div>
        )}

        {selectedTab === "courses" && (
          <div className="space-y-6">
            <PerformanceTable
              title="Course Performance"
              data={courseStats}
              columns={connectionColumns}
              icon={MapPin}
            />
          </div>
        )}

        {selectedTab === "conditions" && (
          <div className="space-y-6">
            <PerformanceTable
              title="Distance Performance"
              data={distanceStats}
              columns={connectionColumns}
              icon={Target}
            />
            <PerformanceTable
              title="Ground Conditions"
              data={groundStats}
              columns={connectionColumns}
              icon={Target}
            />
          </div>
        )}

        {selectedTab === "analysis" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-200 dark:border-gray-700 shadow-lg p-6">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-gray-100 mb-4">Betting Patterns</h3>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600 dark:text-gray-400">Average stake</span>
                    <span className="font-medium">{formatCurrency((userStats?.totalStaked || 0) / (userStats?.totalBets || 1))}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600 dark:text-gray-400">Biggest win</span>
                    <span className="font-medium text-green-600">{formatCurrency(userStats?.biggestWin || 0)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600 dark:text-gray-400">Biggest loss</span>
                    <span className="font-medium text-red-600">{formatCurrency(Math.abs(userStats?.biggestLoss || 0))}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600 dark:text-gray-400">Average odds</span>
                    <span className="font-medium">{userStats?.averageOdds?.toFixed(1) || '0.0'}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600 dark:text-gray-400">Bets per active day</span>
                    <span className="font-medium">{((userStats?.totalBets || 0) / (userStats?.activeDays || 1)).toFixed(1)}</span>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-200 dark:border-gray-700 shadow-lg p-6">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-gray-100 mb-4">Performance Insights</h3>
                <div className="space-y-4">
                  <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                    <h4 className="font-medium text-green-900 dark:text-green-100 mb-2">💡 Your Strengths</h4>
                    <ul className="text-sm text-green-800 dark:text-green-200 space-y-1">
                      <li>• Strong at backing favorites and second favorites</li>
                      <li>• Excellent course knowledge at {courseStats?.[0]?.name || 'top courses'}</li>
                      <li>• Good eye for {jockeyStats?.[0]?.name || 'top jockeys'} rides</li>
                    </ul>
                  </div>
                  <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                    <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">📈 Recommendations</h4>
                    <ul className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
                      <li>• Focus more on 2/1 - 4/1 price range</li>
                      <li>• Avoid betting at courses with low strike rates</li>
                      <li>• Consider following {trainerStats?.[0]?.name || 'top trainers'} runners</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}