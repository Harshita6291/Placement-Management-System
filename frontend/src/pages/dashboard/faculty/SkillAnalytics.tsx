import FacultyDashboardLayout from "@/components/FacultyDashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  BarChart3,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  Target,
  Zap,
  Activity,
  Flame,
  Search,
  ArrowUpRight,
  Monitor,
  Code,
  Brain,
  Globe,
  Database,
  GraduationCap
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useEffect, useState, useMemo } from "react";
import { toast } from "sonner";
import API_BASE from "@/lib/api";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  AreaChart,
  Area,
} from "recharts";

const SkillAnalytics = () => {
  const navigate = useNavigate();
  const [selectedCourse, setSelectedCourse] = useState("all");
  const [selectedBranch, setSelectedBranch] = useState("all");
  const [skillDistribution, setSkillDistribution] = useState<any[]>([]);
  const [departmentComparison, setDepartmentComparison] = useState<any[]>([]);
  const [stats, setStats] = useState({
    skillsAbove70: 0,
    skillsImproving: 0,
    criticalGaps: 0
  });
  const [insights, setInsights] = useState({
    technical: 0,
    analytical: 0,
    market: 0,
    database: 0
  });
  const [loading, setLoading] = useState(true);
  const [isDrilldown, setIsDrilldown] = useState(false);

  const fetchAnalytics = async () => {
    try {
      const drillParam = (selectedCourse !== 'all' && selectedBranch === 'all') ? '&drilldown=true' : '';
      const response = await fetch(`${API_BASE}/api/faculty/skill-analytics?course=${selectedCourse}&branch=${selectedBranch}${drillParam}`);
      if (!response.ok) throw new Error("Failed to fetch skill analytics");
      const data = await response.json();

      setSkillDistribution(data.skillDistribution || []);
      setDepartmentComparison(data.departmentComparison || []);
      setStats(data.stats || { skillsAbove70: 0, skillsImproving: 0, criticalGaps: 0 });
      setInsights(data.insights || { technical: 0, analytical: 0, market: 0, database: 0 });
      setIsDrilldown(selectedCourse !== 'all' && selectedBranch === 'all');
    } catch (error) {
      console.error("Skill analytics fetch error:", error);
      toast.error("Could not load skill analytics");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
    const interval = setInterval(fetchAnalytics, 30000);
    return () => clearInterval(interval);
  }, [selectedCourse, selectedBranch]);

  const filteredSkillDistribution = useMemo(() => {
    return skillDistribution;
  }, [skillDistribution]);

  const handleBarClick = (data: any) => {
    if (isDrilldown) {
      setSelectedBranch(data.department.toLowerCase());
    }
  };

  const handleResetView = () => {
    setSelectedCourse("all");
    setSelectedBranch("all");
  };

  if (loading) {
    return (
      <FacultyDashboardLayout title="Skill Analytics">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="relative">
            <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-primary"></div>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 font-bold text-xs text-primary">PMS</div>
          </div>
        </div>
      </FacultyDashboardLayout>
    );
  }

  return (
    <FacultyDashboardLayout title="Skill Analytics">
      <div className="space-y-8 animate-fade-in">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-border/40">
          <div className="space-y-1">
            <h2 className="text-3xl font-black tracking-tight text-foreground">Competency Intelligence</h2>
            <p className="text-muted-foreground font-medium uppercase text-[10px] tracking-widest flex items-center gap-2">
              <Activity size={14} className="text-primary" /> Multi-dimensional skill gap mapping
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 bg-white/50 border border-white/40 h-10 px-3 rounded-xl">
              <GraduationCap size={14} className="text-muted-foreground" />
              <Select value={selectedCourse} onValueChange={setSelectedCourse}>
                <SelectTrigger className="border-none bg-transparent focus:ring-0 w-32 h-6 p-0 shadow-none text-xs font-bold uppercase transition-all">
                  <SelectValue placeholder="Course" />
                </SelectTrigger>
                <SelectContent className="rounded-xl border-border/40 max-h-[300px]">
                  <SelectItem value="all">All Courses</SelectItem>
                  {["B.Tech", "M.Tech", "BCA", "MCA", "B.Sc", "M.Sc", "MBA", "Diploma"].map(c => (
                    <SelectItem key={c} value={c.toLowerCase()}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2 bg-white/50 border border-white/40 h-10 px-3 rounded-xl">
              <Search size={14} className="text-muted-foreground" />
              <Select value={selectedBranch} onValueChange={setSelectedBranch}>
                <SelectTrigger className="border-none bg-transparent focus:ring-0 w-48 h-6 p-0 shadow-none text-xs font-bold uppercase transition-all">
                  <SelectValue placeholder="Global Matrix" />
                </SelectTrigger>
                <SelectContent className="rounded-xl border-border/40 max-h-[300px]">
                  <SelectItem value="all">Global Matrix</SelectItem>
                  {[
                    "Computer Science", "Information Technology", "Electrical Engineering",
                    "Electronics & Communication", "Mechanical Engineering", "Civil Engineering",
                    "Chemical Engineering", "Biotechnology", "AI & Machine Learning",
                    "Data Science", "Cyber Security", "Robotics"
                  ].sort().map(dept => (
                    <SelectItem key={dept} value={dept.toLowerCase()}>{dept}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Overview Stat Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { label: "Elite Proficiencies", value: stats.skillsAbove70, icon: CheckCircle, color: "emerald", desc: "Skills with >70% mastery" },
            { label: "Active Trends", value: stats.skillsImproving, icon: TrendingUp, color: "blue", desc: "Skills showing upward ROI" },
            { label: "Critical Voids", value: stats.criticalGaps, icon: AlertCircle, color: "red", desc: "Skills needing intervention" },
          ].map((stat, i) => (
            <Card key={i} className={`premium-border bg-gradient-to-br from-${stat.color}-500/10 to-${stat.color}-500/5 group hover:shadow-xl transition-all duration-300`}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-3xl font-black text-foreground">{stat.value}</p>
                    <p className={`text-xs font-bold uppercase tracking-widest text-${stat.color}-600`}>{stat.label}</p>
                    <p className="text-[10px] text-muted-foreground font-medium">{stat.desc}</p>
                  </div>
                  <div className={`p-4 bg-${stat.color}-500/20 rounded-2xl group-hover:scale-110 transition-transform duration-500`}>
                    <stat.icon className={`text-${stat.color}-500`} size={28} />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="space-y-8">
          {/* Departmental Benchmarking - Full Width high-fidelity visualization */}
          <Card className="glass-card border-white/40 shadow-xl overflow-hidden rounded-[2.5rem]">
            <CardHeader className="bg-white/30 backdrop-blur-sm border-b border-white/20 p-8">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-500/20 rounded-xl text-indigo-500">
                    <Target size={20} />
                  </div>
                  <div>
                    <span className="font-black tracking-tight block">
                      {selectedCourse !== 'all' ? (selectedBranch !== 'all' ? `${selectedBranch} Deep Dive` : `${selectedCourse} Branch Analysis`) : "Departmental & Branch Benchmarking"}
                    </span>
                    <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest">
                      {isDrilldown ? "Click on a bar to filter by branch" : "Cross-institutional performance index"}
                    </span>
                  </div>
                </CardTitle>
                <div className="flex gap-2">
                  {(selectedCourse !== 'all' || selectedBranch !== 'all') && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 rounded-xl font-black text-[10px] uppercase tracking-widest border-primary/20 hover:bg-primary/5"
                      onClick={handleResetView}
                    >
                      Reset View
                    </Button>
                  )}
                  <Badge variant="secondary" className="bg-primary/10 text-primary border-0 font-black px-4 py-1.5">LIVE DATA</Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-8 h-[500px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={departmentComparison} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.03)" />
                  <XAxis
                    dataKey="department"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10, fontWeight: 700 }}
                    interval={0}
                    angle={-45}
                    textAnchor="end"
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10, fontWeight: 700 }}
                    label={{ value: 'Avg ATS Score %', angle: -90, position: 'insideLeft', style: { fontWeight: 800, fontSize: 10, fill: 'hsl(var(--muted-foreground))' } }}
                  />
                  <Tooltip
                    contentStyle={{ borderRadius: '1.5rem', border: 'none', boxShadow: '0 20px 40px rgba(0,0,0,0.1)', fontWeight: 'bold' }}
                    cursor={{ fill: 'rgba(0,0,0,0.02)' }}
                  />
                  <Bar dataKey="avgScore" radius={[10, 10, 0, 0]} barSize={40}>
                    {departmentComparison.map((entry: any, index: number) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.avgScore >= 70 ? '#6366f1' : entry.avgScore >= 50 ? '#818cf8' : '#c7d2fe'}
                        className="cursor-pointer hover:opacity-80 transition-opacity"
                        onClick={() => {
                          if (selectedCourse === 'all') {
                            setSelectedCourse(entry.department.toLowerCase());
                          } else if (selectedBranch === 'all') {
                            setSelectedBranch(entry.department.toLowerCase());
                          }
                        }}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Insights Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              label: "Technical Mastery",
              icon: Code,
              color: "blue",
              stat: `${insights.technical}%`,
              msg: "Core coding & architecture proficiency",
              tip: "Based on technical skill frequency and project complexity"
            },
            {
              label: "Analytical Depth",
              icon: Brain,
              color: "orange",
              stat: `${insights.analytical}%`,
              msg: "Problem-solving & logic metrics",
              tip: "Derived from aptitude scores and algorithm-heavy project descriptions"
            },
            {
              label: "Market Resonance",
              icon: Globe,
              color: "purple",
              stat: `${insights.market}%`,
              msg: "Industry alignment score",
              tip: "Measures alignment with current high-demand industry job descriptions"
            },
            {
              label: "Database Ops",
              icon: Database,
              color: "indigo",
              stat: `${insights.database}%`,
              msg: "Backend & Data management proficiency",
              tip: "Calculated from SQL/NoSQL skills and data architecture experience"
            },
          ].map((insight, i) => (
            <Card key={i} className="glass-card border-white/40 overflow-hidden group hover:-translate-y-2 transition-all duration-300">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className={`p-3 bg-${insight.color}-500/10 rounded-2xl text-${insight.color}-500 group-hover:bg-${insight.color}-500 group-hover:text-white transition-colors duration-500`}>
                    <insight.icon size={22} />
                  </div>
                  <div className="text-right">
                    <span className="text-2xl font-black text-foreground block">{insight.stat}</span>
                    <span className="text-[8px] font-bold text-emerald-500 flex items-center justify-end gap-1">
                      <Activity size={8} /> LIVE
                    </span>
                  </div>
                </div>
                <div>
                  <h4 className="text-sm font-bold text-foreground">{insight.label}</h4>
                  <p className="text-[10px] text-muted-foreground font-medium leading-tight">{insight.msg}</p>
                </div>
                <div className="pt-2">
                  <Progress value={parseInt(insight.stat)} className="h-1.5" />
                  <p className="text-[8px] text-muted-foreground/60 mt-2 italic">{insight.tip}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Action Strategy Card */}
        <Card className="premium-border overflow-hidden rounded-[2.5rem] relative group bg-secondary/30">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-violet-500/10 to-transparent"></div>
          <CardContent className="p-10 relative z-10 flex flex-col md:flex-row items-center gap-10">
            <div className="w-24 h-24 bg-primary/20 rounded-[2rem] flex items-center justify-center text-primary shadow-xl shrink-0">
              <Flame size={48} />
            </div>
            <div className="space-y-4 text-center md:text-left">
              <h3 className="text-2xl font-black tracking-tight text-foreground">Next-Gen Curriculum Strategy</h3>
              <p className="text-muted-foreground font-medium max-w-2xl leading-relaxed text-sm">
                Based on current analytical data, student focus should shift towards Cloud Infrastructure and AI integration. We recommend sharing the new Azure Fundamentals masterclass with the CSE batch.
              </p>
              <div className="flex flex-wrap gap-4 pt-2 justify-center md:justify-start">
                <Badge className="px-4 py-1.5 rounded-full bg-primary/10 text-primary border-primary/20 font-bold text-[10px] uppercase">
                  Skill Shift Detected
                </Badge>
                <Badge className="px-4 py-1.5 rounded-full bg-amber-500/10 text-amber-600 border-amber-500/20 font-bold text-[10px] uppercase">
                  Action Required: High
                </Badge>
              </div>
            </div>
            <div className="ml-auto">
              <Button
                onClick={() => navigate("/dashboard/faculty/learning-resources")}
                className="h-14 px-8 rounded-2xl font-bold shadow-2xl group border-none"
              >
                Recommend Resources <ArrowUpRight className="ml-2 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
              </Button>
            </div>

          </CardContent>
        </Card>
      </div>
    </FacultyDashboardLayout>
  );
};

export default SkillAnalytics;
