import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import { Bookmark, Plus, MessageSquare, Trash2, Bell, ChevronDown, ChevronRight, Database, Zap, X, Target } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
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
  { value: 16, label: "1m7f", description: "Extended Middle" },
  { value: 18, label: "2m", description: "Staying" },
  { value: 20, label: "2m2f", description: "Staying" },
  { value: 24, label: "2m6f", description: "Extreme Staying" },
  { value: 28, label: "3m+", description: "Ultra Distance" }
];

const QUICK_COMMENTS = [
  "Promising debut",
  "Strong last run", 
  "Improving form",
  "Good value",
  "Watch for next run",
  "Trainer in form",
  "Needs softer ground",
  "Better over further",
  "Suited by cut in trip",
  "Well handicapped"
];

function getDistanceLabel(furlongs: number) {
  const closest = DISTANCE_RANGES.reduce((prev, curr) => 
    Math.abs(curr.value - furlongs) < Math.abs(prev.value - furlongs) ? curr : prev
  );
  return closest;
}

// Form schemas
const addHorseSchema = z.object({
  name: z.string().min(1, "Horse name is required"),
  trainer: z.string().optional(),
  notes: z.string().optional(),
});

export default function TrackerPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  // State management
  const [expandedHorses, setExpandedHorses] = useState<Set<number>>(new Set());
  const [isAddHorseOpen, setIsAddHorseOpen] = useState(false);
  const [newNotes, setNewNotes] = useState<Record<number, string>>({});
  const [distanceSliders, setDistanceSliders] = useState<Record<number, number>>({});
  const [quickCommentHorse, setQuickCommentHorse] = useState<number | null>(null);
  const [selectedQuickComment, setSelectedQuickComment] = useState("");
  const [quickCommentText, setQuickCommentText] = useState("");

  // Check if we're in demo mode - only for test user
  const isDemoMode = user?.username === "test";

  // Form setup
  const form = useForm<z.infer<typeof addHorseSchema>>({
    resolver: zodResolver(addHorseSchema),
    defaultValues: {
      name: "",
      trainer: "",
      notes: "",
    },
  });

  // Data fetching
  const { data: trackedHorses, isLoading } = useQuery({
    queryKey: ["/api/tracked-horses"],
    enabled: !!user,
  });

  // Mutations
  const addHorseMutation = useMutation({
    mutationFn: async (data: z.infer<typeof addHorseSchema>) => {
      const horseResponse = await apiRequest("/api/horses", {
        method: "POST",
        body: { name: data.name }
      });

      const trackedResponse = await apiRequest("/api/tracked-horses", {
        method: "POST", 
        body: { horseId: horseResponse.id }
      });

      if (data.trainer || data.notes) {
        const noteText = `Trainer: ${data.trainer}${data.notes ? `\n\nNotes: ${data.notes.trim()}` : ''}`;
        await apiRequest("/api/horse-notes", {
          method: "POST",
          body: {
            trackedHorseId: trackedResponse.id,
            note: noteText,
          },
        });
      }

      return { horse: horseResponse, trackedHorse: trackedResponse };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tracked-horses"] });
      form.reset();
      setIsAddHorseOpen(false);
      toast({ title: "Horse added to tracker", description: "You'll receive notifications about this horse's races." });
    },
    onError: (error: any) => {
      toast({ 
        title: "Failed to add horse", 
        description: error.message || "Please try again.",
        variant: "destructive" 
      });
    },
  });

  const addNoteMutation = useMutation({
    mutationFn: async ({ trackedHorseId, note }: { trackedHorseId: number; note: string }) => {
      return apiRequest("/api/horse-notes", {
        method: "POST",
        body: { trackedHorseId, note },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tracked-horses"] });
      setNewNotes(prev => ({ ...prev, [Object.keys(prev)[0] as any]: "" }));
      toast({ title: "Note added", description: "Your note has been saved successfully." });
    },
  });

  const updateDistanceMutation = useMutation({
    mutationFn: async ({ trackedHorseId, distance }: { trackedHorseId: number; distance: number }) => {
      return apiRequest(`/api/tracked-horses/${trackedHorseId}`, {
        method: "PATCH",
        body: { preferredDistance: distance },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tracked-horses"] });
      toast({ title: "Distance preference updated", description: "Optimal distance has been saved." });
    },
  });

  const deleteHorseMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest(`/api/tracked-horses/${id}`, { method: "DELETE" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tracked-horses"] });
      toast({ title: "Horse removed", description: "Horse has been removed from your tracker." });
    },
  });

  // Event handlers
  const onAddHorse = async (data: z.infer<typeof addHorseSchema>) => {
    addHorseMutation.mutate(data);
  };

  const handleAddNote = (trackedHorseId: number, noteText?: string) => {
    const note = noteText || newNotes[trackedHorseId];
    if (!note?.trim()) return;
    
    addNoteMutation.mutate({ trackedHorseId, note: note.trim() });
    setNewNotes(prev => ({ ...prev, [trackedHorseId]: "" }));
  };

  const handleDistanceChange = (trackedHorseId: number, distance: number) => {
    setDistanceSliders(prev => ({ ...prev, [trackedHorseId]: distance }));
    if (!isDemoMode) {
      updateDistanceMutation.mutate({ trackedHorseId, distance });
    }
  };

  // Demo data for when user is not logged in
  const demoData = [
    {
      id: 1,
      horse: { id: 1, name: "Thunder Bay", age: 4 },
      preferredDistance: 12,
      notes: [
        { id: 1, note: "Strong performance at Ascot last time out - stayed on well in the final furlong", createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString() },
        { id: 2, note: "Trainer: J. Smith - targeting Group races this season", createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString() },
        { id: 3, note: "Promising debut - good value for next run", createdAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString() }
      ]
    },
    {
      id: 2,
      horse: { id: 2, name: "Lightning Strike", age: 3 },
      preferredDistance: 8,
      notes: [
        { id: 4, note: "Impressive win at Newmarket - looks a future star", createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString() },
        { id: 5, note: "Trainer: M. Johnson - says horse has improved significantly", createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString() },
        { id: 6, note: "Strong last run - improving form", createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString() }
      ]
    },
    {
      id: 3,
      horse: { id: 3, name: "Desert Wind", age: 5 },
      preferredDistance: 16,
      notes: [
        { id: 7, note: "Better over further - needs step up in trip", createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString() },
        { id: 8, note: "Trainer: S. Williams - planning Cheltenham campaign", createdAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString() }
      ]
    },
    {
      id: 4,
      horse: { id: 4, name: "Golden Arrow", age: 6 },
      preferredDistance: 20,
      notes: [
        { id: 9, note: "Needs softer ground - wait for winter conditions", createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString() },
        { id: 10, note: "Well handicapped - good each-way value", createdAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString() },
        { id: 11, note: "Trainer: D. Brown - patient with this horse", createdAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString() }
      ]
    },
    {
      id: 5,
      horse: { id: 5, name: "Midnight Express", age: 3 },
      preferredDistance: 6,
      notes: [
        { id: 12, note: "Promising debut - watch for next run", createdAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString() },
        { id: 13, note: "Trainer: A. Wilson - very excited about this one", createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString() }
      ]
    }
  ];

  const displayData = isDemoMode ? demoData : (trackedHorses && trackedHorses.length > 0 ? trackedHorses : demoData);

  if (isLoading && !isDemoMode) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="space-y-6">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-32 w-full rounded-xl" />
            ))}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sm:gap-6 mb-6 sm:mb-8">
          <div className="flex items-center space-x-3 sm:space-x-4">
            <div className="bg-blue-600 p-2 sm:p-3 rounded-xl shadow-lg">
              <Bookmark className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900">
                Horse Tracker
              </h1>
              <p className="text-sm sm:text-base text-slate-600 mt-1">
                Track your favorite horses and manage race notes
              </p>
            </div>
            <NotificationBell />
          </div>

          <div className="flex items-center space-x-3 w-full sm:w-auto">
            <Dialog open={isAddHorseOpen} onOpenChange={setIsAddHorseOpen}>
              <DialogTrigger asChild>
                <Button className="flex-1 sm:flex-none bg-blue-600 hover:bg-blue-700 text-white shadow-md px-4 sm:px-6 py-2 sm:py-3">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Horse
                </Button>
              </DialogTrigger>
              <DialogContent className="w-[95vw] max-w-md mx-auto">
                <DialogHeader>
                  <DialogTitle>Add Horse to Tracker</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onAddHorse)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Horse Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter horse name..." {...field} />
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
                          <FormLabel>Trainer (Optional)</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter trainer name..." {...field} />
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
                              placeholder="Add any initial notes about this horse..." 
                              {...field} 
                              rows={3}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="flex space-x-3 pt-4">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsAddHorseOpen(false)}
                        className="flex-1"
                      >
                        Cancel
                      </Button>
                      <Button 
                        type="submit" 
                        disabled={addHorseMutation.isPending}
                        className="flex-1 bg-blue-600 hover:bg-blue-700"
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

        {false ? (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8 sm:p-12 text-center">
            <div className="bg-slate-100 w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center mx-auto mb-4 sm:mb-6">
              <Bookmark className="h-8 w-8 sm:h-10 sm:w-10 text-slate-400" />
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 mb-3">
              No Horses Tracked Yet
            </h3>
            <p className="text-slate-600 mb-6 max-w-md mx-auto leading-relaxed">
              Start building your stable by tracking horses you're interested in. Get notifications about race entries and keep detailed performance notes.
              {isDemoMode && (
                <span className="block mt-3 text-blue-600 text-sm font-medium">
                  You're in demo mode - try adding a horse to see how tracking works!
                </span>
              )}
              {!isDemoMode && trackedHorses && trackedHorses.length === 0 && (
                <span className="block mt-3 text-green-600 text-sm font-medium">
                  Here's some demo data to show you how the tracker works!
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
          <div className="space-y-4 sm:space-y-6">
            {displayData.map((trackedHorse) => {
              const isExpanded = expandedHorses.has(trackedHorse.id);
              const currentDistance = distanceSliders[trackedHorse.id] ?? trackedHorse.preferredDistance ?? 12;
              
              return (
                <div key={trackedHorse.id} className="bg-white rounded-xl shadow-sm border border-slate-200 hover:shadow-md transition-shadow duration-200">
                  <div 
                    className="p-4 sm:p-6 hover:bg-slate-50 cursor-pointer flex items-center justify-between rounded-t-xl transition-colors duration-150"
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
                    <div className="flex items-center space-x-3 sm:space-x-4 flex-1 min-w-0">
                      <div className="bg-blue-100 p-2 sm:p-3 rounded-lg flex-shrink-0">
                        <Target className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-lg sm:text-xl font-bold text-slate-900 truncate">
                          {trackedHorse.horse.name}
                        </h3>
                        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 text-sm text-slate-600">
                          <span>Age: {trackedHorse.horse.age || "Unknown"}</span>
                          <span className="hidden sm:inline">•</span>
                          <span>Optimal: {getDistanceLabel(currentDistance).label}</span>
                          {trackedHorse.notes && trackedHorse.notes.length > 0 && (
                            <>
                              <span className="hidden sm:inline">•</span>
                              <span>{trackedHorse.notes.length} note{trackedHorse.notes.length !== 1 ? 's' : ''}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2 sm:space-x-3 flex-shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isDemoMode) {
                            alert('This is demo mode - login to manage your actual tracked horses');
                            return;
                          }
                          if (confirm('Are you sure you want to remove this horse from your tracker?')) {
                            deleteHorseMutation.mutate(trackedHorse.id);
                          }
                        }}
                        className="text-red-600 hover:text-red-800 hover:bg-red-50 p-2"
                      >
                        <Trash2 className="h-3 w-3 sm:h-4 sm:w-4" />
                      </Button>
                      <ChevronRight 
                        className={`h-4 w-4 sm:h-5 sm:w-5 text-slate-400 transition-transform duration-200 ${
                          isExpanded ? 'rotate-90' : ''
                        }`} 
                      />
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-slate-200 bg-slate-50 p-4 sm:p-6 space-y-4 sm:space-y-6 rounded-b-xl">
                      
                      <div className="bg-white rounded-xl p-4 sm:p-6 border border-slate-200 shadow-sm">
                        <h4 className="text-base sm:text-lg font-bold text-slate-900 mb-4 flex items-center">
                          <Target className="h-4 w-4 sm:h-5 sm:w-5 mr-2 text-blue-600" />
                          Optimal Distance
                        </h4>
                        
                        <div className="space-y-4 sm:space-y-6">
                          <div className="text-center p-3 sm:p-4 bg-blue-50 rounded-lg">
                            <div className="text-xl sm:text-2xl font-bold text-blue-600">
                              {getDistanceLabel(currentDistance).label}
                            </div>
                            <div className="text-xs sm:text-sm text-slate-600">
                              {getDistanceLabel(currentDistance).description}
                            </div>
                          </div>

                          <div className="space-y-3 sm:space-y-4">
                            <div className="flex flex-wrap gap-2">
                              {DISTANCE_RANGES.slice(0, 6).map((distance) => (
                                <button
                                  key={distance.value}
                                  onClick={() => handleDistanceChange(trackedHorse.id, distance.value)}
                                  className={`px-2 py-1 sm:px-3 sm:py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                                    currentDistance === distance.value
                                      ? 'bg-blue-600 text-white'
                                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                                  }`}
                                >
                                  {distance.label}
                                </button>
                              ))}
                            </div>
                            
                            <div className="space-y-2 sm:space-y-3">
                              <div className="flex justify-between text-xs text-slate-500">
                                <span>Sprint</span>
                                <span>Mile</span>
                                <span>Middle</span>
                                <span>Staying</span>
                              </div>
                              <Slider
                                value={[currentDistance]}
                                onValueChange={([value]) => handleDistanceChange(trackedHorse.id, value)}
                                min={5}
                                max={28}
                                step={1}
                                className="w-full"
                              />
                            </div>
                          </div>
                        </div>
                      </div>

                      {trackedHorse.notes && trackedHorse.notes.length > 0 && (
                        <div className="bg-white rounded-xl p-4 sm:p-6 border border-slate-200 shadow-sm">
                          <h4 className="text-base sm:text-lg font-bold text-slate-900 mb-3 sm:mb-4 flex items-center">
                            <MessageSquare className="h-4 w-4 sm:h-5 sm:w-5 mr-2 text-blue-600" />
                            Notes History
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

                      <div className="bg-white rounded-xl p-4 sm:p-6 border border-slate-200 shadow-sm">
                        <h4 className="text-base sm:text-lg font-bold text-slate-900 mb-3 sm:mb-4 flex items-center">
                          <MessageSquare className="h-4 w-4 sm:h-5 sm:w-5 mr-2 text-blue-600" />
                          Add Note
                        </h4>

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
                                <X className="h-3 w-3 sm:h-4 sm:w-4" />
                              </Button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {QUICK_COMMENTS.map((comment) => (
                                <button
                                  key={comment}
                                  onClick={() => {
                                    setSelectedQuickComment(comment);
                                    setQuickCommentText(comment);
                                  }}
                                  className={`text-left p-2 sm:p-3 rounded-lg border transition-colors text-xs sm:text-sm ${
                                    selectedQuickComment === comment
                                      ? 'bg-blue-100 border-blue-300 text-blue-800'
                                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                                  }`}
                                >
                                  {comment}
                                </button>
                              ))}
                            </div>

                            {selectedQuickComment && (
                              <div className="space-y-2 sm:space-y-3">
                                <Textarea
                                  value={quickCommentText}
                                  onChange={(e) => setQuickCommentText(e.target.value)}
                                  placeholder="Add additional notes..."
                                  className="w-full text-sm"
                                  rows={2}
                                />
                                <div className="flex justify-end space-x-2">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                      setQuickCommentHorse(null);
                                      setSelectedQuickComment("");
                                      setQuickCommentText("");
                                    }}
                                    className="text-xs sm:text-sm"
                                  >
                                    Cancel
                                  </Button>
                                  <Button
                                    size="sm"
                                    onClick={() => {
                                      if (quickCommentText.trim()) {
                                        handleAddNote(trackedHorse.id, quickCommentText.trim());
                                        setQuickCommentHorse(null);
                                        setSelectedQuickComment("");
                                        setQuickCommentText("");
                                      }
                                    }}
                                    className="bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm"
                                    disabled={isDemoMode}
                                  >
                                    Add Note
                                  </Button>
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setQuickCommentHorse(trackedHorse.id)}
                            className="mb-4 sm:mb-6 text-blue-600 border-blue-200 hover:bg-blue-50 text-xs sm:text-sm"
                          >
                            <Zap className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                            Quick Comment
                          </Button>
                        )}

                        <div className="space-y-3 sm:space-y-4">
                          <Textarea
                            placeholder="Add detailed notes about this horse..."
                            value={newNotes[trackedHorse.id] || ""}
                            onChange={(e) => setNewNotes(prev => ({ ...prev, [trackedHorse.id]: e.target.value }))}
                            rows={3}
                            className="w-full text-sm"
                          />
                          <Button
                            onClick={() => handleAddNote(trackedHorse.id)}
                            disabled={!newNotes[trackedHorse.id]?.trim() || isDemoMode}
                            className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white text-sm"
                          >
                            <MessageSquare className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                            {isDemoMode ? "Demo Mode" : "Add Note"}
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