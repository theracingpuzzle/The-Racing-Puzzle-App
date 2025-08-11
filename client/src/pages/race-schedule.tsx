import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Clock, MapPin, Users, Trophy, ChevronRight, Grid } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { Link } from "wouter";

interface RaceData {
  date: string;
  time: string;
  raceName: string;
  course: string;
  distance: string;
  raceClass: string;
  ground: string;
  runners: number;
  going: string;
  raceId: string;
  courseId: string;
}

function parseTimeToMinutes(timeStr: string): number {
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
}

function formatRaceTime(timeStr: string): string {
  const [hours, minutes] = timeStr.split(':');
  const hour24 = parseInt(hours);
  const hour12 = hour24 > 12 ? hour24 - 12 : hour24;
  const ampm = hour24 >= 12 ? 'PM' : 'AM';
  return `${hour12}:${minutes} ${ampm}`;
}

function getTimeStatus(raceTime: string): { status: 'upcoming' | 'soon' | 'live' | 'finished', minutesUntil: number } {
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const raceMinutes = parseTimeToMinutes(raceTime);
  const minutesUntil = raceMinutes - currentMinutes;

  if (minutesUntil < -15) return { status: 'finished', minutesUntil };
  if (minutesUntil < 0) return { status: 'live', minutesUntil };
  if (minutesUntil < 30) return { status: 'soon', minutesUntil };
  return { status: 'upcoming', minutesUntil };
}

function getStatusBadge(status: string, minutesUntil: number) {
  switch (status) {
    case 'finished':
      return <Badge variant="secondary" className="text-xs">Finished</Badge>;
    case 'live':
      return <Badge className="bg-red-500 text-white text-xs animate-pulse">LIVE</Badge>;
    case 'soon':
      return <Badge className="bg-orange-500 text-white text-xs">{minutesUntil}m</Badge>;
    default:
      return <Badge variant="outline" className="text-xs">{Math.floor(minutesUntil / 60)}h {minutesUntil % 60}m</Badge>;
  }
}

export default function RaceSchedulePage() {
  const [selectedCourse, setSelectedCourse] = useState<string | null>(null);

  const { data: racingData, isLoading } = useQuery<{data: Record<string, any>}>({
    queryKey: ["/api/racing-data/auto"],
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-gray-900 pb-20">
        <div className="p-4 space-y-4">
          {[...Array(5)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-4">
                <div className="space-y-3">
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

  // Extract and sort all races by time
  const allRaces: RaceData[] = [];
  
  if (racingData?.data) {
    Object.entries(racingData.data as Record<string, any>).forEach(([country, courses]) => {
      Object.entries(courses as any).forEach(([courseName, courseRaces]) => {
        Object.entries(courseRaces as any).forEach(([raceTime, raceInfo]: [string, any]) => {
          allRaces.push({
            date: raceInfo.date,
            time: raceTime,
            raceName: raceInfo.raceName || "Race",
            course: courseName,
            distance: raceInfo.distance || "Unknown",
            raceClass: raceInfo.raceClass || "Unknown",
            ground: raceInfo.ground || "Unknown",
            runners: raceInfo.runners?.length || 0,
            going: raceInfo.going || "Unknown",
            raceId: `${courseName}-${raceTime}`,
            courseId: courseName.toLowerCase().replace(/\s+/g, '-')
          });
        });
      });
    });
  }

  // Sort races by time
  allRaces.sort((a, b) => parseTimeToMinutes(a.time) - parseTimeToMinutes(b.time));

  // Filter by selected course if any
  const filteredRaces = selectedCourse 
    ? allRaces.filter(race => race.course === selectedCourse)
    : allRaces;

  // Get unique courses for filtering
  const courses = Array.from(new Set(allRaces.map(race => race.course))).sort();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-gray-900 pb-20">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-slate-200 dark:border-gray-700 sticky top-0 z-10">
        <div className="px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-gray-100">
                Today's Racing Schedule
              </h1>
              <p className="text-slate-600 dark:text-gray-400 text-sm mt-1">
                {allRaces.length} races • Ordered by time
              </p>
            </div>
            
            <Link href="/racing">
              <button className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg transition-colors flex items-center space-x-1">
                <Grid className="h-4 w-4" />
                <span className="hidden sm:inline">Cards</span>
              </button>
            </Link>
          </div>
        </div>
      </div>

      {/* Course Filter */}
      <div className="p-4 bg-white dark:bg-gray-800 border-b border-slate-200 dark:border-gray-700">
        <div className="flex gap-2 overflow-x-auto pb-2">
          <Button 
            variant={selectedCourse === null ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedCourse(null)}
            className="whitespace-nowrap"
          >
            All Courses
          </Button>
          {courses.map((course) => (
            <Button
              key={course}
              variant={selectedCourse === course ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCourse(course)}
              className="whitespace-nowrap"
            >
              {course}
            </Button>
          ))}
        </div>
      </div>

      {/* Race List */}
      <div className="p-4 space-y-3">
        {filteredRaces.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-center">
              <p className="text-slate-600 dark:text-gray-400">No races found for today</p>
            </CardContent>
          </Card>
        ) : (
          filteredRaces.map((race) => {
            const { status, minutesUntil } = getTimeStatus(race.time);
            
            return (
              <Link key={race.raceId} href={`/racing?course=${race.courseId}&time=${race.time}`}>
                <Card className="hover:shadow-md transition-shadow cursor-pointer">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-slate-500" />
                        <span className="font-semibold text-lg">
                          {formatRaceTime(race.time)}
                        </span>
                        {getStatusBadge(status, minutesUntil)}
                      </div>
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-slate-500" />
                        <span className="font-medium text-slate-900 dark:text-gray-100">
                          {race.course}
                        </span>
                      </div>
                      
                      <p className="text-slate-700 dark:text-gray-300 font-medium text-sm">
                        {race.raceName}
                      </p>
                      
                      <div className="flex items-center justify-between text-sm text-slate-600 dark:text-gray-400">
                        <div className="flex items-center gap-4">
                          <span>{race.distance}</span>
                          <span>{race.raceClass}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          <span>{race.runners} runners</span>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-gray-500">
                        <Trophy className="h-3 w-3" />
                        <span>{race.ground}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
}