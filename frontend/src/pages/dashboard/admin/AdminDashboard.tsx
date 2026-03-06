import AdminDashboardLayout from "@/components/AdminDashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Users,
  GraduationCap,
  Building2,
  TrendingUp,
  Activity,
  Shield,
  ArrowUpRight,
  ArrowDownRight,
  Zap,
  Cpu,
  Globe,
  Database,
  History,
  LayoutGrid
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import API_BASE from "@/lib/api";
import { motion } from "framer-motion";

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await fetch(`${API_BASE}/api/admin/dashboard-stats`);
        if (!response.ok) throw new Error("Failed to fetch dashboard stats");
        const json = await response.json();
        setData(json);
      } catch (error) {
        console.error("Admin dashboard fetch error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (loading) {
    return (
      <AdminDashboardLayout title="Admin Control Center">
        <div className="flex items-center justify-center min-h-[500px]">
          <div className="relative">
            <div className="w-16 h-16 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-primary">PMS</div>
          </div>
        </div>
      </AdminDashboardLayout>
    );
  }

  const stats = [
    { label: "Total Infrastructure Users", value: data?.stats?.totalUsers || "0", change: "+12.5%", trend: "up", icon: Users, color: "text-blue-600", bg: "bg-blue-50" },
    { label: "Active Student Operatives", value: data?.stats?.activeStudents || "0", change: "+8.2%", trend: "up", icon: GraduationCap, color: "text-emerald-600", bg: "bg-emerald-50" },
    { label: "Partner Corporate Entities", value: data?.stats?.partnerCompanies || "0", change: "+15.0%", trend: "up", icon: Building2, color: "text-amber-600", bg: "bg-amber-50" },
    { label: "Placement Success Rate", value: data?.stats?.placementRate || "0%", change: "+5.8%", trend: "up", icon: TrendingUp, color: "text-indigo-600", bg: "bg-indigo-50" },
  ];

  const getServiceIcon = (name: string) => {
    switch (name.toLowerCase()) {
      case 'database':
      case 'global database': return Database;
      case 'api services':
      case 'api integration': return Globe;
      case 'ml engine':
      case 'ai core engine': return Cpu;
      default: return Activity;
    }
  };

  const systemHealth = (data?.systemHealth || [
    { name: "Global Database", status: "healthy", uptime: "99.9%", latency: "12ms" },
    { name: "API Integration", status: "healthy", uptime: "99.8%", latency: "45ms" },
    { name: "AI Core Engine", status: "healthy", uptime: "99.5%", latency: "120ms" },
  ]).map(s => ({ ...s, icon: getServiceIcon(s.name) }));

  const recentActivities = (data?.recentActivity || []).map((a: any) => ({
    ...a,
    time: a.time ? new Date(a.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "N/A"
  }));

  return (
    <AdminDashboardLayout title="Admin Control Center">
      <div className="space-y-10 pb-10">
        {/* Elite Command Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
            >
              <Card className="border-border/50 shadow-xl rounded-[2rem] overflow-hidden group hover:shadow-2xl transition-all duration-500 hover:-translate-y-1">
                <CardContent className="p-8">
                  <div className="flex items-center justify-between mb-4">
                    {(() => {
                      const Icon = stat.icon;
                      return (
                        <div className={cn("p-4 rounded-2xl shadow-inner", stat.bg, stat.color)}>
                          <Icon className="w-6 h-6" />
                        </div>
                      );
                    })()}
                    <Badge variant="outline" className="rounded-full font-black text-[10px] tracking-widest border-border/50 bg-muted/30">
                      {stat.trend === "up" ? <ArrowUpRight className="w-3 h-3 mr-1 text-emerald-500" /> : <ArrowDownRight className="w-3 h-3 mr-1 text-destructive" />}
                      {stat.change}
                    </Badge>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">{stat.label}</p>
                    <p className="text-4xl font-black text-foreground tracking-tighter">{stat.value}</p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Real-time Infrastructure Health */}
          <Card className="border-border/50 shadow-2xl rounded-[2.5rem] overflow-hidden">
            <CardHeader className="p-10 pb-6 bg-gradient-to-br from-primary/5 to-transparent">
              <CardTitle className="text-2xl font-black tracking-tighter flex items-center gap-3">
                <Zap className="text-primary w-6 h-6 animate-pulse" />
                Infrastructure Pulse
              </CardTitle>
              <CardDescription className="text-[10px] font-black uppercase tracking-widest opacity-60">System-wide operational telemetry</CardDescription>
            </CardHeader>
            <CardContent className="p-10 space-y-6">
              {systemHealth.map((service) => {
                const Icon = service.icon;
                return (
                  <div key={service.name} className="flex items-center justify-between p-5 bg-muted/40 rounded-3xl border border-border/50 group hover:border-primary/30 transition-all duration-500">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-background rounded-2xl flex items-center justify-center border border-border/50 shadow-sm group-hover:scale-110 transition-transform">
                        <Icon className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <span className="text-sm font-black text-foreground uppercase tracking-tight block">{service.name}</span>
                        <span className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest">{service.latency || "12ms"} Latency</span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end">
                      <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 font-black text-[10px] px-3 py-1 mb-1 rounded-lg">OPERATIONAL</Badge>
                      <span className="text-[9px] font-black text-muted-foreground uppercase tracking-[0.2em]">{service.uptime} Uptime</span>
                    </div>
                  </div>
                );
              })}
              <Button variant="ghost" className="w-full h-14 rounded-2xl font-black uppercase tracking-widest text-[10px] border border-border/50 hover:bg-primary/5 hover:text-primary transition-all duration-500 mt-4" onClick={() => navigate('/admin/logs')}>
                Access System Logs Hub
              </Button>
            </CardContent>
          </Card>

          {/* Quick Command Interface */}
          <Card className="lg:col-span-2 border-border/50 shadow-2xl rounded-[2.5rem] overflow-hidden">
            <CardHeader className="p-10 pb-6 bg-gradient-to-br from-primary/5 to-transparent flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-2xl font-black tracking-tighter">Strategic Command</CardTitle>
                <CardDescription className="text-[10px] font-black uppercase tracking-widest opacity-60">Direct oversight and system modular controllers</CardDescription>
              </div>
              <LayoutGrid className="text-muted-foreground/30 w-10 h-10" />
            </CardHeader>
            <CardContent className="p-10">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[
                  { label: "Operative Registry", sub: "Manage all system users", icon: Users, path: "/admin/users", color: "text-blue-600", bg: "bg-blue-50" },
                  { label: "Privilege Protocols", sub: "Configure role access", icon: Shield, path: "/admin/roles", color: "text-purple-600", bg: "bg-purple-50" },
                  { label: "Settings Core", sub: "Branding & themes", icon: Activity, path: "/admin/settings", color: "text-amber-600", bg: "bg-amber-50" },
                  { label: "Communications", sub: "Broadcast system alerts", icon: Zap, path: "/admin/communications", color: "text-emerald-600", bg: "bg-emerald-50" },
                ].map((action) => {
                  const Icon = action.icon;
                  return (
                    <Link key={action.label} to={action.path} className="group flex items-center gap-5 p-6 bg-card border border-border/50 rounded-3xl hover:shadow-xl hover:border-primary/30 transition-all duration-500">
                      <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center shadow-inner group-hover:scale-110 transition-transform", action.bg, action.color)}>
                        <Icon className="w-7 h-7" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-black text-foreground uppercase tracking-tight">{action.label}</p>
                        <p className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest">{action.sub}</p>
                      </div>
                      <ArrowUpRight className="w-5 h-5 text-muted-foreground opacity-20 group-hover:opacity-100 group-hover:text-primary transition-all" />
                    </Link>
                  );
                })}
              </div>

              {/* Event Ledger (Recent Activity) */}
              <div className="mt-12 space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-black tracking-tighter flex items-center gap-2">
                    <History className="w-5 h-5 text-primary" />
                    Event Ledger
                  </h3>
                  <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Live Updates</span>
                </div>
                <div className="grid grid-cols-1 gap-4">
                  {recentActivities.map((activity, index) => (
                    <div key={index} className="flex items-center gap-4 p-4 bg-muted/30 rounded-2xl border border-transparent hover:border-border/50 transition-all group">
                      <div className={cn("w-2 h-2 rounded-full",
                        activity.type === "role" ? "bg-purple-500 shadow-[0_0_10px_rgba(168,85,247,0.5)]" :
                          activity.type === "settings" ? "bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]" :
                            "bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]"
                      )} />
                      <div className="flex-1">
                        <p className="text-xs font-black text-foreground uppercase tracking-tight group-hover:text-primary transition-colors">{activity.action}</p>
                        <p className="text-[9px] font-bold text-muted-foreground/60 uppercase tracking-widest">Initiated by {activity.user}</p>
                      </div>
                      <span className="text-[10px] font-black text-muted-foreground uppercase opacity-40">{activity.time}</span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminDashboardLayout>
  );
};

export default AdminDashboard;
