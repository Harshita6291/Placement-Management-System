import FacultyDashboardLayout from "@/components/FacultyDashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import {
  Users,
  TrendingUp,
  Target,
  AlertCircle,
  BookOpen,
  ArrowUpRight,
  Sparkles,
  FileText,
  UserCheck,
  Upload,
  Award,
  Flame,
  ChevronRight,
  Activity,
  Zap,
} from "lucide-react";
import { useEffect, useState, useMemo } from "react";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import auth from "@/lib/auth";
import API_BASE from "@/lib/api";
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

const PIE_COLORS = ["#22c55e", "#f59e0b", "#ef4444"];

const FacultyDashboard = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const user = auth.getUser()?.user;

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await fetch(`${API_BASE}/api/faculty/dashboard-stats`);
        if (!response.ok) throw new Error("Failed to fetch dashboard stats");
        const json = await response.json();
        setData(json);
      } catch (error) {
        console.error("Faculty dashboard fetch error:", error);
        toast.error("Could not load dashboard data");
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
    const interval = setInterval(fetchStats, 30000); // Poll every 30 seconds
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <FacultyDashboardLayout title="Faculty Dashboard">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="relative">
            <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-primary"></div>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 font-bold text-xs text-primary">PMS</div>
          </div>
        </div>
      </FacultyDashboardLayout>
    );
  }

  const stats = data?.stats || {};
  const readinessData = data?.readiness || [];
  const skillData = data?.skillPreparedness || [];
  const topSkills = data?.topSkills || [];
  const topPerformers = data?.topPerformers || [];
  const studentsNeedingHelp = data?.studentsNeedingHelp || [];
  const recentUploads = data?.recentUploads || [];
  const deptComparison = data?.deptComparison || [];

  const getScoreColor = (score: number) => {
    if (score >= 75) return "text-emerald-500";
    if (score >= 50) return "text-amber-500";
    return "text-red-500";
  };

  return (
    <FacultyDashboardLayout title="Faculty Dashboard">
      <div className="space-y-8 animate-fade-in">
        {/* Welcome Section */}
        <div className="premium-border rounded-[2.5rem] p-10 overflow-hidden relative group">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/15 via-violet-500/10 to-indigo-500/15 group-hover:opacity-80 transition-opacity"></div>
          <div className="absolute top-0 right-0 p-8 opacity-5">
            <Sparkles size={200} />
          </div>
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-[10px] font-bold uppercase tracking-widest text-primary">
                <Activity size={12} /> Academic Oversight
              </div>
              <h2 className="text-4xl font-black text-foreground tracking-tight">
                Welcome back, {user?.name?.split(' ')[0] || 'Professor'}
              </h2>
              <p className="text-muted-foreground font-medium max-w-lg">
                Track student placement readiness, identify skill gaps, and guide your students toward successful careers.
              </p>
            </div>
            <div className="flex gap-4 flex-wrap">
              <div className="px-6 py-4 glass-card border-white/50 bg-white/40 rounded-2xl text-center min-w-[100px]">
                <p className="text-3xl font-black text-primary">{stats.totalStudents || 0}</p>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Students</p>
              </div>
              <div className="px-6 py-4 glass-card border-white/50 bg-white/40 rounded-2xl text-center min-w-[100px]">
                <p className="text-3xl font-black text-emerald-500">{stats.resumeUploadRate || 0}%</p>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Resume Rate</p>
              </div>
              <div className="px-6 py-4 glass-card border-white/50 bg-white/40 rounded-2xl text-center min-w-[100px]">
                <p className="text-3xl font-black text-amber-500">{stats.avgAtsScore || 0}</p>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Avg ATS</p>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Student Progress", icon: Users, path: "/dashboard/faculty/student-progress", color: "text-blue-500", bg: "bg-blue-500/10" },
            { label: "Review Resumes", icon: FileText, path: "/dashboard/faculty/resumes", color: "text-emerald-500", bg: "bg-emerald-500/10" },
            { label: "Skill Analytics", icon: Target, path: "/dashboard/faculty/skill-analytics", color: "text-orange-500", bg: "bg-orange-500/10" },
            { label: "Upload Resources", icon: BookOpen, path: "/dashboard/faculty/learning-resources", color: "text-purple-500", bg: "bg-purple-500/10" },
          ].map((action) => (
            <Link key={action.path} to={action.path}>
              <Card className="glass-card border-white/40 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer group overflow-hidden">
                <CardContent className="p-5 flex items-center gap-4">
                  <div className={`p-3 ${action.bg} rounded-2xl group-hover:scale-110 transition-transform`}>
                    <action.icon size={22} className={action.color} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-foreground truncate">{action.label}</p>
                  </div>
                  <ChevronRight size={16} className="text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        {/* Stat Cards Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            { label: "Highly Employable", value: stats.placementReady || 0, sub: "Students with ≥75% probability", icon: UserCheck, color: "emerald" },
            { label: "Need Attention", value: stats.needAttention || 0, sub: "Students below 50% probability", icon: AlertCircle, color: "red" },
            { label: "Resumes Uploaded", value: stats.studentsWithResume || 0, sub: `${stats.studentsWithoutResume || 0} still pending`, icon: Upload, color: "blue" },
            { label: "Avg ATS Score", value: stats.avgAtsScore || 0, sub: "Across all analyzed resumes", icon: Award, color: "amber" },
            { label: "Resources Shared", value: stats.resourcesShared || 0, sub: "Learning materials uploaded", icon: BookOpen, color: "purple" },
            { label: "Top Performers", value: topPerformers.length, sub: "Students scoring ≥60 ATS", icon: Flame, color: "orange" },
          ].map((s, idx) => (
            <Card key={idx} className="glass-card hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1 overflow-hidden border-white/40">
              <CardContent className="p-6 relative">
                <div className={`absolute -right-4 -top-4 opacity-5`}>
                  <s.icon size={100} />
                </div>
                <div className="flex items-center justify-between relative z-10">
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">{s.label}</p>
                    <p className={`text-3xl font-black text-${s.color}-500`}>{s.value}</p>
                    <p className="text-[10px] font-medium text-muted-foreground">{s.sub}</p>
                  </div>
                  <div className={`p-4 bg-${s.color}-500/10 rounded-2xl shadow-inner`}>
                    <s.icon className={`text-${s.color}-500`} size={28} />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Skill Radar Chart */}
          <Card className="glass-card border-white/40 overflow-hidden shadow-xl">
            <CardHeader className="bg-white/30 backdrop-blur-sm border-b border-white/20 p-6">
              <CardTitle className="flex items-center gap-3">
                <div className="p-2 bg-indigo-500/20 rounded-xl text-indigo-500">
                  <Target size={20} />
                </div>
                <div>
                  <span className="font-black tracking-tight block">Skill Competency Radar</span>
                  <span className="text-xs text-muted-foreground font-medium">Average scores across all students</span>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 h-[400px]">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart outerRadius="70%" data={skillData}>
                  <PolarGrid stroke="hsl(var(--muted))" />
                  <PolarAngleAxis dataKey="skill" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12, fontWeight: 700 }} />
                  <Radar
                    name="Student Avg"
                    dataKey="score"
                    stroke="hsl(var(--primary))"
                    fill="hsl(var(--primary))"
                    fillOpacity={0.5}
                  />
                  <Tooltip
                    contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Readiness Distribution */}
          <Card className="glass-card border-white/40 overflow-hidden shadow-xl">
            <CardHeader className="bg-white/30 backdrop-blur-sm border-b border-white/20 p-6">
              <CardTitle className="flex items-center gap-3">
                <div className="p-2 bg-emerald-500/20 rounded-xl text-emerald-500">
                  <TrendingUp size={20} />
                </div>
                <div>
                  <span className="font-black tracking-tight block">Employment Potential</span>
                  <span className="text-xs text-muted-foreground font-medium">Distribution across {stats.totalStudents || 0} students</span>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 flex flex-col items-center justify-center">
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={readinessData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="count"
                      nameKey="label"
                    >
                      {readinessData.map((_: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-3 gap-4 w-full mt-4">
                {readinessData.map((r: any, i: number) => (
                  <div key={i} className="flex flex-col items-center p-3 bg-white/40 rounded-2xl border border-white/50">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase">{r.label.split(' ')[0]}</span>
                    <span className="text-2xl font-black">{r.count}</span>
                    <span className="text-[10px] font-bold" style={{ color: PIE_COLORS[i] }}>{r.percentage}%</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Top Skills Bar Chart */}
        {topSkills.length > 0 && (
          <Card className="glass-card border-white/40 overflow-hidden shadow-xl">
            <CardHeader className="bg-white/30 backdrop-blur-sm border-b border-white/20 p-6">
              <CardTitle className="flex items-center gap-3">
                <div className="p-2 bg-primary/20 rounded-xl text-primary">
                  <Zap size={20} />
                </div>
                <div>
                  <span className="font-black tracking-tight block">Top Skills Across Students</span>
                  <span className="text-xs text-muted-foreground font-medium">Most commonly found in student resumes</span>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-4">
                {topSkills.map((skill: any, i: number) => (
                  <div key={i} className="flex items-center gap-4">
                    <span className="text-sm font-bold text-foreground w-28 truncate">{skill.skill}</span>
                    <div className="flex-1">
                      <Progress value={skill.percentage} className="h-3" />
                    </div>
                    <span className="text-sm font-black text-primary w-16 text-right">{skill.count} <span className="text-[10px] text-muted-foreground">students</span></span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Top Performers */}
          <Card className="glass-card border-white/40 overflow-hidden shadow-xl">
            <CardHeader className="bg-white/30 backdrop-blur-sm border-b border-white/20 p-6">
              <CardTitle className="flex items-center gap-3">
                <div className="p-2 bg-amber-500/20 rounded-xl text-amber-500">
                  <Award size={20} />
                </div>
                <div>
                  <span className="font-black tracking-tight block">Top Performers</span>
                  <span className="text-xs text-muted-foreground font-medium">Highest ATS scores</span>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              {topPerformers.length === 0 ? (
                <p className="text-sm text-muted-foreground italic text-center py-6">No top performers yet — students need to upload resumes.</p>
              ) : (
                <div className="space-y-3">
                  {topPerformers.map((s: any, i: number) => (
                    <div key={i} className="flex items-center gap-4 p-4 bg-white/40 rounded-2xl border border-white/50 hover:bg-white/60 transition-all">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white font-black text-sm shadow-lg">
                        {i + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-foreground truncate">{s.name}</p>
                        <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{s.department}</p>
                      </div>
                      <div className="text-right">
                        <p className={`text-lg font-black ${getScoreColor(s.atsScore)}`}>{s.atsScore}</p>
                        <p className="text-[10px] text-muted-foreground font-bold uppercase">ATS Score</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Students Needing Attention */}
          <Card className="glass-card border-white/40 overflow-hidden shadow-xl">
            <CardHeader className="bg-white/30 backdrop-blur-sm border-b border-white/20 p-6">
              <CardTitle className="flex items-center gap-3">
                <div className="p-2 bg-red-500/20 rounded-xl text-red-500">
                  <AlertCircle size={20} />
                </div>
                <div>
                  <span className="font-black tracking-tight block">Students Needing Attention</span>
                  <span className="text-xs text-muted-foreground font-medium">Low ATS scores — may need guidance</span>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              {studentsNeedingHelp.length === 0 ? (
                <div className="text-center py-8 space-y-2">
                  <div className="text-4xl">🎉</div>
                  <p className="text-sm font-bold text-foreground">All students are performing well!</p>
                  <p className="text-xs text-muted-foreground">No students with critically low ATS scores detected.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {studentsNeedingHelp.map((s: any, i: number) => (
                    <div key={i} className="flex items-center gap-4 p-4 bg-red-500/5 rounded-2xl border border-red-500/10 hover:bg-red-500/10 transition-all">
                      <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center text-red-500 font-black text-sm">
                        {s.name?.charAt(0) || '?'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-foreground truncate">{s.name}</p>
                        <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{s.department}</p>
                      </div>
                      <div className="text-right flex items-center gap-3">
                        <div>
                          <p className="text-lg font-black text-red-500">{s.atsScore}</p>
                          <p className="text-[10px] text-muted-foreground font-bold uppercase">ATS</p>
                        </div>
                        <Link to="/dashboard/faculty/resumes">
                          <Button size="sm" variant="ghost" className="text-xs font-bold text-primary">
                            <ArrowUpRight size={14} />
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Recent Resume Uploads */}
        {recentUploads.length > 0 && (
          <Card className="glass-card border-white/40 overflow-hidden shadow-xl">
            <CardHeader className="bg-white/30 backdrop-blur-sm border-b border-white/20 p-6">
              <CardTitle className="flex items-center gap-3">
                <div className="p-2 bg-blue-500/20 rounded-xl text-blue-500">
                  <FileText size={20} />
                </div>
                <div>
                  <span className="font-black tracking-tight block">Recent Resume Activity</span>
                  <span className="text-xs text-muted-foreground font-medium">Latest student resume uploads</span>
                </div>
                <Link to="/dashboard/faculty/resumes" className="ml-auto">
                  <Button variant="ghost" size="sm" className="text-xs font-bold text-primary gap-1">
                    View All <ArrowUpRight size={14} />
                  </Button>
                </Link>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                {recentUploads.map((upload: any, i: number) => (
                  <div key={i} className="p-4 bg-white/40 rounded-2xl border border-white/50 hover:shadow-lg transition-all space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="p-2 bg-blue-500/10 rounded-xl">
                        <FileText size={18} className="text-blue-500" />
                      </div>
                      {upload.atsScore !== null && (
                        <Badge variant="outline" className={`text-[10px] font-bold ${upload.atsScore >= 60 ? 'border-emerald-500/30 text-emerald-600' : upload.atsScore >= 40 ? 'border-amber-500/30 text-amber-600' : 'border-red-500/30 text-red-600'}`}>
                          ATS: {upload.atsScore}
                        </Badge>
                      )}
                    </div>
                    <div>
                      <p className="font-bold text-sm text-foreground truncate">{upload.name}</p>
                      <p className="text-[10px] text-muted-foreground">{upload.department} • {upload.date}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Department Comparison */}
        {deptComparison.length > 0 && (
          <Card className="glass-card border-white/40 overflow-hidden shadow-xl">
            <CardHeader className="bg-white/30 backdrop-blur-sm border-b border-white/20 p-6">
              <CardTitle className="flex items-center gap-3">
                <div className="p-2 bg-violet-500/20 rounded-xl text-violet-500">
                  <Users size={20} />
                </div>
                <div>
                  <span className="font-black tracking-tight block">Department Overview</span>
                  <span className="text-xs text-muted-foreground font-medium">Comparison across departments</span>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {deptComparison.map((dept: any, i: number) => (
                  <div key={i} className="p-5 bg-white/40 rounded-2xl border border-white/50 hover:bg-white/60 transition-all text-center space-y-2">
                    <p className="text-lg font-black text-foreground">{dept.department}</p>
                    <div className="flex justify-center gap-6">
                      <div>
                        <p className="text-xl font-black text-primary">{dept.total}</p>
                        <p className="text-[10px] font-bold text-muted-foreground uppercase">Students</p>
                      </div>
                      <div>
                        <p className="text-xl font-black text-emerald-500">{dept.withResume}</p>
                        <p className="text-[10px] font-bold text-muted-foreground uppercase">Resumes</p>
                      </div>
                      <div>
                        <p className={`text-xl font-black ${getScoreColor(dept.avgScore)}`}>{dept.avgScore}</p>
                        <p className="text-[10px] font-bold text-muted-foreground uppercase">Avg ATS</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </FacultyDashboardLayout>
  );
};

export default FacultyDashboard;
