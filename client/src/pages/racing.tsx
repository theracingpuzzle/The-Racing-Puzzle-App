import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { SwipeableRunnerCard } from "@/components/swipeable-runner-card";
import { ShortlistPanel } from "@/components/shortlist-panel";
import { useShortlist } from "@/hooks/useShortlist";
import { 
  ArrowLeft,
  ArrowRight,
  Star,
  Clock,
  Users,
  Plus,
  ShoppingCart,
  X,
  Heart,
  Flag,
  Grid,
  List,
  Filter,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Database,
  RefreshCw,
  BookOpen
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";

// Country configuration with flags
const countries = [
  { code: "ALL", name: "All Countries", flag: "🌍" },
  { code: "GB", name: "United Kingdom", flag: "🇬🇧" },
  { code: "IRE", name: "Ireland", flag: "🇮🇪" },
  { code: "FR", name: "France", flag: "🇫🇷" },
  { code: "AUS", name: "Australia", flag: "🇦🇺" },
  { code: "NZ", name: "New Zealand", flag: "🇳🇿" },
  { code: "CAN", name: "Canada", flag: "🇨🇦" },
  { code: "SAF", name: "South Africa", flag: "🇿🇦"},
  { code: "ITY", name: "Italy", flag: "🇮🇹" },  
  { code: "GER", name: "Germany", flag: "🇩🇪" },
  { code: "HK", name: "Hong Kong", flag: "🇭🇰" },  
  { code: "JPN", name: "Japan", flag: "🇯🇵" },
  { code: "USA", name: "USA", flag: "🇺🇸" }
];

// Mock data for fallback
const mockMeetings = [
  {
    id: 1,
    name: "Cheltenham",
    country: "GB",
    surface: "Turf",
    going: "Good to Soft",
    totalRaces: 7,
    nextRaceTime: "14:50",
    races: [
      { id: 3, time: "14:50", name: "Champion Hurdle", runners: 6, featured: true }
    ]
  },
  {
    id: 2,
    name: "Leopardstown",
    country: "IE",
    surface: "Turf",
    going: "Good",
    totalRaces: 5,
    nextRaceTime: "15:20",
    races: [
      { id: 4, time: "15:20", name: "Irish Champion Stakes", runners: 8, featured: true }
    ]
  },
  {
    id: 3,
    name: "Longchamp",
    country: "FR",
    surface: "Turf",
    going: "Soft",
    totalRaces: 6,
    nextRaceTime: "16:00",
    races: [
      { id: 5, time: "16:00", name: "Prix de l'Arc de Triomphe", runners: 12, featured: true }
    ]
  }
];

const mockRunners = {
  3: [
    {
      id: 1,
      number: 1,
      name: "Constitution Hill",
      jockey: "N. de Boinville",
      trainer: "J. Henderson", 
      age: 7,
      weight: "11-10",
      form: "111111",
      odds: "4/6",
      oddsDecimal: 1.67,
      silkColor: "#2563eb"
    }
  ]
};


const availableLeagues = [
  { id: 1, name: 'Premier League Champions' },
  { id: 2, name: 'Weekend Warriors' },
  { id: 3, name: 'Racing Experts' },
  { id: 4, name: 'Cheltenham Club' },
  { id: 5, name: 'Daily Punters' }
];

const generateSilkColor = (number) => {
  const colors = ["#2563eb", "#dc2626", "#059669", "#7c3aed", "#ea580c", "#0891b2", "#be185d", "#059669"];
  return colors[(number - 1) % colors.length];
};

const transformRacingDataToMeetings = (racingData) => {
  if (!racingData) return mockMeetings;

  const courseMap = new Map();

  Object.entries(racingData).forEach(([region, regionData]) => {
    Object.entries(regionData).forEach(([courseName, courseData]) => {
      if (!courseMap.has(courseName)) {
        const sampleRace = Object.values(courseData)[0];
        courseMap.set(courseName, {
          id: courseName.toLowerCase().replace(/\s+/g, '-'),
          name: courseName,
          country: region,
          surface: "Turf",
          going: sampleRace?.going || "Good",
          totalRaces: 0,
          nextRaceTime: "",
          races: []
        });
      }

      const courseEntry = courseMap.get(courseName);
      const sortedRaces = Object.entries(courseData).sort(([timeA, raceA], [timeB, raceB]) => {
        // Safely handle undefined or null time values
        const safeTimeA = timeA || "";
        const safeTimeB = timeB || "";
        return safeTimeA.localeCompare(safeTimeB);
      });

      sortedRaces.forEach(([time, raceData]) => {
        // Handle both old and new racing data formats
        const raceTime = raceData.off_time || time;
        const raceName = raceData.race_name || raceData.name;
        const raceClass = raceData.race_class || raceData.class;
        const raceId = raceData.race_id || `${courseName}-${time}`.replace(/[^a-zA-Z0-9-]/g, '-');
        
        courseEntry.races.push({
          id: raceId,
          time: raceTime,
          name: raceName,
          runners: raceData.field_size || raceData.runners?.length || 0,
          featured: raceClass?.includes('Grade') || raceClass?.includes('Group') || raceClass === '1' || raceData.pattern,
          surface: raceData.surface || "Turf",
          type: raceData.type,
          raceClass: raceClass,
          going: raceData.going,
          distance: raceData.distance,
          prize: raceData.prize,
          courseName: courseName,
          country: region
        });
        courseEntry.totalRaces++;

        if (!courseEntry.nextRaceTime || raceTime < courseEntry.nextRaceTime) {
          courseEntry.nextRaceTime = raceTime;
        }
      });
    });
  });

  return Array.from(courseMap.values()).filter(course => course.races.length > 0);
};

const transformRacingDataToTimeOrderedRaces = (racingData) => {
  if (!racingData) return [];

  const allRaces = [];

  Object.entries(racingData).forEach(([region, regionData]) => {
    Object.entries(regionData).forEach(([courseName, courseData]) => {
      Object.entries(courseData).forEach(([time, raceData]) => {
        // Handle both old and new racing data formats
        const raceTime = raceData.off_time || time;
        const raceName = raceData.race_name || raceData.name;
        const raceClass = raceData.race_class || raceData.class;
        const raceId = raceData.race_id || `${courseName}-${time}`.replace(/[^a-zA-Z0-9-]/g, '-');
        
        allRaces.push({
          id: raceId,
          time: raceTime,
          name: raceName,
          runners: raceData.field_size || raceData.runners?.length || 0,
          featured: raceClass?.includes('Grade') || raceClass?.includes('Group') || raceClass === '1' || raceData.pattern,
          surface: raceData.surface || "Turf",
          type: raceData.type,
          raceClass: raceClass,
          going: raceData.going,
          distance: raceData.distance,
          prize: raceData.prize,
          courseName: courseName,
          country: region
        });
      });
    });
  });

  return allRaces.sort((a, b) => {
    const timeA = a.time || "";
    const timeB = b.time || "";
    return timeA.localeCompare(timeB);
  });
};

const transformRacingDataToRunners = (racingData) => {
  if (!racingData) return mockRunners;

  const runnersMap = {};

  Object.entries(racingData).forEach(([region, regionData]) => {
    Object.entries(regionData).forEach(([courseName, courseData]) => {
      Object.entries(courseData).forEach(([time, raceData]) => {
        const runners = raceData.runners?.map(runner => ({
          id: runner.horse_id,
          number: runner.number,
          name: runner.name,
          jockey: runner.jockey,
          trainer: runner.trainer,
          age: runner.age,
          weight: `${Math.floor(runner.lbs / 14)}-${runner.lbs % 14}`,
          form: runner.form || "",
          odds: "",
          oddsDecimal: 5.0,
          silkUrl: runner.silk_url,
          silkColor: generateSilkColor(runner.number),
          rpr: runner.rpr,
          ts: runner.ts,
          ofr: runner.ofr,
          lastRun: runner.last_run,
          draw: runner.draw,
          headgear: runner.headgear,
          owner: runner.owner,
          comment: runner.comment,
          spotlight: runner.spotlight,
          sire: runner.sire,
          dam: runner.dam,
          damsire: runner.damsire,
          jockeyStats: runner.stats?.jockey,
          trainerStats: runner.stats?.trainer,
          courseStats: runner.stats?.course,
          distanceStats: runner.stats?.distance,
          goingStats: runner.stats?.going,
          trainer14Days: runner.trainer_14_days,
          trainerRtf: runner.trainer_rtf,
          fullData: runner
        })) || [];

        runnersMap[raceData.race_id] = runners;
      });
    });
  });

  return runnersMap;
};

const CountryFilter = ({ selectedCountry, onCountryChange }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center space-x-2 px-4 py-2 rounded-lg border transition-all ${
          selectedCountry !== "ALL"
            ? "bg-blue-50 border-blue-200 text-blue-700"
            : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
        }`}
      >
        <Filter className="h-4 w-4" />
        <span className="text-lg">
          {countries.find(c => c.code === selectedCountry)?.flag}
        </span>
        <span className="text-sm font-medium">
          {selectedCountry === "ALL" ? "All" : countries.find(c => c.code === selectedCountry)?.name}
        </span>
        <span className={`transform transition-transform text-xs ${isOpen ? "rotate-180" : ""}`}>
          ▼
        </span>
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-64 bg-white border border-slate-200 rounded-lg shadow-lg z-50">
          <div className="p-2">
            {countries.map((country) => (
              <button
                key={country.code}
                onClick={() => {
                  onCountryChange(country.code);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-left transition-colors ${
                  selectedCountry === country.code
                    ? "bg-blue-100 text-blue-700"
                    : "hover:bg-slate-100 text-slate-700"
                }`}
              >
                <span className="text-lg">{country.flag}</span>
                <span className="text-sm font-medium">{country.name}</span>
                {selectedCountry === country.code && (
                  <span className="ml-auto text-blue-600">✓</span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const DataSourceIndicator = ({ dataSource, isLoading, onRefresh }) => {
  return (
    <div className="mb-4 p-4 border border-slate-200 rounded-lg bg-slate-50">
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          <Database className="h-5 w-5 text-slate-400 mr-2" />
          <span className="text-sm font-medium text-slate-700">
            Data Source: {isLoading ? "Loading..." : dataSource}
          </span>
        </div>
        <button
          onClick={onRefresh}
          disabled={isLoading}
          className="flex items-center space-x-1 px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw className={`h-3 w-3 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>
    </div>
  );
};


        const ManualBetModal = ({ isOpen, onClose, onSubmit }) => {
        const [formData, setFormData] = useState({
        selection: "",
        racecourse: "",
        stake: 10,
        odds: "",
        });

        const handleSubmit = (e) => {
        e.preventDefault();
        onSubmit(formData);
        onClose();
        };

        if (!isOpen) return null;

        return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full">
        <div className="p-6 border-b border-slate-200">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-slate-900">Add Manual Bet</h3>
            <button onClick={onClose} className="p-2 rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Horse Name</label>
            <input
              type="text"
              value={formData.selection}
              onChange={(e) => setFormData({ ...formData, selection: e.target.value })}
              placeholder="e.g. Constitution Hill"
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Racecourse</label>
            <input
              type="text"
              value={formData.racecourse}
              onChange={(e) => setFormData({ ...formData, racecourse: e.target.value })}
              placeholder="e.g. Cheltenham"
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Stake (£)</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={formData.stake}
                onChange={(e) => setFormData({ ...formData, stake: parseFloat(e.target.value) || 0 })}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Odds</label>
              <input
                type="text"
                value={formData.odds}
                onChange={(e) => setFormData({ ...formData, odds: e.target.value })}
                placeholder="e.g. 4/6"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <button type="button" onClick={onClose} className="px-6 py-3 bg-slate-100 text-slate-700 rounded-xl">
              Cancel
            </button>
            <button type="submit" className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl">
              Add Bet
            </button>
          </div>
        </form>
        </div>
        </div>
        );
        };

        export default function RacingWithFileLoader() {
        const [currentView, setCurrentView] = useState("meetings");
        const [selectedMeeting, setSelectedMeeting] = useState(null);
        const [selectedRace, setSelectedRace] = useState(null);
        const [selectedCountry, setSelectedCountry] = useState("ALL");
        const [selections, setSelections] = useState([]);
        const [trackedHorses, setTrackedHorses] = useState([]);
        const [showBetslip, setShowBetslip] = useState(false);
        const [showShortlistPanel, setShowShortlistPanel] = useState(false);
        
        // Use persistent shortlist hook
        const { 
          shortlist, 
          addToShortlist, 
          removeFromShortlist, 
          isInShortlist, 
          clearShortlist,
          getShortlistIds,
          getShortlistForRace,
          getShortlistCountForRace,
          shortlistCount 
        } = useShortlist();
        const [showManualBetModal, setShowManualBetModal] = useState(false);
        const [viewMode, setViewMode] = useState("table");
        const [displayMode, setDisplayMode] = useState("location"); // "location" or "time"
        const [showAllAnalysis, setShowAllAnalysis] = useState(false);
        const [showShortlistOnly, setShowShortlistOnly] = useState(false);
        const [currentRunnerIndex, setCurrentRunnerIndex] = useState(0);
        const [expandedComments, setExpandedComments] = useState(new Set());
        const [cardMode, setCardMode] = useState("selection"); // "selection", "transition", "shortlist"

        const { user } = useAuth();
        const isDemoMode = user?.username === "test";
        const currentUserId = user?.id || 1;
        const { toast } = useToast();
        const queryClient = useQueryClient();

        // Bet submission mutation
        const placeBetsMutation = useMutation({
          mutationFn: async (bets) => {
            const results = [];
            for (const bet of bets) {
              // Convert fractional odds to decimal
              let oddsDecimal = 1.0;
              if (bet.odds && bet.odds.includes('/')) {
                const [numerator, denominator] = bet.odds.split('/').map(Number);
                if (denominator && !isNaN(numerator) && !isNaN(denominator)) {
                  oddsDecimal = (numerator / denominator) + 1;
                }
              } else if (bet.odds && !isNaN(parseFloat(bet.odds))) {
                oddsDecimal = parseFloat(bet.odds);
              }

              const response = await apiRequest("POST", "/api/bets", {
                userId: 1, // Required field - use default user ID
                raceEntryId: null, // Set to null for manual bets
                stake: bet.stake,
                betType: bet.betType,
                odds: bet.odds || "evens",
                oddsDecimal: oddsDecimal,
                status: "pending",
                // Denormalized fields required by schema
                horseName: bet.runnerName || "Unknown Horse",
                courseName: bet.meetingName || "Unknown Course",
                jockeyName: bet.jockeyName || "Unknown Jockey",
                trainerName: bet.trainerName || "Unknown Trainer",  
                ground: selectedRace?.going_detailed?.replace(/^TURF:\s*/, '') || selectedRace?.ground || "Unknown",
                raceTime: (() => {
                  // Convert race time "4:30" to a proper date for today
                  if (bet.raceTime && bet.raceTime.includes(':')) {
                    const [hours, minutes] = bet.raceTime.split(':').map(Number);
                    const today = new Date();
                    today.setHours(hours, minutes, 0, 0);
                    return today.toISOString();
                  }
                  return new Date().toISOString();
                })(), // Convert race time to proper date
                raceName: bet.raceName || "Unknown Race",
                distance: bet.distance || "",
                raceClass: bet.raceClass || ""
              });
              results.push(await response.json());
            }
            return results;
          },
          onSuccess: (results) => {
            toast({
              title: "Bets placed successfully!",
              description: `${results.length} bet${results.length > 1 ? 's' : ''} added to your records.`
            });
            queryClient.invalidateQueries({ queryKey: ["/api/bets"] });
            queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
            setSelections([]);
            setShowBetslip(false);
          },
          onError: (error) => {
            toast({
              title: "Failed to place bets",
              description: error.message || "Please try again.",
              variant: "destructive"
            });
          }
        });

        // Automatic racing data loading
        const { data: racingDataResponse, isLoading: isLoadingData, refetch: refetchData } = useQuery({
          queryKey: ["/api/racing-data/auto"],
          refetchOnWindowFocus: false,
          staleTime: 5 * 60 * 1000, // 5 minutes
        });

        const racingData = racingDataResponse?.data || null;
        const dataSource = racingDataResponse?.dataSource || "Loading...";

        // Update next race times every minute
        const [currentTime, setCurrentTime] = useState(new Date());
        
        useEffect(() => {
          const interval = setInterval(() => {
            setCurrentTime(new Date());
          }, 60000); // Update every minute

          return () => clearInterval(interval);
        }, []);

        const allMeetings = racingData ? transformRacingDataToMeetings(racingData) : mockMeetings;
        const timeOrderedRaces = racingData ? transformRacingDataToTimeOrderedRaces(racingData) : [];
        const meetings = selectedCountry === "ALL" 
        ? allMeetings 
        : allMeetings.filter(meeting => meeting.country === selectedCountry);

        const filteredTimeOrderedRaces = selectedCountry === "ALL"
        ? timeOrderedRaces
        : timeOrderedRaces.filter(race => race.country === selectedCountry);

        const runnersData = racingData ? transformRacingDataToRunners(racingData) : mockRunners;

        const handleCountryChange = (countryCode) => {
        setSelectedCountry(countryCode);
        };

        const handleMeetingSelect = (meeting) => {
        setSelectedMeeting(meeting);
        setCurrentView("races");
        };

        const handleRaceSelect = (race) => {
        setCurrentRunnerIndex(0);
        setSelectedRace(race);
        setCurrentView("runners");
        // Reset view states consistently when switching races
        setShowShortlistOnly(false);
        setCardMode("selection");
        };

        const handleRaceTimeSelect = (meeting, race) => {
        setSelectedMeeting(meeting);
        setSelectedRace(race);
        setCurrentView("runners");
        setCurrentRunnerIndex(0);
        setViewMode("table");
        // Reset view states consistently when switching races
        setShowShortlistOnly(false);
        setCardMode("selection");
        };

        const handleBack = () => {
        if (currentView === "runners") {
        setCurrentView("races");
        setSelectedRace(null);
        // Reset runner view states
        setShowShortlistOnly(false);
        setCardMode("selection");
        setCurrentRunnerIndex(0);
        } else if (currentView === "races") {
        setCurrentView("meetings");
        setSelectedMeeting(null);
        }
        };

          const addSelection = (runner, stake = 10) => {
            const existing = selections.find(s => s.runnerId === runner.id);
            if (existing) {
              setSelections(selections.filter(s => s.runnerId !== runner.id));
            } else {
              setSelections([...selections, {
                runnerId: runner.id,
                runnerName: runner.name,
                jockeyName: runner.jockey || "Unknown Jockey",
                trainerName: runner.trainer || "Unknown Trainer",
                raceName: selectedRace?.name || "",
                meetingName: selectedMeeting?.name || "",
                raceTime: selectedRace?.time || "",
                odds: runner.odds,
                oddsDecimal: runner.oddsDecimal,
                stake: stake,
                betType: 'win',
                currencyType: 'real',
                excludeFromStats: false,
                selectedLeagues: [],
                distance: selectedRace?.distance || "",
                raceClass: selectedRace?.raceClass || ""
              }]);
            }
          };

        // Track horses mutation to persist to database
        const addToTrackerMutation = useMutation({
          mutationFn: async (runner) => {
            // First, ensure the horse exists in the horses table
            const horseResponse = await apiRequest("POST", "/api/horses", {
              name: runner.name,
              age: runner.age,
              form: runner.form || "",
              weight: runner.weight || ""
            });
            const horse = await horseResponse.json();

            // Then add to tracked horses
            const trackResponse = await apiRequest("POST", "/api/tracked-horses", {
              userId: currentUserId,
              horseId: horse.id,
              trainerName: runner.trainer || ""
            });
            
            return trackResponse.json();
          },
          onSuccess: (data, runner) => {
            toast({
              title: "Horse added to tracker",
              description: `${runner.name} has been added to your tracked horses.`
            });
            queryClient.invalidateQueries({ queryKey: ["/api/tracked-horses"] });
            console.log("Added to tracker:", runner.name);
          },
          onError: (error, runner) => {
            toast({
              title: "Failed to add horse",
              description: error.message || "Please try again.",
              variant: "destructive"
            });
          }
        });

        const removeFromTrackerMutation = useMutation({
          mutationFn: async (runnerId) => {
            // Find the tracked horse entry to get its ID
            const trackedHorsesData = queryClient.getQueryData(["/api/tracked-horses"]) as any[] || [];
            const trackedHorse = trackedHorsesData.find(th => th.horse.name === runnerId);
            
            if (trackedHorse) {
              return apiRequest("DELETE", `/api/tracked-horses/${trackedHorse.id}`);
            }
            throw new Error("Tracked horse not found");
          },
          onSuccess: (data, runnerId) => {
            toast({
              title: "Horse removed from tracker",
              description: "Horse has been removed from your tracked horses."
            });
            queryClient.invalidateQueries({ queryKey: ["/api/tracked-horses"] });
          },
          onError: (error) => {
            toast({
              title: "Failed to remove horse",
              description: error.message || "Please try again.",
              variant: "destructive"
            });
          }
        });

        // Load current tracked horses
        const { data: apiTrackedHorses = [] } = useQuery({
          queryKey: ["/api/tracked-horses"],
          enabled: !!currentUserId,
        });

        const addToTracker = (runner) => {
        const existing = apiTrackedHorses.find(th => th.horse.name === runner.name);
        if (existing) {
          removeFromTrackerMutation.mutate(runner.name);
        } else {
          addToTrackerMutation.mutate(runner);
        }
        };

        const handleShortlistToggle = (runner) => {
          const runnerId = runner.id.toString();
          const raceId = selectedRace?.id?.toString() || "";
          
          if (isInShortlist(runnerId, raceId)) {
            removeFromShortlist(runnerId);
            toast({
              title: "Removed from shortlist",
              description: `${runner.name} removed from your shortlist`,
            });
          } else {
            addToShortlist({
              id: runnerId,
              name: runner.name,
              courseName: selectedMeeting?.name || "Unknown Course",
              raceTime: selectedRace?.time || "Unknown Time",
              raceName: selectedRace?.name || "Unknown Race",
              raceId: raceId,
              jockeyName: runner.jockey || "Unknown Jockey",
              trainerName: runner.trainer || "Unknown Trainer",
              odds: runner.odds || "Unknown"
            });
            toast({
              title: "Added to shortlist",
              description: `${runner.name} added to your shortlist`,
            });
          }
        };

        const toggleCommentExpansion = (runnerId) => {
        const newExpanded = new Set(expandedComments);
        if (newExpanded.has(runnerId)) {
        newExpanded.delete(runnerId);
        } else {
        newExpanded.add(runnerId);
        }
        setExpandedComments(newExpanded);
        };

        const handleManualBetSubmit = (data) => {
        console.log("Manual bet submitted:", data);
        };


            const handleLeagueToggle = (league, selectionIndex) => {
            const newSelections = [...selections];
            const currentLeagues = newSelections[selectionIndex].selectedLeagues || [];

            if (currentLeagues.find(l => l.id === league.id)) {
              newSelections[selectionIndex].selectedLeagues = currentLeagues.filter(l => l.id !== league.id);
            } else {
              newSelections[selectionIndex].selectedLeagues = [...currentLeagues, league];
            }

            setSelections(newSelections);
          };

          const calculateReturn = (selection) => {
            const { stake, odds, betType } = selection;

            // Convert fractional odds to decimal
            let oddsDecimal = 1.0;
            if (odds && odds.includes('/')) {
              const [numerator, denominator] = odds.split('/').map(Number);
              if (denominator && !isNaN(numerator) && !isNaN(denominator)) {
                oddsDecimal = (numerator / denominator) + 1;
              }
            } else if (odds && !isNaN(parseFloat(odds))) {
              oddsDecimal = parseFloat(odds);
            }

            if (betType === 'win') {
              return stake * oddsDecimal;
            } else if (betType === 'eachway') {
              const winReturn = (stake / 2) * oddsDecimal;
              const placeReturn = (stake / 2) * (1 + ((oddsDecimal - 1) / 4));
              return winReturn + placeReturn;
            } else if (betType === 'place') {
              return stake * oddsDecimal;
            } else if (betType === 'insure') {
              // For insure bets, show win return (if horse wins, you get full odds)
              // If horse places but doesn't win, you get stake back (shown in bet outcome handling)
              return stake * oddsDecimal;
            }
            return 0;
          };

          const updateSelection = (index, field, value) => {
            const newSelections = [...selections];
            newSelections[index][field] = value;
            setSelections(newSelections);
          };

        const isSelected = (runnerId) => selections.some(s => s.runnerId === runnerId);
        const isTracked = (runnerId) => {
          // Check against API tracked horses by horse name since runner IDs may not match
          const runner = runners.find(r => r.id === runnerId);
          return runner ? apiTrackedHorses.some(th => th.horse.name === runner.name) : false;
        };

        const runners = (selectedRace && runnersData[selectedRace.id]) ? runnersData[selectedRace.id] : [];

        // Get shortlisted runners for current race only
        const currentRaceId = selectedRace?.id?.toString() || "";
        const raceShortlist = getShortlistForRace(currentRaceId);
        const shortlistedIds = raceShortlist.map(item => item.id);

        const displayedRunners = showShortlistOnly 
          ? runners.filter(runner => shortlistedIds.includes(runner.id.toString()))
          : runners;

        const currentRunner = displayedRunners[currentRunnerIndex];
        const totalStake = selections.reduce((sum, s) => sum + s.stake, 0);
        const potentialReturn = selections.reduce((sum, s) => sum + calculateReturn(s), 0);

        // Function to parse time and convert to 24-hour format for comparison
        const parseTimeToMinutes = (timeStr) => {
          // Handle both 12-hour (1:55, 4:17) and 24-hour (13:55, 16:17) formats
          let hours, minutes;
          
          if (timeStr.includes(':')) {
            [hours, minutes] = timeStr.split(':').map(Number);
          } else {
            // Handle edge cases
            return 0;
          }
          
          return hours * 60 + minutes;
        };

        // Function to get next race time based on current time
        const getNextRaceTime = (meeting) => {
          // Use the state variable to ensure UI updates when time changes
          const currentTimeInMinutes = currentTime.getHours() * 60 + currentTime.getMinutes(); // Current time in minutes

          // Find the next race that hasn't started yet
          const upcomingRaces = meeting.races
            .map(race => {
              const raceTimeInMinutes = parseTimeToMinutes(race.time);
              return { ...race, timeInMinutes: raceTimeInMinutes };
            })
            .filter(race => race.timeInMinutes > currentTimeInMinutes)
            .sort((a, b) => a.timeInMinutes - b.timeInMinutes);

          if (upcomingRaces.length > 0) {
            return upcomingRaces[0].time;
          }

          // If no upcoming races today, return the earliest race (for next day)
          const earliestRace = meeting.races
            .map(race => {
              const raceTimeInMinutes = parseTimeToMinutes(race.time);
              return { ...race, timeInMinutes: raceTimeInMinutes };
            })
            .sort((a, b) => a.timeInMinutes - b.timeInMinutes)[0];

          return earliestRace ? earliestRace.time : "No races";
        };

        return (
        <div className="min-h-screen bg-slate-50 pb-16 sm:pb-0">
        {/* Header */}
        <div className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="px-3 sm:px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 sm:space-x-3 flex-1 min-w-0">
              {(currentView === "races") && (
                <button onClick={handleBack} className="p-2 hover:bg-slate-100 rounded-lg transition-colors flex-shrink-0">
                  <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5 text-slate-600" />
                </button>
              )}
              <div className="min-w-0 flex-1">
                {currentView !== "runners" && (
                  <h1 className="text-lg sm:text-xl font-bold text-slate-900 truncate">
                    {currentView === "meetings" && "Today's Racing"}
                    {currentView === "races" && selectedMeeting?.name}
                  </h1>
                )}
              </div>
            </div>

            {/* Only show header controls for non-runners views */}
            {currentView !== "runners" && (
              <div className="flex items-center space-x-2 sm:space-x-3 flex-shrink-0">
                {/* Header betslip button removed - now using floating button */}
              </div>
            )}

            {/* Show only betslip for runners view */}
            {currentView === "runners" && selections.length > 0 && (
              <div className="flex items-center space-x-2 sm:space-x-3 flex-shrink-0">
                <button onClick={() => setShowBetslip(true)} className="relative bg-blue-600 hover:bg-blue-700 text-white px-2 py-2 sm:px-4 sm:py-2 rounded-lg transition-colors">
                  <ShoppingCart className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1 sm:mr-2" />
                  <span className="hidden sm:inline">Betslip</span>
                  <span className="absolute -top-1 -right-1 sm:-top-2 sm:-right-2 bg-red-500 text-white text-xs rounded-full h-4 w-4 sm:h-5 sm:w-5 flex items-center justify-center">
                    {selections.length}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
        </div>



        {/* Country Filter and View Toggle */}
        {currentView === "meetings" && (
        <div className="px-4 pt-4 pb-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold text-slate-900">
              {displayMode === "location" ? "Race Meetings" : "All Races by Time"}
            </h2>
            <div className="flex items-center space-x-3">
              {/* View Mode Toggle */}
              <div className="flex bg-slate-100 rounded-lg p-1">
                <button
                  onClick={() => setDisplayMode("location")}
                  className={`px-2 sm:px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors ${
                    displayMode === "location"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Flag className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1" />
                  <span className="hidden sm:inline">Location</span>
                </button>
                <button
                  onClick={() => setDisplayMode("time")}
                  className={`px-2 sm:px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors ${
                    displayMode === "time"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Clock className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1" />
                  <span className="hidden sm:inline">Time</span>
                </button>
              </div>
              
              <CountryFilter 
                selectedCountry={selectedCountry} 
                onCountryChange={handleCountryChange} 
              />
            </div>
          </div>
          {selectedCountry !== "ALL" && (
            <div className="mt-2 text-sm text-slate-600">
              Showing {displayMode === "location" ? meetings.length : filteredTimeOrderedRaces.length} {displayMode === "location" ? `meeting${meetings.length !== 1 ? 's' : ''}` : 'races'} from {countries.find(c => c.code === selectedCountry)?.name}
            </div>
          )}
        </div>
        )}

        {/* Meetings View - Location Mode */}
        {currentView === "meetings" && displayMode === "location" && (
        <div className="px-4 space-y-4">
          {meetings.length > 0 ? (
            meetings.map((meeting) => (
              <div key={meeting.id} className="bg-white rounded-lg border border-slate-200 overflow-hidden hover:shadow-md transition-shadow">
                <div className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-3 cursor-pointer hover:text-blue-600 transition-colors" onClick={() => handleMeetingSelect(meeting)}>
                      <div className="w-8 h-6 bg-slate-100 rounded flex items-center justify-center">
                        <span className="text-lg">
                          {countries.find(c => c.code === meeting.country)?.flag || "🏁"}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-semibold text-slate-900">{meeting.name}</h3>
                        <div className="flex items-center space-x-3 text-sm text-slate-500">
                          <span>{meeting.surface}</span>
                          <span>•</span>
                          <span>{meeting.going}</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium text-slate-900">Next: {getNextRaceTime(meeting)}</div>
                      <div className="text-xs text-slate-500">{meeting.totalRaces} races</div>
                                          </div>
                                        </div>

                                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                                          {meeting.races.map((race) => (
                                            <button key={race.id} onClick={() => handleRaceTimeSelect(meeting, race)} className={`text-left p-3 rounded-lg text-sm transition-colors hover:shadow-md ${race.featured ? "bg-blue-100 text-blue-700 border border-blue-200 hover:bg-blue-200" : "bg-slate-50 text-slate-700 hover:bg-slate-100"}`}>
                                              <div className="font-bold text-base mb-1">{race.time}</div>
                                              <div className="text-xs text-slate-600">
                                                <div>{race.raceClass || 'Class 4'}</div>
                                              </div>
                                            </button>
                                          ))}
                                        </div>
                                      </div>
                                    </div>
                                  ))
                                ) : (
                                  <div className="text-center py-8">
                                    <div className="text-4xl mb-4">🏁</div>
                                    <p className="text-slate-500 text-lg font-medium">No meetings found</p>
                                    <p className="text-slate-400 text-sm mt-1">
                                      {selectedCountry === "ALL" 
                                        ? "No race meetings available today" 
                                        : `No meetings found for ${countries.find(c => c.code === selectedCountry)?.name}`
                                      }
                                    </p>
                                    {selectedCountry !== "ALL" && (
                                      <button 
                                        onClick={() => setSelectedCountry("ALL")} 
                                        className="mt-3 text-blue-600 hover:text-blue-700 text-sm font-medium"
                                      >
                                        Show all countries
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Time-Ordered Races View */}
                            {currentView === "meetings" && displayMode === "time" && (
                              <div className="px-3 sm:px-4 space-y-2 sm:space-y-3">
                                {filteredTimeOrderedRaces.length > 0 ? (
                                  filteredTimeOrderedRaces.map((race, index) => {
                                    const raceShortlistCount = getShortlistCountForRace(race.id?.toString() || "");
                                    const country = countries.find(c => c.code === race.country);
                                    
                                    return (
                                      <div 
                                        key={race.id} 
                                        onClick={() => {
                                          // Find the meeting containing this race
                                          const meeting = meetings.find(m => 
                                            m.races.some(r => r.id === race.id)
                                          );
                                          if (meeting) {
                                            setSelectedMeeting(meeting);
                                            setSelectedRace(race);
                                            setCurrentView("runners");
                                            setCurrentRunnerIndex(0);
                                            setViewMode("table");
                                            setShowShortlistOnly(false);
                                            setCardMode("selection");
                                          }
                                        }}
                                        className="bg-white rounded-lg border border-slate-200 p-3 sm:p-4 hover:shadow-md transition-shadow cursor-pointer"
                                      >
                                        <div className="flex items-center justify-between">
                                          <div className="flex items-center space-x-3 flex-1">
                                            {/* Race Time - Smaller on mobile */}
                                            <div className="text-base sm:text-xl font-bold text-slate-900 flex-shrink-0 w-[45px] sm:min-w-[70px]">
                                              {race.time}
                                            </div>
                                            
                                            {/* Country Flag and Course */}
                                            <div className="flex items-center space-x-2 sm:space-x-3 flex-1 min-w-0">
                                              <div className="w-6 h-4 sm:w-8 sm:h-6 bg-slate-100 rounded flex items-center justify-center flex-shrink-0">
                                                <span className="text-sm sm:text-lg">
                                                  {country?.flag || "🏁"}
                                                </span>
                                              </div>
                                              
                                              <div className="flex-1 min-w-0">
                                                <div className="flex items-center space-x-1 sm:space-x-2 mb-1">
                                                  <h3 className="font-semibold text-slate-900 text-sm sm:text-base">
                                                    <span className="block truncate max-w-[120px] sm:max-w-none">
                                                      {race.courseName}
                                                    </span>
                                                  </h3>
                                                  {race.featured && (
                                                    <span className="bg-blue-100 text-blue-700 text-xs px-1.5 py-0.5 rounded font-medium hidden sm:inline">
                                                      Featured
                                                    </span>
                                                  )}
                                                  {raceShortlistCount > 0 && (
                                                    <span className="bg-pink-100 text-pink-700 text-xs px-1.5 py-0.5 rounded font-medium">
                                                      {raceShortlistCount}
                                                    </span>
                                                  )}
                                                </div>
                                                
                                                <h4 className="text-xs sm:text-sm text-slate-600 mb-1 leading-tight">
                                                  <span className="block truncate max-w-[180px] sm:max-w-none">
                                                    {race.name}
                                                  </span>
                                                </h4>
                                                
                                                <div className="flex items-center flex-wrap gap-1 sm:gap-2 text-xs">
                                                  {race.distance && (
                                                    <span className="bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded text-xs">
                                                      {race.distance}
                                                    </span>
                                                  )}
                                                  {race.raceClass && (
                                                    <span className="bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded text-xs">
                                                      {race.raceClass}
                                                    </span>
                                                  )}
                                                  <span className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded text-xs">
                                                    {race.runners}R
                                                  </span>
                                                </div>
                                              </div>
                                            </div>
                                          </div>
                                          
                                          {/* Shortlist indicator */}
                                          {raceShortlistCount > 0 && (
                                            <div className="w-6 h-6 bg-pink-500 text-white rounded-full flex items-center justify-center text-xs font-bold border-2 border-white flex-shrink-0 ml-3">
                                              {raceShortlistCount}
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })
                                ) : (
                                  <div className="text-center py-8">
                                    <div className="text-4xl mb-4">⏰</div>
                                    <p className="text-slate-500 text-lg font-medium">No races found</p>
                                    <p className="text-slate-400 text-sm mt-1">
                                      {selectedCountry === "ALL" 
                                        ? "No races available today" 
                                        : `No races found for ${countries.find(c => c.code === selectedCountry)?.name}`
                                      }
                                    </p>
                                    {selectedCountry !== "ALL" && (
                                      <button 
                                        onClick={() => setSelectedCountry("ALL")} 
                                        className="mt-3 text-blue-600 hover:text-blue-700 text-sm font-medium"
                                      >
                                        Show all countries
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Races View */}
                            {currentView === "races" && selectedMeeting && (
                              <div className="p-4 space-y-3">
                                {selectedMeeting.races.map((race, index) => {
                                  const raceShortlistCount = getShortlistCountForRace(race.id?.toString() || "");
                                  return (
                                    <div key={race.id} onClick={() => handleRaceSelect(race)} className="bg-white rounded-lg border border-slate-200 p-4 hover:shadow-md transition-shadow cursor-pointer">
                                      <div className="flex items-center justify-between">
                                        <div className="flex items-center space-x-4 flex-1">
                                          <div className={`w-12 h-12 rounded-lg flex items-center justify-center text-white font-bold text-base flex-shrink-0 relative ${race.featured ? "bg-gradient-to-br from-blue-600 to-blue-700" : "bg-slate-400"}`}>
                                            R{index + 1}
                                            {raceShortlistCount > 0 && (
                                              <div className="absolute -top-2 -right-2 w-6 h-6 bg-pink-500 text-white rounded-full flex items-center justify-center text-xs font-bold border-2 border-white">
                                                {raceShortlistCount}
                                              </div>
                                            )}
                                          </div>
                                          <div className="flex-1 min-w-0">
                                            <h3 className="text-sm font-medium text-slate-900 leading-tight">{race.name}</h3>
                                            <div className="flex items-center space-x-1 text-xs text-slate-500 mt-1">
                                              <Clock className="h-3 w-3" />
                                              <span>{race.time}</span>
                                              {raceShortlistCount > 0 && (
                                                <span className="ml-2 text-pink-600 font-medium">
                                                  • {raceShortlistCount} shortlisted
                                                </span>
                                              )}
                                            </div>
                                          </div>
                                        </div>
                                        <div className="text-right flex-shrink-0">
                                          <div className="text-2xl font-bold text-slate-900">{race.time}</div>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {/* Runners View */}
                            {currentView === "runners" && selectedRace && (
                              <div>
                                {/* Race Title and Controls */}
                                <div className="bg-white border-b border-slate-200 px-4 py-3">
                                  <div className="space-y-3">
                                    {/* Main Control Row */}
                                    <div className="flex items-center justify-between gap-4">
                                      <div className="flex items-center space-x-3 flex-1 min-w-0">
                                        {/* Back Button */}
                                        <button
                                          onClick={() => setCurrentView("races")}
                                          className="p-2 hover:bg-slate-100 rounded-lg transition-colors flex-shrink-0"
                                        >
                                          <ArrowLeft className="h-4 w-4 text-slate-600" />
                                        </button>

                                        {/* Race Title */}
                                        <div className="flex-1 min-w-0">
                                          {/* Prominent Course and Time */}
                                          <div className="flex items-center space-x-3 mb-2">
                                            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                                              {selectedRace?.courseName}
                                            </h1>
                                            <div className="text-xl sm:text-2xl font-bold text-blue-600 bg-blue-50 px-3 py-1 rounded-lg">
                                              {selectedRace?.time}
                                            </div>
                                          </div>
                                          
                                          {/* Race Name */}
                                          <h2 className="text-sm sm:text-base font-medium text-slate-700 mb-2 leading-tight">
                                            {selectedRace?.name}
                                          </h2>
                                          
                                          {/* Race Details Tags */}
                                          <div className="flex items-center flex-wrap gap-2 text-xs">
                                            {selectedRace?.distance && <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded">{selectedRace.distance}</span>}
                                            {selectedRace?.raceClass && <span className="bg-purple-100 text-purple-700 px-2 py-0.5 rounded">{selectedRace.raceClass}</span>}
                                            {selectedRace?.going && <span className="bg-green-100 text-green-700 px-2 py-0.5 rounded">Going: {selectedRace.going}</span>}
                                            {selectedRace?.surface && <span className="bg-orange-100 text-orange-700 px-2 py-0.5 rounded">{selectedRace.surface} • {selectedRace.type}</span>}
                                          </div>
                                        </div>
                                      </div>

                                      {/* View Mode Toggle */}
                                      <div className="flex items-center space-x-2">
                                        <button
                                          onClick={() => setViewMode("table")}
                                          className={`p-2 rounded-lg transition-colors ${
                                            viewMode === "table"
                                              ? "bg-blue-100 text-blue-600"
                                              : "text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                                          }`}
                                        >
                                          <List className="h-4 w-4" />
                                        </button>
                                        <button
                                          onClick={() => setViewMode("card")}
                                          className={`p-2 rounded-lg transition-colors ${
                                            viewMode === "card"
                                              ? "bg-blue-100 text-blue-600"
                                              : "text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                                          }`}
                                        >
                                          <Grid className="h-4 w-4" />
                                        </button>
                                      </div>
                                    </div>

                                    {/* Details and Controls Row */}
                                    <div className="flex items-center justify-between">
                                      <div className="flex items-center flex-wrap gap-1 text-xs text-slate-600">
                                        <span>{runners.length} runners</span>
                                        <span>•</span>
                                        <span>{selectedMeeting?.name}</span>
                                        {selectedRace?.prize && (
                                          <>
                                            <span>•</span>
                                            <span className="font-medium text-green-600">{selectedRace.prize}</span>
                                          </>
                                        )}
                                      </div>

                                      <div className="flex items-center space-x-2">
                                        {/* Analysis Toggle */}
                                        <button
                                          onClick={() => setShowAllAnalysis(!showAllAnalysis)}
                                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                                            showAllAnalysis
                                              ? "bg-yellow-100 text-yellow-700 border border-yellow-200"
                                              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                          }`}
                                        >
                                          <BookOpen className="h-3 w-3 mr-1 inline" />
                                          {showAllAnalysis ? "Hide Analysis" : "Show Analysis"}
                                        </button>

                                        {raceShortlist.length > 0 && (
                                          <button
                                            onClick={() => {
                                              setShowShortlistOnly(!showShortlistOnly);
                                              // Reset to first runner when toggling shortlist
                                              setCurrentRunnerIndex(0);
                                              // Set card mode appropriately
                                              if (!showShortlistOnly) {
                                                setCardMode("shortlist");
                                              } else {
                                                setCardMode("selection");
                                              }
                                            }}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                                              showShortlistOnly
                                                ? "bg-pink-100 text-pink-700 border border-pink-200"
                                                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                            }`}
                                          >
                                            <Heart className="h-3 w-3 mr-1 inline" />
                                            {showShortlistOnly ? `Viewing Shortlist (${raceShortlist.length})` : `Shortlist (${raceShortlist.length})`}
                                          </button>
                                        )}
                                        

                                      </div>
                                    </div>
                                  </div>
                                </div>

                                {/* Table View */}
                                {viewMode === "table" && (
                                  <div className="p-4 space-y-3">
                                    {displayedRunners.length > 0 ? (
                                      displayedRunners.map((runner) => (
                                        <div key={runner.id} className="space-y-0">
                                          <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
                                            <div className="p-3 sm:p-4">
                                              <div className="flex items-center justify-between">
                                                <div className="flex items-center space-x-3 sm:space-x-4 flex-1 min-w-0">
                                                  <div className="flex items-center space-x-3 sm:space-x-4 flex-shrink-0">
                                                    {/* Large Prominent Silk - Square/Rectangular */}
                                                    <div className="w-16 h-16 sm:w-20 sm:h-20 relative">
                                                      {runner.silkUrl ? (
                                                        <div className="relative w-full h-full">
                                                          <img 
                                                            src={runner.silkUrl} 
                                                            alt={`${runner.jockey || 'Jockey'} silks`}
                                                            className="w-full h-full object-contain border-4 border-white shadow-lg bg-white rounded-lg"
                                                            onError={(e) => {
                                                              e.target.style.display = 'none';
                                                              e.target.parentElement.nextElementSibling.style.display = 'block';
                                                            }}
                                                          />
                                                          {/* Number overlay for real silks */}
                                                          <div className="absolute -bottom-1 -right-1 w-6 h-6 sm:w-8 sm:h-8 bg-slate-900 rounded-full flex items-center justify-center border-2 border-white shadow-md">
                                                            <span className="text-white font-bold text-xs sm:text-sm">{runner.number}</span>
                                                          </div>
                                                        </div>
                                                      ) : null}

                                                      {/* Fallback colored silk */}
                                                      <div 
                                                        className="w-full h-full border-4 border-white shadow-lg rounded-lg relative"
                                                        style={{ 
                                                          backgroundColor: runner.silkColor || '#ccc',
                                                          display: runner.silkUrl ? 'none' : 'flex'
                                                        }}
                                                      >
                                                        <div className="absolute inset-0 flex items-center justify-center">
                                                          <span className="text-white font-bold text-sm sm:text-base drop-shadow">{runner.number}</span>
                                                        </div>
                                                      </div>
                                                    </div>
                                                  </div>

                                                  <div className="flex-1 min-w-0">
                                                    <h4 className="font-semibold text-slate-900 text-base sm:text-lg truncate">{runner.name}</h4>
                                                    <div className="flex items-center space-x-2 sm:space-x-4 text-xs sm:text-sm text-slate-500 mt-1">
                                                      <span>{runner.age}yo</span>
                                                      <span>{runner.weight}</span>
                                                      {runner.form && <span className="font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded text-xs">Form: {runner.form}</span>}
                                                      {runner.rpr && <span className="font-semibold text-blue-600">RPR {runner.rpr}</span>}
                                                      {runner.ts && <span className="text-purple-600">TS {runner.ts}</span>}
                                                    </div>
                                                    {/* Jockey and Trainer - separate lines on mobile, same line on desktop */}
                                                    <div className="text-xs sm:text-sm text-slate-600 mt-1">
                                                      {/* Mobile - separate lines */}
                                                      <div className="block sm:hidden space-y-0.5">
                                                        <div className="flex items-center space-x-2">
                                                          <span className="font-medium">{runner.jockey}</span>
                                                          {runner.jockeyStats?.last_14_wins_pct !== undefined && (
                                                            <span className="text-green-600 font-medium">
                                                              {runner.jockeyStats.last_14_wins_pct ?? '0%'}
                                                            </span>
                                                          )}
                                                        </div>
                                                        <div className="flex items-center space-x-2">
                                                          <span className="font-medium">{runner.trainer}</span>
                                                          {runner.trainer14Days?.percent !== undefined && (
                                                            <span className="text-orange-600 font-medium">
                                                              {runner.trainer14Days.percent ?? 0}%
                                                            </span>
                                                          )}
                                                        </div>
                                                      </div>
                                                      {/* Desktop - same line */}
                                                      <div className="hidden sm:flex items-center space-x-4">
                                                        <span className="font-medium">{runner.jockey}</span>
                                                        {runner.jockeyStats?.last_14_wins_pct !== undefined && (
                                                          <span className="text-green-600 font-medium">
                                                            {runner.jockeyStats.last_14_wins_pct ?? '0%'}
                                                          </span>
                                                        )}
                                                        <span>•</span>
                                                        <span className="font-medium">{runner.trainer}</span>
                                                        {runner.trainer14Days?.percent !== undefined && (
                                                          <span className="text-orange-600 font-medium">
                                                            {runner.trainer14Days.percent ?? 0}%
                                                          </span>
                                                        )}
                                                      </div>
                                                    </div>

                                                  </div>
                                                </div>

                                                <div className="flex items-center space-x-4">
                                                  <div className="text-right">
                                                    <div className="text-xl sm:text-2xl font-bold text-slate-900">{runner.odds}</div>
                                                  </div>

                                                  <div className="flex items-center space-x-1 sm:space-x-2">
                                                    <button onClick={() => addToTracker(runner)} className={`p-1.5 sm:p-2 rounded-lg transition-colors ${isTracked(runner.id) ? "bg-yellow-100 text-yellow-600 hover:bg-yellow-200" : "hover:bg-slate-100 text-slate-400 hover:text-yellow-500"}`}>
                                                      <Star className={`h-3 w-3 sm:h-4 sm:w-4 ${isTracked(runner.id) ? "fill-current" : ""}`} />
                                                    </button>

                                                    <button onClick={() => handleShortlistToggle(runner)} className={`p-1.5 sm:p-2 rounded-lg transition-colors ${isInShortlist(runner.id.toString()) ? "bg-pink-100 text-pink-600 hover:bg-pink-200" : "hover:bg-slate-100 text-slate-400 hover:text-pink-500"}`}>
                                                      <Heart className={`h-3 w-3 sm:h-4 sm:w-4 ${isInShortlist(runner.id.toString()) ? "fill-current" : ""}`} />
                                                    </button>

                                                    <button onClick={() => addSelection(runner)} className={`px-2 py-1 sm:px-3 sm:py-1.5 rounded-lg text-xs font-medium transition-all ${isSelected(runner.id) ? "bg-green-600 hover:bg-green-700 text-white" : "bg-blue-600 hover:bg-blue-700 text-white"}`}>
                                                      {isSelected(runner.id) ? "✓" : "Add"}
                                                    </button>
                                                  </div>
                                                </div>
                                              </div>
                                            </div>
                                          </div>
                                          
                                          {/* Analysis Section - Shows when global toggle is enabled */}
                                          {showAllAnalysis && (runner.comment || runner.spotlight || runner.fullData?.quotes) && (
                                            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-slate-700 leading-relaxed shadow-sm max-h-96 sm:max-h-none overflow-y-auto">
                                              <div className="flex items-center mb-3">
                                                <div className="w-2 h-2 bg-yellow-500 rounded-full mr-2 flex-shrink-0"></div>
                                                <span className="font-bold text-yellow-700 uppercase tracking-wide text-xs">Analysis</span>
                                              </div>
                                              
                                              {runner.comment && (
                                                <div className="mb-4">
                                                  <h4 className="font-semibold text-yellow-800 text-sm mb-2">Expert Comment</h4>
                                                  <p className="text-slate-800 leading-relaxed text-sm">
                                                    {runner.comment}
                                                  </p>
                                                </div>
                                              )}

                                              {runner.spotlight && (
                                                <div className="mb-4">
                                                  <h4 className="font-semibold text-yellow-800 text-sm mb-2">Spotlight</h4>
                                                  <p className="text-slate-800 leading-relaxed text-sm">
                                                    {runner.spotlight}
                                                  </p>
                                                </div>
                                              )}

                                              {runner.fullData?.quotes && runner.fullData.quotes.length > 0 && (
                                                <div className="mb-2">
                                                  <h4 className="font-semibold text-yellow-800 text-sm mb-2">Recent Quotes</h4>
                                                  <div className="space-y-3">
                                                    {runner.fullData.quotes.map((quote, index) => (
                                                      <div key={index} className="pl-3 border-l-2 border-yellow-300">
                                                        <p className="text-xs text-slate-700 mb-1 font-medium">
                                                          {quote.date} - {quote.course} ({quote.distance_f}f)
                                                        </p>
                                                        <p className="text-sm text-slate-800 leading-relaxed italic">
                                                          "{quote.quote}"
                                                        </p>
                                                      </div>
                                                    ))}
                                                  </div>
                                                </div>
                                              )}
                                            </div>
                                          )}
                                        </div>
                                      ))
                                    ) : showShortlistOnly ? (
                                      <div className="text-center py-8">
                                        <Heart className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                                        <p className="text-slate-500">No horses in your shortlist yet</p>
                                        <button onClick={() => setShowShortlistOnly(false)} className="mt-3 text-blue-600 hover:text-blue-700 text-sm font-medium">
                                          View all runners
                                        </button>
                                      </div>
                                    ) : (
                                      <div className="text-center py-8">
                                        <p className="text-slate-500">No runners available for this race</p>
                                      </div>
                                    )}
                                  </div>
                                )}

                                {/* Card View */}
                                {viewMode === "card" && (
                                  <div className="p-4">
                                    {displayedRunners.length > 0 && currentRunner ? (
                                      <div>
                                        <div className="mb-4">
                                          <p className="text-sm text-slate-500">
                                            Runner {currentRunnerIndex + 1} of {displayedRunners.length}
                                          </p>
                                        </div>

                                        <div className="w-full bg-slate-200 rounded-full h-2 mb-6">
                                          <div
                                            className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                                            style={{
                                              width: `${((currentRunnerIndex + 1) / displayedRunners.length) * 100}%`,
                                            }}
                                          />
                                        </div>

                                        <div className="flex justify-center mb-6">
                                          <SwipeableRunnerCard 
                                            runner={currentRunner}
                                            mode={cardMode}
                                            showAnalysis={showAllAnalysis}
                                            onSwipeLeft={() => {
                                              if (cardMode === "shortlist") {
                                                // Remove from shortlist
                                                handleShortlistToggle(currentRunner);
                                                
                                                // Navigate to next runner or go back to selection mode
                                                if (displayedRunners.length > 1) {
                                                  const nextIndex = currentRunnerIndex >= displayedRunners.length - 1 
                                                    ? Math.max(0, currentRunnerIndex - 1) 
                                                    : currentRunnerIndex;
                                                  setCurrentRunnerIndex(nextIndex);
                                                } else {
                                                  // No more shortlisted runners
                                                  setShowShortlistOnly(false);
                                                  setCardMode("selection");
                                                  setCurrentRunnerIndex(0);
                                                }
                                              } else {
                                                // Skip in selection mode - always move to next horse
                                                if (currentRunnerIndex < displayedRunners.length - 1) {
                                                  setCurrentRunnerIndex(prev => prev + 1);
                                                } else {
                                                  // Final runner - show message and go to shortlist
                                                  toast({
                                                    title: "All runners reviewed!",
                                                    description: "Time to review your shortlist and make final selections.",
                                                  });
                                                  
                                                  // If there are any shortlisted horses, go to shortlist
                                                  if (raceShortlist.length > 0) {
                                                    setShowShortlistOnly(true);
                                                    setCardMode("shortlist");
                                                    setCurrentRunnerIndex(0);
                                                  } else {
                                                    // No horses in shortlist, return to race selection
                                                    setCurrentView("races");
                                                    setSelectedRace(null);
                                                    toast({
                                                      title: "No horses shortlisted",
                                                      description: "Select another race to review more horses.",
                                                      variant: "destructive"
                                                    });
                                                  }
                                                }
                                              }
                                            }}
                                            onSwipeRight={() => {
                                              if (cardMode === "shortlist") {
                                                // Keep in shortlist - move to next
                                                if (currentRunnerIndex < displayedRunners.length - 1) {
                                                  setCurrentRunnerIndex(prev => prev + 1);
                                                } else {
                                                  setCurrentRunnerIndex(0);
                                                }
                                              } else {
                                                // Add to shortlist in selection mode AND move to next horse
                                                handleShortlistToggle(currentRunner);

                                                if (currentRunnerIndex < displayedRunners.length - 1) {
                                                  setCurrentRunnerIndex(prev => prev + 1);
                                                } else {
                                                  // Final runner - show message and go to shortlist
                                                  toast({
                                                    title: "All runners reviewed!",
                                                    description: "Time to review your shortlist and make final selections.",
                                                  });
                                                  
                                                  // Always go to shortlist since we just added this horse
                                                  setShowShortlistOnly(true);
                                                  setCardMode("shortlist");
                                                  setCurrentRunnerIndex(0);
                                                }
                                              }
                                            }}
                                          />
                                        </div>

                                        <div className="flex justify-center space-x-3">
                                          {showShortlistOnly ? (
                                            // Shortlist navigation
                                            <>
                                              <button
                                                onClick={() => setCurrentRunnerIndex(prev => prev > 0 ? prev - 1 : displayedRunners.length - 1)}
                                                className="px-4 py-2 bg-slate-500 hover:bg-slate-600 text-white rounded-lg font-medium transition-colors"
                                                disabled={displayedRunners.length <= 1}
                                              >
                                                <ArrowLeft className="h-4 w-4 mr-2 inline" />
                                                Previous
                                              </button>
                                              <button
                                                onClick={() => addSelection(currentRunner)}
                                                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
                                              >
                                                <Plus className="h-4 w-4 mr-2 inline" />
                                                Add
                                              </button>
                                              <button
                                                onClick={() => setCurrentRunnerIndex(prev => prev < displayedRunners.length - 1 ? prev + 1 : 0)}
                                                className="px-4 py-2 bg-slate-500 hover:bg-slate-600 text-white rounded-lg font-medium transition-colors"
                                                disabled={displayedRunners.length <= 1}
                                              >
                                                Next
                                                <ArrowRight className="h-4 w-4 ml-2 inline" />
                                              </button>
                                            </>
                                          ) : (
                                            // Regular navigation
                                            <>
                                              <button
                                                onClick={() => setCurrentRunnerIndex(prev => Math.min(prev + 1, displayedRunners.length - 1))}
                                                className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg font-medium transition-colors"
                                              >
                                                <X className="h-4 w-4 mr-2 inline" />
                                                Skip
                                              </button>
                                              <button
                                                onClick={() => addSelection(currentRunner)}
                                                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
                                              >
                                                <Plus className="h-4 w-4 mr-2 inline" />
                                                Add
                                              </button>
                                              <button
                                                onClick={() => handleShortlistToggle(currentRunner)}
                                                className="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg font-medium transition-colors"
                                              >
                                                <Heart className="h-4 w-4 mr-2 inline" />
                                                Shortlist
                                              </button>
                                            </>
                                          )}
                                        </div>
                                      </div>
                                    ) : (
                                      <div className="text-center py-8">
                                        <p className="text-slate-500">No runners available</p>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Betslip Modal */}
                            {showBetslip && (
                              <div className="fixed inset-0 bg-black/50 z-[9999] flex items-end sm:items-center justify-center">
                                <div className="bg-white w-full sm:max-w-lg sm:rounded-t-2xl rounded-t-2xl sm:rounded-2xl max-h-[90vh] overflow-hidden shadow-2xl">

                                  {/* Header */}
                                  <div className="p-4 border-b border-slate-200 flex items-center justify-between">
                                    <h3 className="text-lg font-semibold text-slate-900">Betslip</h3>
                                    <button 
                                      onClick={() => setShowBetslip(false)} 
                                      className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                                    >
                                      <X className="h-5 w-5 text-slate-500" />
                                    </button>
                                  </div>

                                  <div className="overflow-y-auto max-h-[calc(90vh-200px)]">
                                    {/* Selections */}
                                    <div className="p-4">
                                      {selections.length === 0 ? (
                                        <div className="text-center py-8">
                                          <ShoppingCart className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                                          <p className="text-slate-500">No selections yet</p>
                                        </div>
                                      ) : (
                                        <div className="space-y-3">
                                          {selections.map((selection, index) => (
                                            <div key={index} className="bg-slate-50 rounded-lg p-3 border border-slate-200">
                                              {/* Horse and Race Info + Odds */}
                                              <div className="flex items-center justify-between mb-3">
                                                <div>
                                                  <div className="font-medium text-slate-900">{selection.runnerName}</div>
                                                  <div className="text-sm text-slate-500">{selection.raceName} • {selection.raceTime}</div>
                                                </div>
                                                <div className="text-right flex items-center space-x-2">
                                                  <div>
                                                    <div className="text-xs text-slate-500 mb-1">Odds</div>
                                                    <input
                                                      type="text"
                                                      value={selection.odds}
                                                      onChange={(e) => updateSelection(index, 'odds', e.target.value)}
                                                      className="w-16 px-2 py-1 border border-slate-300 rounded text-sm text-center font-bold text-blue-600"
                                                      placeholder="4/6"
                                                    />
                                                  </div>
                                                  <button 
                                                    onClick={() => setSelections(selections.filter((_, i) => i !== index))}
                                                    className="text-xs text-red-500 hover:text-red-700 p-1"
                                                  >
                                                    Remove
                                                  </button>
                                                </div>
                                              </div>

                                              {/* Bet Type */}
                                              <div className="mb-3">
                                                <div className="text-xs text-slate-600 mb-1">Bet Type</div>
                                                <div className="flex gap-3">
                                                  {['win', 'eachway', 'place', 'insure'].map(type => (
                                                    <label key={type} className="flex items-center space-x-1 cursor-pointer">
                                                      <input
                                                        type="radio"
                                                        name={`betType-${index}`}
                                                        value={type}
                                                        checked={selection.betType === type}
                                                        onChange={(e) => updateSelection(index, 'betType', e.target.value)}
                                                        className="w-3 h-3 text-blue-600"
                                                      />
                                                      <span className="text-xs capitalize">{type === 'eachway' ? 'Each Way' : type}</span>
                                                    </label>
                                                  ))}
                                                </div>
                                                {selection.betType === 'insure' && (
                                                  <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded text-xs text-blue-800">
                                                    <strong>Insure Bet:</strong> Win if horse comes 1st, get stake back if horse places (2nd/3rd)
                                                  </div>
                                                )}
                                              </div>







                                              {/* Stake */}
                                              <div className="flex items-center space-x-2">
                                                <span className="text-sm text-slate-600">Stake:</span>
                                                <input 
                                                  type="number" 
                                                  value={selection.stake} 
                                                  onChange={(e) => updateSelection(index, 'stake', Number(e.target.value) || 0)} 
                                                  className="w-20 px-2 py-1 border border-slate-300 rounded text-sm" 
                                                  min="0" 
                                                  step="0.01" 
                                                />
                                                <span className="text-sm text-slate-600">
                                                  → £{calculateReturn(selection).toFixed(2)}
                                                </span>
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  </div>

                                  {/* Footer */}
                                  {selections.length > 0 && (
                                    <div className="p-4 bg-slate-50 border-t border-slate-200">
                                      {/* Summary */}
                                      <div className="flex justify-between items-center mb-3">
                                        <div>
                                          <div className="text-sm text-slate-600">Total Stake</div>
                                          <div className="font-bold text-slate-900">£{totalStake.toFixed(2)}</div>
                                        </div>
                                        <div className="text-right">
                                          <div className="text-sm text-slate-600">Potential Return</div>
                                          <div className="font-bold text-green-600">£{potentialReturn.toFixed(2)}</div>
                                        </div>
                                      </div>

                                      <button 
                                        onClick={() => {
                                          placeBetsMutation.mutate(selections);
                                        }}
                                        disabled={placeBetsMutation.isPending}
                                        className="w-full bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white py-3 rounded-lg font-medium transition-colors"
                                      >
                                        {placeBetsMutation.isPending ? "Placing Bets..." : `Place Bets (${selections.length})`}
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}


                            {/* Manual Bet Modal */}
                            <ManualBetModal
                              isOpen={showManualBetModal}
                              onClose={() => setShowManualBetModal(false)}
                              onSubmit={handleManualBetSubmit}
                            />
                            
                            {/* Shortlist Panel */}
                            <ShortlistPanel
                              isOpen={showShortlistPanel}
                              onClose={() => setShowShortlistPanel(false)}
                            />

                            {/* Floating Betslip Button */}
                            {selections.length > 0 && (
                              <div className="fixed bottom-20 sm:bottom-6 right-6 z-40">
                                <button 
                                  onClick={() => setShowBetslip(true)} 
                                  className="relative bg-blue-600 hover:bg-blue-700 text-white px-4 py-3 rounded-full shadow-lg transition-all duration-200 hover:scale-105"
                                >
                                  <div className="flex items-center space-x-2">
                                    <ShoppingCart className="h-5 w-5" />
                                    <span className="font-semibold">Betslip</span>
                                  </div>
                                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-6 w-6 flex items-center justify-center font-bold">
                                    {selections.length}
                                  </span>
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      }