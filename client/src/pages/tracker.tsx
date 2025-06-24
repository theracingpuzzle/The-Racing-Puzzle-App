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

export default function TrackerPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center">
          <div className="bg-slate-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
            <Bookmark className="h-10 w-10 text-slate-400" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-3">
            Tracker Page - Temporarily Simplified
          </h3>
          <p className="text-slate-600 mb-6 max-w-md mx-auto leading-relaxed">
            The tracker functionality has been temporarily simplified to fix syntax errors. 
            We'll restore full functionality once the app is running properly.
          </p>
          <Button 
            className="bg-blue-600 hover:bg-blue-700 text-white shadow-md px-6 py-3"
            onClick={() => setLocation("/racing")}
          >
            <Plus className="h-4 w-4 mr-2" />
            Go to Racing
          </Button>
        </div>
      </main>
    </div>
  );
}