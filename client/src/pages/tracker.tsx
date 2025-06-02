import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import { Bookmark, Plus, MessageSquare, Trash2, Bell, ChevronDown, ChevronRight } from "lucide-react";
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
import { type TrackedHorseWithDetails } from "@shared/schema";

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

  // Fetch tracked horses
  const { data: trackedHorses, isLoading } = useQuery<TrackedHorseWithDetails[]>({
    queryKey: ["/api/tracked-horses", currentUserId],
    queryFn: async () => {
      const response = await fetch(`/api/tracked-horses/${currentUserId}`);
      if (!response.ok) throw new Error('Failed to fetch tracked horses');
      return response.json();
    },
    enabled: !!currentUserId,
  });

  // Mutations
  const addNoteMutation = useMutation({
    mutationFn: ({ trackedHorseId, note }: { trackedHorseId: number; note: string }) =>
      apiRequest("POST", "/api/horse-notes", {
        trackedHorseId,
        note,
      }),
    onSuccess: (_, variables) => {
      setNewNotes(prev => ({ ...prev, [variables.trackedHorseId]: "" }));
      queryClient.invalidateQueries({ queryKey: ["/api/tracked-horses", currentUserId] });
      toast({
        title: "Note Added",
        description: "Your note has been saved successfully.",
      });
    },
  });

  const untrackHorseMutation = useMutation({
    mutationFn: (trackedHorseId: number) =>
      apiRequest("DELETE", `/api/tracked-horses/${trackedHorseId}/${currentUserId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tracked-horses", currentUserId] });
      toast({
        title: "Horse Untracked",
        description: "Horse has been removed from your tracking list.",
      });
    },
  });

  const addHorseMutation = useMutation({
    mutationFn: async (data: AddHorseForm) => {
      // First create the horse with required fields
      const horseResponse = await fetch("/api/horses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.name,
          age: 4, // Default age
          weight: "9-0", // Default weight
          form: "0-0-0", // Default form
        }),
      });
      const horse = await horseResponse.json();

      // Then track the horse
      const trackedHorseResponse = await fetch("/api/tracked-horses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: currentUserId,
          horseId: horse.id,
        }),
      });
      const trackedHorse = await trackedHorseResponse.json();

      // Add initial note with trainer info and user notes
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
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tracked-horses", currentUserId] });
      form.reset();
      setIsAddHorseOpen(false);
      toast({
        title: "Horse Added",
        description: "Horse has been added to your tracking list.",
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

  if (isLoading) {
    return (
      <div className="pb-20">
        {/* Header */}
        <header className="bg-racing-blue text-white p-4 sticky top-0 z-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Bookmark className="text-gold-accent h-6 w-6" />
              <h1 className="text-lg font-semibold">Horse Tracker</h1>
            </div>
            <div className="flex items-center space-x-3">
              <div className="relative">
                <Bell className="h-5 w-5" />
                <span className="absolute -top-1 -right-1 bg-loss-red text-xs rounded-full h-4 w-4 flex items-center justify-center text-white">
                  3
                </span>
              </div>
              <button 
                onClick={() => setLocation("/profile")}
                className="w-8 h-8 bg-gold-accent rounded-full flex items-center justify-center hover:bg-orange-500 transition-colors"
              >
                <span className="text-sm font-semibold text-racing-blue">
                  {user?.username.charAt(0).toUpperCase()}
                </span>
              </button>
            </div>
          </div>
        </header>

        {/* Loading Skeletons */}
        <div className="p-4 space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-64 w-full" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="pb-20">
      {/* Header */}
      <header className="bg-racing-blue text-white p-4 sticky top-0 z-50">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Bookmark className="text-gold-accent h-6 w-6" />
            <h1 className="text-lg font-semibold">Horse Tracker</h1>
          </div>
          <div className="flex items-center space-x-3">
            <div className="relative">
              <Bell className="h-5 w-5" />
              <span className="absolute -top-1 -right-1 bg-loss-red text-xs rounded-full h-4 w-4 flex items-center justify-center text-white">
                3
              </span>
            </div>
            <button 
              onClick={() => setLocation("/profile")}
              className="w-8 h-8 bg-gold-accent rounded-full flex items-center justify-center hover:bg-orange-500 transition-colors"
            >
              <span className="text-sm font-semibold text-racing-blue">
                {user?.username.charAt(0).toUpperCase()}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="p-4">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
            Tracked Horses
          </h2>
          <Dialog open={isAddHorseOpen} onOpenChange={setIsAddHorseOpen}>
            <DialogTrigger asChild>
              <Button className="bg-gold-accent hover:bg-orange-600 text-white">
                <Plus className="h-4 w-4 mr-2" />
                Add Horse
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Add Horse to Tracker</DialogTitle>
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

        {!trackedHorses || trackedHorses.length === 0 ? (
          <Card className="p-8 text-center">
            <CardContent>
              <Bookmark className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                No Horses Tracked
              </h3>
              <p className="text-gray-500 dark:text-gray-400 mb-4">
                Start tracking horses to get notifications about their race entries and add notes about their performance.
              </p>
              <Button 
                className="bg-racing-blue hover:bg-blue-700 text-white"
                onClick={() => setIsAddHorseOpen(true)}
              >
                <Plus className="h-4 w-4 mr-2" />
                Track Your First Horse
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Horse
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Tracked Since
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
                  {trackedHorses.map((trackedHorse) => {
                    const isExpanded = expandedHorses.has(trackedHorse.id);
                    return (
                      <>
                        <tr 
                          key={trackedHorse.id}
                          className="hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer"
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
                          <td className="px-4 py-4 whitespace-nowrap">
                            <div className="flex items-center space-x-2">
                              {isExpanded ? (
                                <ChevronDown className="h-4 w-4 text-gray-400" />
                              ) : (
                                <ChevronRight className="h-4 w-4 text-gray-400" />
                              )}
                              <div>
                                <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                  {trackedHorse.horse.name}
                                </div>
                                <div className="text-xs text-gray-500 dark:text-gray-400">
                                  {(() => {
                                    // Check if trackedHorse has notes data and extract trainer info
                                    if (Array.isArray(trackedHorse.horseNotes) && trackedHorse.horseNotes.length > 0) {
                                      // Look through notes array for trainer information
                                      for (const note of trackedHorse.horseNotes) {
                                        const trainerMatch = note.note.match(/trainer:\s*([^,\n]+)/i);
                                        if (trainerMatch) {
                                          return `Trainer: ${trainerMatch[1].trim()}`;
                                        }
                                      }
                                    } else if (typeof trackedHorse.notes === 'string' && trackedHorse.notes) {
                                      // Handle case where notes is a string
                                      const trainerMatch = trackedHorse.notes.match(/trainer:\s*([^,\n]+)/i);
                                      if (trainerMatch) {
                                        return `Trainer: ${trainerMatch[1].trim()}`;
                                      }
                                    }
                                    return 'Trainer: Not specified';
                                  })()}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                            {formatDate(new Date(trackedHorse.createdAt))}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-right text-sm font-medium">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleUntrackHorse(trackedHorse.id, trackedHorse.horse.name);
                              }}
                              className="text-gray-400 hover:text-loss-red"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </td>
                        </tr>
                        
                        {isExpanded && (
                          <tr>
                            <td colSpan={3} className="px-4 py-0">
                              <div className="bg-gray-50 dark:bg-gray-700 border-t border-gray-200 dark:border-gray-600 p-4 space-y-4">
                                {/* Initial tracking note */}
                                {trackedHorse.notes && Array.isArray(trackedHorse.notes) && trackedHorse.notes.length > 0 && (
                                  <div>
                                    <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
                                      Notes Timeline
                                    </h4>
                                    <div className="space-y-2">
                                      {trackedHorse.notes
                                        .filter(note => !note.note.toLowerCase().includes('trainer:'))
                                        .map((note, index) => (
                                        <div key={note.id || index} className="bg-white dark:bg-gray-800 rounded-lg p-3 border border-gray-200 dark:border-gray-600">
                                          <div className="text-sm text-gray-700 dark:text-gray-300">
                                            {note.note}
                                          </div>
                                          <div className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                                            {formatDate(new Date(note.createdAt))}
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                                
                                {/* Add new note */}
                                <div>
                                  <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
                                    Add Note
                                  </h4>
                                  <div className="flex space-x-2">
                                    <Textarea
                                      placeholder="Add a new note about this horse..."
                                      value={newNotes[trackedHorse.id] || ""}
                                      onChange={(e) => setNewNotes(prev => ({ ...prev, [trackedHorse.id]: e.target.value }))}
                                      className="flex-1 min-h-[60px]"
                                    />
                                    <Button
                                      onClick={() => {
                                        const note = newNotes[trackedHorse.id]?.trim();
                                        if (note) {
                                          addNoteMutation.mutate({ trackedHorseId: trackedHorse.id, note });
                                        }
                                      }}
                                      disabled={!newNotes[trackedHorse.id]?.trim() || addNoteMutation.isPending}
                                      className="bg-racing-blue hover:bg-blue-700 text-white self-end"
                                      size="sm"
                                    >
                                      <MessageSquare className="h-4 w-4 mr-1" />
                                      Add
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
