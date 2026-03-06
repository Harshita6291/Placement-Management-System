import TPODashboardLayout from "@/components/TPODashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import API_BASE from "@/lib/api";
import {
  Users,
  CalendarDays,
  TrendingUp,
  CheckCircle,
  Briefcase,
  IndianRupee,
  BarChart3,
  ChevronRight,
} from "lucide-react";

import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Cell,
  PieChart,
  Pie,
} from "recharts";

const TPODashboard = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedCourse, setSelectedCourse] = useState<string | null>(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const url = selectedCourse
          ? `${API_BASE}/api/tpo/dashboard-stats?course=${selectedCourse}`
          : `${API_BASE}/api/tpo/dashboard-stats`;
        const response = await fetch(url);
        if (!response.ok) throw new Error("Failed to fetch dashboard stats");
        const json = await response.json();
        setData(json);
      } catch (error) {
        console.error("TPO dashboard fetch error:", error);
        toast.error("Could not load real-time analytics");
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [selectedCourse]);

  if (loading) {
    return (
      <TPODashboardLayout title="TPO Command Center">
        <div className="flex items-center justify-center min-h-[500px]">
          <div className="relative">
            <div className="w-16 h-16 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-primary">PMS</div>
          </div>
        </div>
      </TPODashboardLayout>
    );
  }

  const upcomingDrives = data?.upcomingDrives || [];
  const recentPlacements = data?.recentPlacements || [];
  const departmentStats = data?.departmentStats || [];

  const stats = data?.stats || {
    totalStudents: 0,
    studentsPlaced: 0,
    upcomingCount: 0,
    avgPackage: "0"
  };

  const chartData = departmentStats;
  const pieData = [
    { name: 'Placed', value: stats.studentsPlaced, color: 'hsl(var(--primary))' },
    { name: 'Pending', value: Math.max(0, stats.totalStudents - stats.studentsPlaced), color: 'hsl(var(--muted))' }
  ];

  return (
    <TPODashboardLayout title="TPO Command Center">
      <div className="space-y-8 animate-fade-in pb-12">
        {/* Strategic Header */}
        <div className="premium-border rounded-[2rem] p-10 bg-gradient-to-br from-primary/10 via-accent/5 to-transparent relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-[100px] -mr-32 -mt-32 animate-pulse" />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Badge className="bg-primary/20 text-primary border-primary/10 font-black px-3 py-1">REAL-TIME INTEL</Badge>
                <div className="flex items-center gap-1.5 px-3 py-1 bg-white/40 backdrop-blur-md rounded-full border border-white/40">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">System Online</span>
                </div>
              </div>
              <h1 className="text-5xl font-black text-foreground tracking-tighter leading-tight">
                Placement <span className="gradient-text">Intelligence</span> Hub
              </h1>
              <p className="text-muted-foreground font-medium max-w-xl text-lg leading-relaxed">
                Aggregating student talent across all departments with corporate demand. Your bridge between Faculty development and Student success.
              </p>
            </div>
            <div className="flex gap-4">
              <div className="p-6 bg-white/40 backdrop-blur-xl border border-white/60 rounded-[2rem] shadow-xl flex flex-col items-center justify-center min-w-[140px] transform hover:scale-105 transition-all duration-500">
                <span className="text-4xl font-black text-primary">{Math.round((stats.studentsPlaced / (stats.totalStudents || 1)) * 100)}%</span>
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground mt-2">Conversion</span>
              </div>
              <div className="p-6 bg-white/40 backdrop-blur-xl border border-white/60 rounded-[2rem] shadow-xl flex flex-col items-center justify-center min-w-[140px] transform hover:scale-105 transition-all duration-500">
                <span className="text-4xl font-black text-accent-foreground">{stats.upcomingCount}</span>
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground mt-2">Live Drives</span>
              </div>
            </div>
          </div>
        </div>

        {/* Core Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { label: "Total Students", value: stats.totalStudents, icon: Users, color: "primary", sub: "Active Pool" },
            { label: "Placement Success", value: stats.studentsPlaced, icon: CheckCircle, color: "emerald-500", sub: "Verified Offers" },
            { label: "Pipeline Drives", value: stats.upcomingCount, icon: CalendarDays, color: "amber-500", sub: "In Progress" },
            { label: "Avg. Portfolio", value: `${stats.avgPackage} LPA`, icon: IndianRupee, color: "indigo-600", sub: "Annual Pack" },
          ].map((s, i) => {
            const Icon = s.icon;
            return (
              <Card key={i} className="glass-card group hover:shadow-2xl transition-all duration-500 border-white/40 overflow-hidden rounded-[1.5rem] relative">
                <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                  <Icon size={80} />
                </div>
                <CardContent className="p-6">
                  <div className="flex items-center gap-4">
                    <div className={cn("p-3 rounded-2xl bg-muted/10 border border-border/20 text-foreground")}>
                      <Icon size={24} />
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">{s.label}</p>
                      <p className="text-2xl font-black text-foreground">{s.value}</p>
                      <p className="text-[10px] text-muted-foreground font-medium">{s.sub}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Distribution Chart */}
          <Card className="lg:col-span-2 glass-card border-white/40 shadow-2xl rounded-[2rem] overflow-hidden">
            <CardHeader className="bg-white/30 border-b border-white/20 p-8">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-2xl font-black tracking-tight">
                      {selectedCourse ? `${selectedCourse} Branch Analysis` : "Departmental Performance"}
                    </CardTitle>
                    {selectedCourse && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 px-3 rounded-full text-[10px] font-black uppercase tracking-widest border-primary/20 text-primary hover:bg-primary/10"
                        onClick={() => setSelectedCourse(null)}
                      >
                        RESET
                      </Button>
                    )}
                  </div>
                  <CardDescription className="text-xs font-bold uppercase tracking-widest">
                    {selectedCourse ? `Viewing success distribution for all ${selectedCourse} branches` : "Click on a course bar to view specific branch success"}
                  </CardDescription>
                </div>
                <Badge variant="secondary" className="bg-primary/10 text-primary border-0 font-black px-4 py-1.5">ANALYTICS LIVE</Badge>
              </div>
            </CardHeader>
            <CardContent className="p-8 h-[400px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.05)" />
                  <XAxis
                    dataKey="department"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10, fontWeight: 800 }}
                  />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }} />
                  <RechartsTooltip
                    contentStyle={{ borderRadius: '1.5rem', border: 'none', boxShadow: '0 20px 50px rgba(0,0,0,0.1)', background: 'rgba(255,255,255,0.9)' }}
                    cursor={{ fill: 'rgba(0,0,0,0.02)' }}
                  />
                  <Bar dataKey="percentage" radius={[8, 8, 0, 0]} barSize={45}>
                    {chartData.map((entry: any, index: number) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={index % 2 === 0 ? 'hsl(var(--primary))' : 'hsl(var(--accent-foreground))'}
                        className="cursor-pointer hover:opacity-80 transition-opacity"
                        onClick={() => !selectedCourse && setSelectedCourse(entry.department)}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Success Summary */}
          <Card className="glass-card border-white/40 shadow-2xl rounded-[2rem] overflow-hidden">
            <CardHeader className="bg-white/30 border-b border-white/20 p-8">
              <CardTitle className="text-2xl font-black tracking-tight flex items-center gap-2">
                <TrendingUp className="text-emerald-500" size={24} />
                Success Ratio
              </CardTitle>
            </CardHeader>
            <CardContent className="p-8 flex flex-col items-center justify-center">
              <div className="relative h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={70}
                      outerRadius={100}
                      paddingAngle={8}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                      ))}
                    </Pie>
                    <RechartsTooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-5xl font-black text-foreground">{Math.round((stats.studentsPlaced / (stats.totalStudents || 1)) * 100)}%</span>
                  <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mt-1">Goal Success</span>
                </div>
              </div>
              <div className="w-full space-y-4 mt-8">
                <div className="flex items-center justify-between px-4 py-3 bg-white/40 rounded-2xl border border-white/60">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-primary" />
                    <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Placed Students</span>
                  </div>
                  <span className="font-black text-foreground">{stats.studentsPlaced}</span>
                </div>
                <div className="flex items-center justify-between px-4 py-3 bg-white/40 rounded-2xl border border-white/60">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-muted" />
                    <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest">In Development</span>
                  </div>
                  <span className="font-black text-foreground">{Math.max(0, stats.totalStudents - stats.studentsPlaced)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Corporate & Student Bridges */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Active Drives */}
          <Card className="glass-card border-white/40 shadow-2xl rounded-[2rem] overflow-hidden">
            <CardHeader className="bg-white/30 border-b border-white/20 p-8 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-2xl font-black tracking-tight">Active Recruitment Drives</CardTitle>
                <CardDescription className="text-xs font-bold uppercase tracking-widest">Connected corporate engagements</CardDescription>
              </div>
              <Button
                variant="ghost"
                onClick={() => navigate("/dashboard/tpo/drives")}
                className="rounded-full text-xs font-black uppercase tracking-widest text-primary hover:bg-primary/10"
              >
                View Schedule
              </Button>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              {upcomingDrives.length === 0 ? (
                <div className="text-center py-20 text-muted-foreground flex flex-col items-center gap-3">
                  <CalendarDays size={40} className="opacity-20" />
                  <p className="font-bold">No drives scheduled for this phase</p>
                </div>
              ) : upcomingDrives.map((drive: any, idx: number) => (
                <div key={idx} className="flex items-center justify-between p-5 bg-white/40 hover:bg-white/60 border border-white/60 rounded-[1.5rem] transition-all duration-500 group">
                  <div className="flex items-center gap-5">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center text-primary group-hover:scale-110 transition-transform shadow-inner">
                      <Briefcase size={28} />
                    </div>
                    <div className="space-y-1">
                      <p className="font-black text-lg tracking-tight group-hover:text-primary transition-colors">{drive.title}</p>
                      <div className="flex items-center gap-3">
                        <span className="text-[10px] font-black px-2 py-0.5 bg-primary/20 text-primary rounded-md uppercase">{drive.date}</span>
                        <span className="text-[10px] font-bold text-muted-foreground uppercase">{drive.roles} Roles Active</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right hidden sm:block">
                      <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">Next Phase</p>
                      <p className="text-xs font-bold">Interviews</p>
                    </div>
                    <div
                      onClick={() => navigate("/dashboard/tpo/drives")}
                      className="w-10 h-10 rounded-full border-2 border-primary/20 flex items-center justify-center text-primary group-hover:rotate-45 transition-transform duration-500 hover:bg-primary hover:text-white cursor-pointer shadow-lg shadow-primary/10"
                    >
                      <ChevronRight size={20} />
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* High Achievers */}
          <Card className="glass-card border-white/40 shadow-2xl rounded-[2rem] overflow-hidden">
            <CardHeader className="bg-white/30 border-b border-white/20 p-8">
              <div>
                <CardTitle className="text-2xl font-black tracking-tight">Recent Selection Highlights</CardTitle>
                <CardDescription className="text-xs font-bold uppercase tracking-widest">Bridging Top Talent to Elite Corporates</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              {recentPlacements.map((placement: any, idx: number) => (
                <div key={idx} className="flex items-center justify-between p-5 bg-white/40 hover:bg-white/60 border border-white/60 rounded-[1.5rem] transition-all duration-500 group">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full border-2 border-white shadow-xl flex items-center justify-center bg-gradient-to-tr from-primary to-accent text-white font-black text-xl">
                      {placement.student.charAt(0)}
                    </div>
                    <div>
                      <p className="font-black text-foreground group-hover:text-primary transition-colors">{placement.student}</p>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{placement.role}</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <Badge className="bg-emerald-500 text-white font-black border-0 px-3 py-1 shadow-lg shadow-emerald-500/20">{placement.package}</Badge>
                    <p className="text-[9px] font-black text-muted-foreground uppercase tracking-tighter">Verified Placement</p>
                  </div>
                </div>
              ))}
              <div className="pt-6 border-t border-white/20">
                <Button
                  variant="outline"
                  onClick={() => navigate("/dashboard/tpo/analytics")}
                  className="w-full rounded-2xl h-14 font-black uppercase tracking-[0.2em] text-xs border-primary/20 text-primary hover:bg-primary/5 shadow-inner"
                >
                  Deep Analytics Command
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </TPODashboardLayout>
  );
};

export default TPODashboard;
