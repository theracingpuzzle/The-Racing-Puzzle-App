import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { type TrackedHorseWithDetails } from "@shared/schema";
import { Plus, Star, MessageSquare, Trash2, Target, ChevronDown, ChevronRight, Calendar, TrendingUp, Database, Filter } from "lucide-react";
import { formatDate } from "@/lib/utils";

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
  "Promising debut", "Strong last run", "Improving form", "Good value",
  "Watch for next run", "Trainer in form", "Needs softer ground", 
  "Better over further", "Suited by cut in trip", "Well handicapped"
];

function getDistanceLabel(furlongs: number) {
  const closest = DISTANCE_RANGES.reduce((prev, curr) => 
    Math.abs(curr.value - furlongs) < Math.abs(prev.value - furlongs) ? curr : prev
  );
  return closest;
}

const addHorseSchema = z.object({
  name: z.string().min(1, "Horse name is required"),
  trainer: z.string().optional(),
  notes: z.string().optional(),
});

export default function TrackerPage() {
  const { toast } = useToast();
  
  // State management
  const [expandedHorses, setExpandedHorses] = useState<Set<number>>(new Set());
  const [isAddHorseOpen, setIsAddHorseOpen] = useState(false);
  const [newNotes, setNewNotes] = useState<Record<number, string>>({});
  const [distanceSliders, setDistanceSliders] = useState<Record<number, number>>({});
  const [quickCommentHorse, setQuickCommentHorse] = useState<number | null>(null);

  // Form setup
  const form = useForm<z.infer<typeof addHorseSchema>>({
    resolver: zodResolver(addHorseSchema),
    defaultValues: { name: "", trainer: "", notes: "" },
  });

  // Data fetching
  const { data: trackedHorses = [], isLoading } = useQuery<TrackedHorseWithDetails[]>({
    queryKey: ["/api/tracked-horses"],
  });

  // Mutations
  const addHorseMutation = useMutation({
    mutationFn: async (data: z.infer<typeof addHorseSchema>) => {
      const horseRes = await apiRequest("POST", "/api/horses", { 
        name: data.name, 
        age: 4, 
        form: "", 
        weight: "9-0" 
      });
      const horse = await horseRes.json();

      const trackedRes = await apiRequest("POST", "/api/tracked-horses", { 
        userId: 1, 
        horseId: horse.id,
        trainerName: data.trainer || ""
      });
      const trackedHorse = await trackedRes.json();

      if (data.notes) {
        await apiRequest("POST", "/api/horse-notes", {
          trackedHorseId: trackedHorse.id,
          note: data.notes,
        });
      }

      return { horse, trackedHorse };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tracked-horses"] });
      form.reset();
      setIsAddHorseOpen(false);
      toast({ title: "Horse added", description: "Horse has been added to your tracker." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to add horse.", variant: "destructive" });
    }
  });

  const addNoteMutation = useMutation({
    mutationFn: async ({ trackedHorseId, note }: { trackedHorseId: number; note: string }) => {
      return apiRequest("POST", "/api/horse-notes", { trackedHorseId, note });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tracked-horses"] });
      setNewNotes({});
      toast({ title: "Note added", description: "Your note has been saved." });
    },
  });

  const updateDistanceMutation = useMutation({
    mutationFn: async ({ id, distance }: { id: number; distance: number }) => {
      return apiRequest("PUT", `/api/tracked-horses/${id}/distance`, { optimalDistance: distance });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tracked-horses"] });
      toast({ title: "Distance updated", description: "Optimal distance preference saved." });
    },
  });

  const deleteHorseMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/tracked-horses/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tracked-horses"] });
      toast({ title: "Horse removed", description: "Horse has been removed from your tracker." });
    },
  });

  const toggleExpanded = (horseId: number) => {
    const newExpanded = new Set(expandedHorses);
    if (newExpanded.has(horseId)) {
      newExpanded.delete(horseId);
    } else {
      newExpanded.add(horseId);
    }
    setExpandedHorses(newExpanded);
  };

  const handleAddNote = (trackedHorseId: number) => {
    const note = newNotes[trackedHorseId];
    if (note?.trim()) {
      addNoteMutation.mutate({ trackedHorseId, note: note.trim() });
    }
  };

  const handleDistanceUpdate = (horseId: number, distance: number) => {
    setDistanceSliders(prev => ({ ...prev, [horseId]: distance }));
    updateDistanceMutation.mutate({ id: horseId, distance });
  };

  const handleQuickComment = (comment: string) => {
    if (quickCommentHorse) {
      addNoteMutation.mutate({ trackedHorseId: quickCommentHorse, note: comment });
      setQuickCommentHorse(null);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-gray-900 pb-20">
        <div className="p-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="mb-4">
              <CardContent className="p-4">
                <div className="animate-pulse space-y-3">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/4"></div>
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-gray-900 pb-20">
      {/* Header - Mobile Optimized */}
      <div className="bg-white dark:bg-gray-800 border-b border-slate-200 dark:border-gray-700 sticky top-0 z-10">
        <div className="px-4 sm:px-6 py-4">
          <div className="flex flex-col space-y-3 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
            <div className="flex-1 min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-gray-100 truncate">
                Horse Tracker
              </h1>
              <p className="text-slate-600 dark:text-gray-400 text-sm mt-1 hidden sm:block">
                Monitor your favorite horses and track their performance
              </p>
            </div>
            
            <div className="flex items-center justify-between sm:justify-end space-x-2 sm:space-x-3">
              <Badge variant="outline" className="text-slate-600 border-slate-300 text-xs sm:text-sm">
                {trackedHorses.length} Horse{trackedHorses.length !== 1 ? 's' : ''}
              </Badge>
              
              <Dialog open={isAddHorseOpen} onOpenChange={setIsAddHorseOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-orange-500 hover:bg-orange-600 text-white flex items-center space-x-1 sm:space-x-2 text-xs sm:text-sm px-3 sm:px-4">
                    <Plus className="h-3 w-3 sm:h-4 sm:w-4" />
                    <span className="hidden sm:inline">Add Horse</span>
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>Track New Horse</DialogTitle>
                  </DialogHeader>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit((data) => addHorseMutation.mutate(data))} className="space-y-4">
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
                            <FormLabel>Trainer (Optional)</FormLabel>
                            <FormControl>
                              <Input placeholder="Enter trainer name" {...field} />
                            </FormControl>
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
                              <Textarea placeholder="Any initial observations..." rows={3} {...field} />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      <div className="flex justify-end space-x-2">
                        <Button type="button" variant="outline" onClick={() => setIsAddHorseOpen(false)}>
                          Cancel
                        </Button>
                        <Button type="submit" disabled={addHorseMutation.isPending}>
                          {addHorseMutation.isPending ? "Adding..." : "Add Horse"}
                        </Button>
                      </div>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 sm:p-6">
        {trackedHorses.length === 0 ? (
          // Empty state
          <Card className="bg-white dark:bg-gray-800">
            <CardContent className="p-8 text-center">
              <div className="mx-auto w-16 h-16 bg-orange-100 dark:bg-orange-900/20 rounded-full flex items-center justify-center mb-4">
                <Star className="h-8 w-8 text-orange-500" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                No Horses Tracked
              </h3>
              <p className="text-gray-500 dark:text-gray-400 mb-6 max-w-md mx-auto">
                Start tracking horses you're interested in to monitor their performance and get insights.
              </p>
              <Button 
                onClick={() => setIsAddHorseOpen(true)}
                className="bg-orange-500 hover:bg-orange-600 text-white"
              >
                <Plus className="h-4 w-4 mr-2" />
                Track Your First Horse
              </Button>
            </CardContent>
          </Card>
        ) : (
          // Horses list
          <div className="space-y-4">
            {trackedHorses.map((trackedHorse) => {
              const isExpanded = expandedHorses.has(trackedHorse.id);
              const currentDistance = distanceSliders[trackedHorse.id] ?? (trackedHorse.optimalDistance || 12);
              const distanceInfo = getDistanceLabel(currentDistance);
              
              return (
                <Card key={trackedHorse.id} className="bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700 hover:shadow-lg transition-all duration-200">
                  {/* Horse Header */}
                  <div 
                    className="p-4 cursor-pointer"
                    onClick={() => toggleExpanded(trackedHorse.id)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2 mb-2">
                          <Star className="h-5 w-5 text-orange-500 fill-current" />
                          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 truncate">
                            {trackedHorse.horse.name}
                          </h3>
                        </div>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-gray-600 dark:text-gray-400">
                          {trackedHorse.trainerName && (
                            <div className="flex items-center space-x-1">
                              <span className="font-medium">Trainer:</span>
                              <span>{trackedHorse.trainerName}</span>
                            </div>
                          )}
                          <div className="flex items-center space-x-1">
                            <span className="font-medium">Added:</span>
                            <span>{trackedHorse.createdAt ? formatDate(trackedHorse.createdAt) : 'Recently'}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Target className="h-3 w-3" />
                            <span>Optimal: {distanceInfo.label} ({distanceInfo.description})</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <MessageSquare className="h-3 w-3" />
                            <span>{trackedHorse.horseNotes?.length || 0} note{(trackedHorse.horseNotes?.length || 0) !== 1 ? 's' : ''}</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-2 ml-4">
                        {isExpanded ? (
                          <ChevronDown className="h-5 w-5 text-gray-400" />
                        ) : (
                          <ChevronRight className="h-5 w-5 text-gray-400" />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Expanded Content */}
                  {isExpanded && (
                    <div className="border-t border-gray-200 dark:border-gray-700 p-4 bg-gray-50 dark:bg-gray-800/50">
                      {/* Distance Slider */}
                      <div className="mb-6">
                        <div className="flex items-center justify-between mb-2">
                          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                            Optimal Distance: {distanceInfo.label} ({distanceInfo.description})
                          </label>
                        </div>
                        <Slider
                          value={[currentDistance]}
                          onValueChange={([value]) => setDistanceSliders(prev => ({ ...prev, [trackedHorse.id]: value }))}
                          onValueCommit={([value]) => handleDistanceUpdate(trackedHorse.id, value)}
                          max={28}
                          min={5}
                          step={1}
                          className="w-full"
                        />
                        <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-1">
                          <span>5f (Sprint)</span>
                          <span>3m+ (Ultra)</span>
                        </div>
                      </div>

                      {/* Notes Section */}
                      <div className="mb-4">
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300">Notes</h4>
                          <div className="flex space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setQuickCommentHorse(trackedHorse.id)}
                              className="text-xs h-7 px-2"
                            >
                              Quick Comment
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => deleteHorseMutation.mutate(trackedHorse.id)}
                              className="text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 h-7 w-7 p-0"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>

                        {/* Existing Notes */}
                        {trackedHorse.horseNotes && trackedHorse.horseNotes.length > 0 && (
                          <div className="space-y-2 mb-3">
                            {trackedHorse.horseNotes.map((note) => (
                              <div key={note.id} className="bg-white dark:bg-gray-700 p-3 rounded-lg border border-gray-200 dark:border-gray-600">
                                <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{note.note}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                  {note.createdAt ? formatDate(note.createdAt) : 'Recently'}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Add Note */}
                        <div className="flex space-x-2">
                          <Textarea
                            placeholder="Add a note about this horse..."
                            value={newNotes[trackedHorse.id] || ""}
                            onChange={(e) => setNewNotes(prev => ({ ...prev, [trackedHorse.id]: e.target.value }))}
                            className="flex-1"
                            rows={2}
                          />
                          <Button
                            onClick={() => handleAddNote(trackedHorse.id)}
                            disabled={!newNotes[trackedHorse.id]?.trim() || addNoteMutation.isPending}
                            size="sm"
                            className="shrink-0"
                          >
                            Add
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick Comments Modal */}
      <Dialog open={quickCommentHorse !== null} onOpenChange={() => setQuickCommentHorse(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Quick Comments</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-2">
            {QUICK_COMMENTS.map((comment) => (
              <Button
                key={comment}
                variant="outline"
                onClick={() => handleQuickComment(comment)}
                className="justify-start text-left h-auto py-2 px-3"
              >
                {comment}
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}