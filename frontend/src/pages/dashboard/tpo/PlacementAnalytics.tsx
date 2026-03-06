import TPODashboardLayout from "@/components/TPODashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import API_BASE from "@/lib/api";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  BarChart3,
  TrendingUp,
  Target,
  Users,
  Briefcase,
  IndianRupee,
  ArrowUpRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  Cell,
} from "recharts";


const PlacementAnalytics = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const response = await fetch(`${API_BASE}/api/tpo/dashboard-stats`);
        if (!response.ok) throw new Error("Failed to fetch analytics");
        const json = await response.json();
        setData(json);
      } catch (error) {
        console.error("TPO analytics fetch error:", error);
        toast.error("Could not load real-time analytics");
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, []);

  const stats = data?.stats || {
    totalStudents: 0,
    studentsPlaced: 0,
    upcomingCount: 0,
    avgPackage: "0"
  };

  const analyticsCards = [
    { label: "Placement Velocity", value: `+${Math.round((stats.studentsPlaced / (stats.totalStudents || 1)) * 100)}%`, desc: "Batch conversion rate", color: "text-green-500", icon: TrendingUp },
    { label: "High Package Trend", value: `${stats.avgPackage} LPA`, desc: "Campus average", color: "text-primary", icon: IndianRupee },
    { label: "Industry Reach", value: `${stats.upcomingCount}+`, desc: "Active engagements", color: "text-indigo-500", icon: Briefcase },
  ];

  const trajectoryData = data?.trajectoryData || [
    { month: 'Jul', students: 10 },
    { month: 'Aug', students: 25 },
    { month: 'Sep', students: 45 },
    { month: 'Oct', students: 80 },
    { month: 'Nov', students: stats.studentsPlaced > 50 ? 55 : stats.studentsPlaced },
    { month: 'Dec', students: stats.studentsPlaced > 100 ? 110 : stats.studentsPlaced },
    { month: 'Jan', students: stats.studentsPlaced },
  ];

  const skillMap = data?.skillMap || [
    { skill: "Software Engineering", val: 88, color: "bg-primary" },
    { skill: "Data Analytics", val: 72, color: "bg-indigo-500" },
    { skill: "Core Electronics", val: 65, color: "bg-orange-500" },
    { skill: "Business Intelligence", val: 54, color: "bg-accent" },
  ];

  if (loading) {
    return (
      <TPODashboardLayout title="Strategic Analytics">
        <div className="flex items-center justify-center min-h-[500px]">
          <div className="w-16 h-16 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
        </div>
      </TPODashboardLayout>
    );
  }

  return (
    <TPODashboardLayout title="Strategic Analytics">
      <div className="space-y-8 animate-fade-in relative">
        <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none">
          <BarChart3 size={300} className="text-primary" />
        </div>

        {/* Global Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10">
          {analyticsCards.map((s, i) => {
            const Icon = s.icon;
            return (
              <Card key={i} className="glass-card border-white/40 shadow-xl overflow-hidden hover:scale-105 transition-transform duration-300">
                <CardContent className="p-6 flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">{s.label}</p>
                    <p className={`text-3xl font-black ${s.color} mt-1`}>{s.value}</p>
                    <p className="text-xs font-medium text-muted-foreground mt-1">{s.desc}</p>
                  </div>
                  <div className="p-4 bg-muted/20 rounded-2xl">
                    <Icon size={24} className={s.color} />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 relative z-10">
          {/* Main Chart */}
          <Card className="lg:col-span-2 glass-card border-white/40 shadow-2xl overflow-hidden min-h-[400px]">
            <CardHeader className="bg-white/30 backdrop-blur-sm border-b border-white/20 p-6">
              <CardTitle className="font-black tracking-tight flex items-center gap-2">
                <div className="p-2 bg-primary/20 rounded-lg text-primary">
                  <TrendingUp size={20} />
                </div>
                Placement Trajectory 2025-26
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 h-[350px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trajectoryData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorStudents" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.05)" />
                  <XAxis
                    dataKey="month"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12, fontWeight: 600 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12, fontWeight: 600 }}
                  />
                  <Tooltip
                    contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.1)', background: 'white' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="students"
                    stroke="hsl(var(--primary))"
                    strokeWidth={4}
                    fillOpacity={1}
                    fill="url(#colorStudents)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Action Callouts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10">
          <Card className="glass-card border-primary/20 bg-primary/5 hover:bg-primary/10 transition-colors p-6 cursor-pointer group" onClick={() => (window.location.href = "/dashboard/tpo/students")}>
            <div className="flex items-center gap-4">
              <div className="p-4 bg-primary text-white rounded-2xl shadow-xl group-hover:scale-110 transition-transform">
                <Users size={24} />
              </div>
              <div>
                <h4 className="font-black text-lg">Batch Comparison</h4>
                <p className="text-sm text-muted-foreground">Compare performance metrics between 2024 and 2025 batches.</p>
              </div>
            </div>
          </Card>
          <Card className="glass-card border-indigo-500/20 bg-indigo-500/5 hover:bg-indigo-500/10 transition-colors p-6 cursor-pointer group" onClick={() => (window.location.href = "/dashboard/tpo/drives")}>
            <div className="flex items-center gap-4">
              <div className="p-4 bg-indigo-500 text-white rounded-2xl shadow-xl group-hover:scale-110 transition-transform">
                <Briefcase size={24} />
              </div>
              <div>
                <h4 className="font-black text-lg">Drive Analytics</h4>
                <p className="text-sm text-muted-foreground">Deep dive into hiring trends across IT, Core, and Finance sectors.</p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </TPODashboardLayout>
  );
};

export default PlacementAnalytics;
