import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import { Bookmark, Plus, MessageSquare, Trash2, Bell, ChevronDown, ChevronRight, Database, Zap } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { formatDate } from "@/lib/utils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { NotificationBell } from "@/components/notification-bell";
import { type TrackedHorseWithDetails } from "@shared/schema";

// Distance preferences mapping
const DISTANCE_RANGES = [
  { value: 5, label: "5f", description: "Sprint" },
  { value: 6, label: "6f", description: "Sprint" },
  { value: 7, label: "7f", description: "Sprint" },
  { value: 8, label: "1m", description: "Mile" },
  { value: 10, label: "1m2f", description: "Extended Mile" },
  { value: 12, label: "1m4f", description: "Middle Distance" },
  { value: 14, label: "1m6f", description: "Middle Distance" },
  { value: 16, label: "2m", description: "Staying" },
  { value: 18, label: "2m2f", description: "Staying" },
  { value: 20, label: "2m4f", description: "Extended Staying" },
  { value: 24, label: "3m", description: "Marathon" },
  { value: 28, label: "3m4f+", description: "Extreme Distance" }
];

const getDistanceLabel = (value: number) => {
  const closest = DISTANCE_RANGES.reduce((prev, curr) => 
    Math.abs(curr.value - value) < Math.abs(prev.value - value) ? curr : prev
  );
  return closest;
};

// Quick comment templates
const QUICK_COMMENTS = [
  {
    category: "Performance",
    options: [
      "Strong finish - gaining ground late",
      "Struggled in heavy ground",
      "Excellent jump - cleared everything cleanly",
      "Lost ground at the start",
      "Pulled up - appeared to be in distress",
      "Won easily - had more in reserve",
      "Dead heat finish - very close call",
      "Faded in the final furlong"
    ]
  },
  {
    category: "Conditions",
    options: [
      "Loves firm ground - best on good to firm",
      "Goes well in soft conditions",
      "Prefers left-handed tracks",
      "Suits longer distances",
      "Better over shorter trips",
      "Track specialist - runs well here",
      "Needs cut in the ground",
      "Goes well fresh - long gap since last run"
    ]
  },
  {
    category: "Form & Fitness",
    options: [
      "Coming back to form after layoff",
      "Peak fitness - multiple recent runs",
      "Improving with each run this season",
      "May need this run - first time out",
      "Looks well at home - trainer confident",
      "Dropped in grade - should be competitive",
      "Stepped up in class - big test today",
      "Consistent performer - rarely runs badly"
    ]
  },
  {
    category: "Betting & Value",
    options: [
      "Good each-way value at current odds",
      "Heavily backed - significant market support",
      "Drifting in the market - something amiss?",
      "Overlay at current price",
      "Short price but hard to oppose",
      "Interesting at bigger odds",
      "Market leader for good reason",
      "Dark horse - could surprise at odds"
    ]
  }
];

// Demo data - doesn't affect database
const DEMO_DATA: TrackedHorseWithDetails[] = [
  {
    id: -1,
    userId: -1,
    horseId: -1,
    createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    preferredDistance: 12, // 1m4f - middle distance
    horse: {
      id: -1,
      name: "Thunder Strike",
      age: 5,
      weight: "9-2",
      form: "1-2-1",
    },
    horseNotes: [
      {
        id: -1,
        trackedHorseId: -1,
        note: "Trainer: John Smith\n\nInitial tracking: Strong performer on firm ground, watch for upcoming races at Newmarket.",
        createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: -2,
        trackedHorseId: -1,
        note: "Great run in last race - finished 2nd but was gaining fast at the end. Could be one to watch next time.",
        createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      }
    ],
    notes: [
      {
        id: -1,
        trackedHorseId: -1,
        note: "Trainer: John Smith\n\nInitial tracking: Strong performer on firm ground, watch for upcoming races at Newmarket.",
        createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: -2,
        trackedHorseId: -1,
        note: "Great run in last race - finished 2nd but was gaining fast at the end. Could be one to watch next time.",
        createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      }
    ]
  },
  {
    id: -2,
    userId: -1,
    horseId: -2,
    createdAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
    preferredDistance: 8, // 1m - miler
    horse: {
      id: -2,
      name: "Midnight Express",
      age: 4,
      weight: "8-12",
      form: "3-1-4",
    },
    horseNotes: [
      {
        id: -3,
        trackedHorseId: -2,
        note: "Trainer: Sarah Johnson\n\nYoung horse with potential, first season racing. Good bloodlines.",
        createdAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
      }
    ],
    notes: [
      {
        id: -3,
        trackedHorseId: -2,
        note: "Trainer: Sarah Johnson\n\nYoung horse with potential, first season racing. Good bloodlines.",
        createdAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
      }
    ]
  }
];

// Form schema for adding a horse
const addHorseSchema = z.object({
  name: z.string().min(1, "Horse name is required"),
  trainer: z.string().min(1, "Trainer is required"),
  notes: z.string().optional(),
});

type AddHorseForm = z.infer<typeof addHorseSchema>;

export default function Tracker() {
  const [newNotes, setNewNotes] = useState<Record<number, string>>({});
  const [expandedHorses, setExpandedHorses] = useState<Set<number>>(new Set());
  const [isAddHorseOpen, setIsAddHorseOpen] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(true); // Start in demo mode
  const [demoData, setDemoData] = useState<TrackedHorseWithDetails[]>(DEMO_DATA);
  const [quickCommentHorse, setQuickCommentHorse] = useState<number | null>(null);
  const [selectedQuickComment, setSelectedQuickComment] = useState<string>("");
  const [quickCommentText, setQuickCommentText] = useState<string>("");
  // Initialize distance sliders with demo data values
  const [distanceSliders, setDistanceSliders] = useState<Record<number, number>>(() => {
    const initial: Record<number, number> = {};
    DEMO_DATA.forEach(horse => {
      if (horse.preferredDistance) {
        initial[horse.id] = horse.preferredDistance;
      }
    });
    return initial;
  });
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const { user } = useAuth();

  const currentUserId = user?.id;

  // Form for adding horses
  const form = useForm<AddHorseForm>({
    resolver: zodResolver(addHorseSchema),
    defaultValues: {
      name: "",
      trainer: "",
      notes: "",
    },
  });

  // Fetch tracked horses (only when not in demo mode)
  const { data: trackedHorses, isLoading } = useQuery<TrackedHorseWithDetails[]>({
    queryKey: ["/api/tracked-horses", currentUserId],
    queryFn: async () => {
      const response = await fetch(`/api/tracked-horses/${currentUserId}`);
      if (!response.ok) throw new Error('Failed to fetch tracked horses');
      return response.json();
    },
    enabled: !!currentUserId && !isDemoMode,
  });

  // Get the data to display (demo or real)
  const displayData = isDemoMode ? demoData : trackedHorses;

  // Demo-safe mutations
  const updateDistanceMutation = useMutation({
    mutationFn: async ({ trackedHorseId, distance }: { trackedHorseId: number; distance: number }) => {
      if (isDemoMode) {
        await new Promise(resolve => setTimeout(resolve, 300));
        setDemoData(prevData => 
          prevData.map(horse => 
            horse.id === trackedHorseId 
              ? { ...horse, preferredDistance: distance }
              : horse
          )
        );
        return { success: true };
      } else {
        return apiRequest("PUT", `/api/tracked-horses/${trackedHorseId}/distance`, {
          preferredDistance: distance,
        });
      }
    },
    onSuccess: (_, variables) => {
      if (!isDemoMode) {
        queryClient.invalidateQueries({ queryKey: ["/api/tracked-horses", currentUserId] });
      }
      const distanceInfo = getDistanceLabel(variables.distance);
      toast({
        title: "Distance Preference Updated",
        description: `Set to ${distanceInfo.label} (${distanceInfo.description})`,
      });
    },
  });

  const addNoteMutation = useMutation({
    mutationFn: async ({ trackedHorseId, note }: { trackedHorseId: number; note: string }) => {
      if (isDemoMode) {
        await new Promise(resolve => setTimeout(resolve, 500));
        setDemoData(prevData => 
          prevData.map(horse => {
            if (horse.id === trackedHorseId) {
              const newNote = {
                id: Math.min(...horse.notes.map(n => n.id)) - 1,
                trackedHorseId,
                note,
                createdAt: new Date().toISOString(),
              };
              return {
                ...horse,
                notes: [...horse.notes, newNote],
                horseNotes: [...horse.horseNotes, newNote],
              };
            }
            return horse;
          })
        );
        return { success: true };
      } else {
        return apiRequest("POST", "/api/horse-notes", {
          trackedHorseId,
          note,
        });
      }
    },
    onSuccess: (_, variables) => {
      setNewNotes(prev => ({ ...prev, [variables.trackedHorseId]: "" }));
      if (!isDemoMode) {
        queryClient.invalidateQueries({ queryKey: ["/api/tracked-horses", currentUserId] });
      }
      toast({
        title: "Note Added",
        description: isDemoMode 
          ? "Demo note added (not saved to database)." 
          : "Your note has been saved successfully.",
      });
    },
  });

  const untrackHorseMutation = useMutation({
    mutationFn: async (trackedHorseId: number) => {
      if (isDemoMode) {
        await new Promise(resolve => setTimeout(resolve, 500));
        setDemoData(prevData => prevData.filter(horse => horse.id !== trackedHorseId));
        return { success: true };
      } else {
        return apiRequest("DELETE", `/api/tracked-horses/${trackedHorseId}/${currentUserId}`);
      }
    },
    onSuccess: () => {
      if (!isDemoMode) {
        queryClient.invalidateQueries({ queryKey: ["/api/tracked-horses", currentUserId] });
      }
      toast({
        title: "Horse Untracked",
        description: isDemoMode 
          ? "Demo horse removed (database not affected)." 
          : "Horse has been removed from your tracking list.",
      });
    },
  });

  const addHorseMutation = useMutation({
    mutationFn: async (data: AddHorseForm) => {
      if (isDemoMode) {
        await new Promise(resolve => setTimeout(resolve, 1000));

        const newHorseId = Math.min(...demoData.map(h => h.id)) - 1;
        const newTrackedHorseId = Math.min(...demoData.map(h => h.id)) - 1;

        const noteText = `Trainer: ${data.trainer}${data.notes ? `\n\nNotes: ${data.notes.trim()}` : ''}`;
        const newNote = {
          id: newTrackedHorseId - 1,
          trackedHorseId: newTrackedHorseId,
          note: noteText,
          createdAt: new Date().toISOString(),
        };

        const newHorse: TrackedHorseWithDetails = {
          id: newTrackedHorseId,
          userId: -1,
          horseId: newHorseId,
          createdAt: new Date().toISOString(),
          preferredDistance: 12,
          horse: {
            id: newHorseId,
            name: data.name,
            age: 4,
            weight: "9-0",
            form: "0-0-0",
          },
          horseNotes: [newNote],
          notes: [newNote],
        };

        setDemoData(prevData => [...prevData, newHorse]);
        return { horse: newHorse.horse, trackedHorse: newHorse };
      } else {
        // Real API calls
        const horseResponse = await fetch("/api/horses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: data.name,
            age: 4,
            weight: "9-0",
            form: "0-0-0",
          }),
        });
        const horse = await horseResponse.json();

        const trackedHorseResponse = await fetch("/api/tracked-horses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: currentUserId,
            horseId: horse.id,
          }),
        });
        const trackedHorse = await trackedHorseResponse.json();

        const noteText = `Trainer: ${data.trainer}${data.notes ? `\n\nNotes: ${data.notes.trim()}` : ''}`;
        await fetch("/api/horse-notes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            trackedHorseId: trackedHorse.id,
            note: noteText,
          }),
        });

        return { horse, trackedHorse };
      }
    },
    onSuccess: () => {
      if (!isDemoMode) {
        queryClient.invalidateQueries({ queryKey: ["/api/tracked-horses", currentUserId] });
      }
      form.reset();
      setIsAddHorseOpen(false);
      toast({
        title: "Horse Added",
        description: isDemoMode 
          ? "Demo horse added (not saved to database)." 
          : "Horse has been added to your tracking list.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || "Failed to add horse. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleUpdateDistance = (trackedHorseId: number, distance: number) => {
    updateDistanceMutation.mutate({ trackedHorseId, distance });
  };

  const handleAddQuickComment = (trackedHorseId: number) => {
    let finalComment = selectedQuickComment;
    if (quickCommentText.trim()) {
      finalComment += ` - ${quickCommentText.trim()}`;
    }

    if (!finalComment.trim()) {
      toast({
        title: "Error",
        description: "Please select a quick comment or enter custom text.",
        variant: "destructive",
      });
      return;
    }

    addNoteMutation.mutate({ 
      trackedHorseId, 
      note: finalComment 
    });

    setQuickCommentHorse(null);
    setSelectedQuickComment("");
    setQuickCommentText("");
  };

  const handleAddNote = (trackedHorseId: number) => {
    const note = newNotes[trackedHorseId]?.trim();
    if (!note) {
      toast({
        title: "Error",
        description: "Please enter a note before saving.",
        variant: "destructive",
      });
      return;
    }

    addNoteMutation.mutate({ trackedHorseId, note });
  };

  const handleUntrackHorse = (trackedHorseId: number, horseName: string) => {
    if (confirm(`Are you sure you want to stop tracking ${horseName}?`)) {
      untrackHorseMutation.mutate(trackedHorseId);
    }
  };

  const handleAddHorse = (data: AddHorseForm) => {
    addHorseMutation.mutate(data);
  };

  const toggleDemoMode = () => {
    setIsDemoMode(!isDemoMode);
    if (!isDemoMode) {
      setDemoData(DEMO_DATA);
      toast({
        title: "Demo Mode Enabled",
        description: "You're now viewing demo data. Changes won't affect your database.",
      });
    } else {
      toast({
        title: "Demo Mode Disabled",
        description: "You're now viewing live data.",
      });
    }
  };

  if (isLoading && !isDemoMode) {
    return (
      <div className="pb-20">
        <div className="p-4 space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-64 w-full" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="pb-20 bg-gradient-to-b from-slate-50 to-white min-h-screen">
      <main className="p-4 max-w-6xl mx-auto">
        {/* Header Section */}
        <div className="mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center space-x-3">
              <div className="bg-blue-100 p-2 rounded-lg">
                <Bookmark className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                  Horse Tracker
                </h1>
                <p className="text-sm sm:text-base text-slate-600">
                  Monitor your favorite horses
                </p>
                {isDemoMode && (
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800 mt-1">
                    <Zap className="h-3 w-3 mr-1" />
                    Demo Mode
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={toggleDemoMode}
                className="flex items-center space-x-1 border-slate-200 hover:bg-slate-50 text-xs sm:text-sm"
              >
                <Database className="h-3 w-3 sm:h-4 sm:w-4" />
                <span className="hidden sm:inline">{isDemoMode ? "Exit Demo" : "Demo Mode"}</span>
                <span className="sm:hidden">{isDemoMode ? "Exit" : "Demo"}</span>
              </Button>

              <Dialog open={isAddHorseOpen} onOpenChange={setIsAddHorseOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm px-3 py-2">
                    <Plus className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                    <span className="hidden sm:inline">Add Horse</span>
                    <span className="sm:hidden">Add</span>
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>
                    Add Horse to Tracker
                    {isDemoMode && (
                      <span className="text-sm font-normal text-blue-600 dark:text-blue-400 block">
                        (Demo mode - won't save to database)
                      </span>
                    )}
                  </DialogTitle>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(handleAddHorse)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Horse Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter horse name" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="trainer"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Trainer</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter trainer name" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="notes"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Initial Notes (Optional)</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Why are you tracking this horse?"
                              className="min-h-[80px]"
                              {...field}
                              value={field.value || ""}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="flex justify-end space-x-2 pt-4">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsAddHorseOpen(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={addHorseMutation.isPending}
                        className="bg-racing-blue hover:bg-blue-700 text-white"
                      >
                        {addHorseMutation.isPending ? "Adding..." : "Add Horse"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {!displayData || displayData.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center">
            <div className="bg-slate-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
              <Bookmark className="h-10 w-10 text-slate-400" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-3">
              No Horses Tracked Yet
            </h3>
            <p className="text-slate-600 mb-6 max-w-md mx-auto leading-relaxed">
              Start building your stable by tracking horses you're interested in. Get notifications about race entries and keep detailed performance notes.
              {isDemoMode && (
                <span className="block mt-3 text-blue-600 text-sm font-medium">
                  You're in demo mode - try adding a horse to see how tracking works!
                </span>
              )}
            </p>
            <Button 
              className="bg-blue-600 hover:bg-blue-700 text-white shadow-md px-6 py-3"
              onClick={() => setIsAddHorseOpen(true)}
            >
              <Plus className="h-4 w-4 mr-2" />
              Track Your First Horse
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            {displayData.map((trackedHorse) => {
              const isExpanded = expandedHorses.has(trackedHorse.id);
              return (
                <div key={trackedHorse.id} className="bg-white rounded-xl shadow-sm border border-slate-200 hover:shadow-md transition-shadow duration-200">
                  {/* Horse Header */}
                  <div 
                    className="p-6 hover:bg-slate-50 cursor-pointer flex items-center justify-between rounded-t-xl transition-colors duration-150"
                    onClick={() => {
                      const newExpanded = new Set(expandedHorses);
                      if (isExpanded) {
                        newExpanded.delete(trackedHorse.id);
                      } else {
                        newExpanded.add(trackedHorse.id);
                      }
                      setExpandedHorses(newExpanded);
                    }}
                  >
                    <div className="flex items-center space-x-4">
                      <div className="bg-blue-100 p-2 rounded-lg">
                        {isExpanded ? (
                          <ChevronDown className="h-5 w-5 text-blue-600" />
                        ) : (
                          <ChevronRight className="h-5 w-5 text-blue-600" />
                        )}
                      </div>
                      <div>
                        <div className="text-xl font-bold text-slate-900 mb-1">
                          {trackedHorse.horse.name}
                        </div>
                        <div className="space-y-2 text-sm text-slate-600">
                          <div className="flex flex-col sm:flex-row sm:items-center sm:space-x-4 space-y-1 sm:space-y-0">
                            <div className="flex items-center space-x-2">
                              <span className="font-medium text-slate-500">Trainer:</span>
                              <span className="text-slate-700 font-medium">
                                {(() => {
                                  if (Array.isArray(trackedHorse.horseNotes) && trackedHorse.horseNotes.length > 0) {
                                    for (const note of trackedHorse.horseNotes) {
                                      const trainerMatch = note.note.match(/Trainer:\s*([^\n]+)/i);
                                      if (trainerMatch) {
                                        return trainerMatch[1].trim();
                                      }
                                    }
                                  }
                                  return 'Not specified';
                                })()}
                              </span>
                            </div>
                            {trackedHorse.preferredDistance && (
                              <div className="flex items-center space-x-2">
                                <span className="font-medium text-slate-500">Distance:</span>
                                <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-md text-xs font-semibold">
                                  {getDistanceLabel(trackedHorse.preferredDistance).label}
                                </span>
                              </div>
                            )}
                          </div>
                          <div className="flex items-center space-x-2">
                            <span className="font-medium text-slate-500">Tracked:</span>
                            <span className="text-slate-700">
                              {formatDate(new Date(trackedHorse.createdAt))}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleUntrackHorse(trackedHorse.id, trackedHorse.horse.name);
                        }}
                        className="text-slate-400 hover:text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Expanded Content */}
                  {isExpanded && (
                    <div className="border-t border-slate-200 bg-slate-50 p-4 sm:p-6 space-y-4 sm:space-y-6 rounded-b-xl">

                      {/* Distance Preference Slider */}
                      <div className="bg-white rounded-xl p-4 sm:p-6 border border-slate-200 shadow-sm">
                        <h4 className="text-base sm:text-lg font-bold text-slate-900 mb-4 flex items-center">
                          🎯 Optimal Distance
                        </h4>

                        <div className="space-y-4 sm:space-y-6">
                          {/* Current distance display */}
                          <div className="text-center p-3 sm:p-4 bg-blue-50 rounded-lg">
                            {(() => {
                              const currentDistance = distanceSliders[trackedHorse.id] ?? trackedHorse.preferredDistance ?? 12;
                              const distanceInfo = getDistanceLabel(currentDistance);
                              return (
                                <div>
                                  <div className="text-xl sm:text-2xl font-bold text-blue-600">
                                    {distanceInfo.label}
                                  </div>
                                  <div className="text-xs sm:text-sm text-slate-600">
                                    {distanceInfo.description}
                                  </div>
                                </div>
                              );
                            })()}
                          </div>

                          {/* Mobile-friendly distance buttons for easier selection */}
                          <div className="block sm:hidden">
                            <div className="grid grid-cols-3 gap-2 mb-4">
                              {DISTANCE_RANGES.filter((_, index) => index % 2 === 0).map((distance) => {
                                const isSelected = (distanceSliders[trackedHorse.id] ?? trackedHorse.preferredDistance ?? 12) === distance.value;
                                return (
                                  <button
                                    key={distance.value}
                                    onClick={() => {
                                      setDistanceSliders(prev => ({ ...prev, [trackedHorse.id]: distance.value }));
                                      handleUpdateDistance(trackedHorse.id, distance.value);
                                    }}
                                    className={`p-2 rounded-lg text-xs font-medium transition-colors ${
                                      isSelected 
                                        ? 'bg-blue-600 text-white' 
                                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                    }`}
                                  >
                                    <div>{distance.label}</div>
                                    <div className="text-xs opacity-75">{distance.description}</div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Desktop slider */}
                          <div className="hidden sm:block space-y-4">
                            {/* Slider labels */}
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-slate-600">Sprint</span>
                              <span className="text-slate-600">Marathon</span>
                            </div>

                            {/* Slider */}
                            <div className="relative px-2">
                              <input
                                type="range"
                                min="5"
                                max="28"
                                step="1"
                                value={distanceSliders[trackedHorse.id] ?? trackedHorse.preferredDistance ?? 12}
                                onChange={(e) => {
                                  const newDistance = parseInt(e.target.value);
                                  setDistanceSliders(prev => ({ ...prev, [trackedHorse.id]: newDistance }));
                                }}
                                onMouseUp={(e) => {
                                  const newDistance = parseInt(e.currentTarget.value);
                                  const validDistances = DISTANCE_RANGES.map(d => d.value);
                                  const closest = validDistances.reduce((prev, curr) => 
                                    Math.abs(curr - newDistance) < Math.abs(prev - newDistance) ? curr : prev
                                  );
                                  setDistanceSliders(prev => ({ ...prev, [trackedHorse.id]: closest }));
                                  handleUpdateDistance(trackedHorse.id, closest);
                                }}
                                className="w-full h-3 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                              />
                            </div>

                            {/* Distance markers */}
                            <div className="relative text-xs text-slate-500 h-6">
                              {DISTANCE_RANGES.filter((_, index) => index % 2 === 0).map((distance) => (
                                <span
                                  key={distance.value}
                                  className="absolute transform -translate-x-1/2 text-xs whitespace-nowrap"
                                  style={{
                                    left: `${((distance.value - 5) / (28 - 5)) * 100}%`
                                  }}
                                >
                                  {distance.label}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>

                          {/* Slider labels */}
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-slate-600">Sprint</span>
                            <span className="text-slate-600">Marathon</span>
                          </div>

                          {/* Slider */}
                          <div className="relative px-2">
                            <input
                              type="range"
                              min="5"
                              max="28"
                              step="1"
                              value={distanceSliders[trackedHorse.id] ?? trackedHorse.preferredDistance ?? 12}
                              onChange={(e) => {
                                const newDistance = parseInt(e.target.value);
                                setDistanceSliders(prev => ({ ...prev, [trackedHorse.id]: newDistance }));
                              }}
                              onMouseUp={(e) => {
                                const newDistance = parseInt(e.currentTarget.value);
                                // Find the closest valid distance step
                                const validDistances = DISTANCE_RANGES.map(d => d.value);
                                const closest = validDistances.reduce((prev, curr) => 
                                  Math.abs(curr - newDistance) < Math.abs(prev - newDistance) ? curr : prev
                                );
                                setDistanceSliders(prev => ({ ...prev, [trackedHorse.id]: closest }));
                                handleUpdateDistance(trackedHorse.id, closest);
                              }}
                              className="w-full h-3 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                            />
                          </div>

                          {/* Distance markers positioned to match slider */}
<div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 px-2 relative h-4">
                            {/* Comprehensive racing distances */}
                            {[
                              { value: 5, label: "5f" },
                              { value: 6, label: "6f" },
                              { value: 7, label: "7f" },
                              { value: 8, label: "1m" },
                              { value: 10, label: "1m2f" },
                              { value: 12, label: "1m4f" },
                              { value: 14, label: "1m6f" },
                              { value: 16, label: "2m" },
                              { value: 18, label: "2m2f" },
                              { value: 20, label: "2m4f" },
                              { value: 22, label: "2m6f" },
                              { value: 24, label: "3m" },
                              { value: 28, label: "3m+" }
                            ].map(distance => (
                              <span 
                                key={distance.value}
                                className="absolute transform -translate-x-1/2 text-xs whitespace-nowrap"
                                style={{
                                  left: `${((distance.value - 5) / (28 - 5)) * 100}%`
                                }}
                              >
                                {distance.label}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Notes Timeline */}
                      {trackedHorse.notes && Array.isArray(trackedHorse.notes) && trackedHorse.notes.length > 0 && (
                        <div className="bg-white rounded-xl p-4 sm:p-6 border border-slate-200 shadow-sm">
                          <h4 className="text-base sm:text-lg font-bold text-slate-900 mb-3 sm:mb-4 flex items-center">
                            📝 Notes Timeline
                          </h4>
                          <div className="space-y-2 sm:space-y-3 max-h-64 sm:max-h-80 overflow-y-auto">
                            {trackedHorse.notes
                              .filter(note => !note.note.toLowerCase().includes('trainer:'))
                              .map((note, index) => (
                              <div key={note.id || index} className="bg-slate-50 rounded-lg p-3 sm:p-4 border border-slate-200">
                                <div className="text-sm text-slate-700 mb-2 leading-relaxed">
                                  {note.note}
                                </div>
                                <div className="text-xs text-slate-500">
                                  {formatDate(new Date(note.createdAt))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Add Note Section */}
                      <div className="bg-white rounded-xl p-4 sm:p-6 border border-slate-200 shadow-sm">
                        <h4 className="text-base sm:text-lg font-bold text-slate-900 mb-3 sm:mb-4 flex items-center">
                          <MessageSquare className="h-4 sm:h-5 w-4 sm:w-5 mr-2 text-blue-600" />
                          Add Note
                        </h4>

                        {/* Quick Comment Section */}
                        {quickCommentHorse === trackedHorse.id ? (
                          <div className="space-y-3 sm:space-y-4 mb-4 sm:mb-6 p-3 sm:p-4 bg-blue-50 rounded-lg border border-blue-200">
                            <div className="flex items-center justify-between">
                              <h5 className="text-sm font-medium text-blue-900">
                                Quick Comments
                              </h5>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setQuickCommentHorse(null);
                                  setSelectedQuickComment("");
                                  setQuickCommentText("");
                                }}
                                className="text-blue-600 hover:text-blue-800 p-1"
                              >
                                Cancel
                              </Button>
                            </div>

                            {/* Mobile-optimized quick comments */}
                            <div className="space-y-3 max-h-64 overflow-y-auto">
                              {QUICK_COMMENTS.map((category) => (
                                <div key={category.category}>
                                  <h6 className="text-xs sm:text-sm font-medium text-blue-800 mb-2 sticky top-0 bg-blue-50 py-1">
                                    {category.category}
                                  </h6>
                                  <div className="grid grid-cols-1 gap-2">
                                    {category.options.map((option) => (
                                      <button
                                        key={option}
                                        onClick={() => setSelectedQuickComment(option)}
                                        className={`text-left text-xs sm:text-sm p-2 sm:p-3 rounded-lg border transition-colors ${
                                          selectedQuickComment === option
                                            ? "bg-blue-200 border-blue-300 text-blue-900"
                                            : "bg-white border-slate-200 text-slate-700 hover:bg-blue-50"
                                        }`}
                                      >
                                        {option}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>

                            {selectedQuickComment && (
                              <div className="space-y-3">
                                <div className="text-xs sm:text-sm font-medium text-blue-900 p-2 bg-blue-100 rounded">
                                  Selected: "{selectedQuickComment}"
                                </div>
                                <Textarea
                                  placeholder="Add additional notes (optional)..."
                                  value={quickCommentText}
                                  onChange={(e) => setQuickCommentText(e.target.value)}
                                  className="min-h-[60px] sm:min-h-[80px] text-sm"
                                />
                              </div>
                            )}

                            <div className="flex justify-end">
                              <Button
                                onClick={() => handleAddQuickComment(trackedHorse.id)}
                                disabled={!selectedQuickComment || addNoteMutation.isPending}
                                className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-3 py-2"
                                size="sm"
                              >
                                <MessageSquare className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                                {addNoteMutation.isPending ? "Adding..." : "Add Comment"}
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="mb-3 sm:mb-4">
                            <Button
                              onClick={() => setQuickCommentHorse(trackedHorse.id)}
                              variant="outline"
                              className="border-blue-200 text-blue-600 hover:bg-blue-50 w-full sm:w-auto text-sm"
                              size="sm"
                            >
                              <Zap className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                              Quick Comment
                            </Button>
                          </div>
                        )}

                        {/* Regular Note Section */}
                        <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3">
                          <Textarea
                            placeholder="Add a custom note about this horse..."
                            value={newNotes[trackedHorse.id] || ""}
                            onChange={(e) => setNewNotes(prev => ({ ...prev, [trackedHorse.id]: e.target.value }))}
                            className="flex-1 min-h-[60px] sm:min-h-[80px] text-sm"
                          />
                          <Button
                            onClick={() => handleAddNote(trackedHorse.id)}
                            disabled={!newNotes[trackedHorse.id]?.trim() || addNoteMutation.isPending}
                            className="bg-blue-600 hover:bg-blue-700 text-white w-full sm:w-auto sm:self-end text-sm"
                            size="sm"
                          >
                            <MessageSquare className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                            Add Note
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}