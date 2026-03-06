import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import {
  FileText,
  Target,
  TrendingUp,
  ChevronRight,
  Upload,
  Code,
  Award,
  ShieldCheck,
  ArrowUpRight,
  Activity,
  Map,
  Bell,
  CheckCircle2,
  Flame,
  Zap,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useState, useEffect, useMemo } from "react";
import API_BASE from '@/lib/api';
import auth from "@/lib/auth";
import { Label } from "@/components/ui/label";
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

const quickActions = [
  { label: "Optimize Resume", icon: Upload, path: "/dashboard/student/resume-skills", color: "text-blue-500", bg: "bg-blue-500/10" },
  { label: "Placement Forecast", icon: Target, path: "/dashboard/student/placement-career?tab=prediction", color: "text-emerald-500", bg: "bg-emerald-500/10" },
  { label: "Market Trends", icon: TrendingUp, path: "/dashboard/student/placement-career?tab=career", color: "text-orange-500", bg: "bg-orange-500/10" },
  { label: "Masterclasses", icon: FileText, path: "/dashboard/student/learning-resources", color: "text-purple-500", bg: "bg-purple-500/10" },
];

const StudentDashboard = () => {
  const [user, setUser] = useState<any>(() => auth.getUser()?.user);
  const [hasResume, setHasResume] = useState<boolean>(false);
  const [analysisData, setAnalysisData] = useState<any>(null);
  const [feedback, setFeedback] = useState<any[]>([]);
  const [tpoNotifications, setTpoNotifications] = useState<any[]>([]);

  const fetchAnalysis = async () => {
    try {
      const email = auth.getUser()?.user?.email;
      if (!email) return;
      const res = await fetch(`${API_BASE}/api/student-analysis/${encodeURIComponent(email)}`);
      if (res.ok) {
        const data = await res.json();
        setAnalysisData(data);
      }
    } catch (e) { /* ignore */ }
  };

  const checkResumeExists = async () => {
    const stored = auth.getUser();
    const email = stored?.user?.email;
    if (!email) return;
    try {
      const res = await fetch(`${API_BASE}/api/students/resume?email=${encodeURIComponent(email)}`);
      setHasResume(res.ok);
    } catch (e) { setHasResume(false); }
  };

  const fetchFeedback = async () => {
    try {
      const email = auth.getUser()?.user?.email;
      if (!email) return;
      const res = await fetch(`${API_BASE}/api/student/feedback/${encodeURIComponent(email)}`);
      if (res.ok) {
        const data = await res.json();
        setFeedback(data.feedback || []);
      }
    } catch (e) { }
  };

  const fetchTpoNotifications = async () => {
    try {
      const email = auth.getUser()?.user?.email;
      if (!email) return;
      const res = await fetch(`${API_BASE}/api/students/profile?email=${email}`);
      if (res.ok) {
        const data = await res.json();
        setTpoNotifications(data.student?.notifications || []);
      }
    } catch (e) { }
  };

  useEffect(() => {
    const onUpdate = () => {
      setUser(auth.getUser()?.user);
      checkResumeExists();
      fetchAnalysis();
      fetchFeedback();
    };
    window.addEventListener("storage", onUpdate);
    window.addEventListener("pms_auth_updated", onUpdate);
    window.addEventListener("pms_resume_updated", () => {
      checkResumeExists();
      fetchAnalysis();
      fetchFeedback();
    });
    checkResumeExists();
    fetchAnalysis();
    fetchFeedback();
    fetchTpoNotifications();
    return () => {
      window.removeEventListener("storage", onUpdate);
      window.removeEventListener("pms_auth_updated", onUpdate);
    };
  }, []);

  const atsScore = analysisData?.ats_metrics?.total_score || 0;
  const placementProb = analysisData?.ats_metrics?.placement_probability || 0;
  const placementAnalysis = analysisData?.ats_metrics?.placement_analysis;
  const extractedSkills = analysisData?.extracted_skills;

  const skillData = useMemo(() => {
    if (!extractedSkills) return [];
    return [
      { subject: 'Technical', A: (extractedSkills.technical?.length || 0) * 15, fullMark: 100 },
      { subject: 'Tools', A: (extractedSkills.tools?.length || 0) * 20, fullMark: 100 },
      { subject: 'Soft Skills', A: (extractedSkills.soft?.length || 0) * 25, fullMark: 100 },
      { subject: 'Languages', A: (extractedSkills.languages?.length || 0) * 30, fullMark: 100 },
      { subject: 'ATS Score', A: atsScore, fullMark: 100 },
    ].map(d => ({ ...d, A: Math.min(d.A, d.fullMark) }));
  }, [extractedSkills, atsScore]);

  const momentumData = useMemo(() => {
    const history = analysisData?.ats_metrics?.score_history || [];
    if (history.length > 0) {
      // Return actual history if available
      return history.map((h: any) => ({ name: h.label, value: h.score }));
    }
    // Fallback for demonstration if no history exists yet
    return [
      { name: 'Baseline', value: 30 },
      { name: 'Peak', value: atsScore || 50 },
    ];
  }, [analysisData, atsScore]);

  const completionItems = [
    { label: "Profile", done: true },
    { label: "Education", done: true },
    { label: "Resume", done: hasResume },
    { label: "Verification", done: atsScore > 0 },
  ];
  const completionPct = Math.round((completionItems.filter(i => i.done).length / completionItems.length) * 100);

  return (
    <DashboardLayout title="Performance Hub">
      <div className="space-y-8 animate-in fade-in duration-700">

        {/* Simplified Dashboard Header */}
        <section className="relative overflow-hidden rounded-[2rem] p-10 bg-secondary/50 border border-border/40 shadow-sm">
          <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-8">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-[10px] font-black uppercase tracking-widest text-primary">
                <Sparkles size={14} className="animate-pulse" /> Student Matrix v4.0
              </div>
              <h2 className="text-5xl font-black text-foreground tracking-tighter leading-tight">
                Welcome back, {user?.name?.split(' ')[0] || 'Member'}
              </h2>
              <p className="text-lg font-medium text-muted-foreground max-w-lg leading-relaxed">
                Your career trajectory is currently being computed. Aggregate your skills and dominate the placement season.
              </p>
            </div>
            <div className="space-y-4 max-w-3xl">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 text-primary border border-primary/20 text-[10px] font-bold uppercase tracking-widest">
                <Sparkles size={14} /> System Online
              </div>

              <div className="space-y-1">
                <h1 className="text-5xl font-bold tracking-tight text-foreground">
                  Hello, <span className="text-primary">{user?.name?.split(' ')[0] || "Student"}</span>
                </h1>
                <p className="text-lg text-muted-foreground font-medium leading-relaxed max-w-2xl">
                  {hasResume ? (placementAnalysis?.verdict || "Your profile is unique and ready for analysis.") : "Please upload your resume to see your professional placement trajectory."}
                </p>
              </div>

              {hasResume && (
                <div className="flex flex-wrap gap-3 pt-2">
                  {placementAnalysis?.persona && (
                    <div className="px-6 py-2 rounded-full bg-primary/10 text-primary font-bold text-[10px] uppercase tracking-widest">
                      {placementAnalysis.persona}
                    </div>
                  )}
                  <div className="flex items-center gap-2 px-6 py-2 rounded-full bg-secondary text-muted-foreground border border-border/50">
                    <Target size={16} className="text-primary" />
                    <span className="font-bold text-[10px] uppercase tracking-widest">Calculated ATS: {atsScore}%</span>
                  </div>
                  <div className="flex items-center gap-2 px-6 py-2 rounded-full bg-primary/10 text-primary border border-primary/20">
                    <TrendingUp size={16} />
                    <span className="font-bold text-[10px] uppercase tracking-widest">Placement Readiness: {Math.round(placementAnalysis?.combined_score || atsScore)}%</span>
                  </div>
                </div>
              )}
            </div>

            {/* Circular Dial - Only visible if resume exists */}
            {hasResume && (
              <div className="relative w-48 h-48 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90 transform">
                  <circle cx="96" cy="96" r="85" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-secondary" />
                  <circle cx="96" cy="96" r="85" stroke="currentColor" strokeWidth="12" fill="transparent" strokeDasharray={534} strokeDashoffset={534 - (534 * (atsScore)) / 100} className="text-primary drop-shadow-sm transition-all duration-1000 ease-out" strokeLinecap="round" />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="text-6xl font-bold text-foreground tracking-tight">{atsScore}</span>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground opacity-60">ATS Score</span>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Main Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pb-8">

          {/* Career Momentum - Larger Font */}
          <Card className="md:col-span-8 premium-border hover:shadow-2xl transition-all duration-500 overflow-hidden">
            <CardHeader className="p-8">
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="text-3xl font-bold tracking-tight">Career Momentum</CardTitle>
                  <CardDescription className="text-base font-semibold text-muted-foreground/60">Success probability forecast across timelines</CardDescription>
                </div>
                <div className="p-4 bg-primary/10 rounded-[1.5rem] text-primary">
                  <TrendingUp size={28} />
                </div>
              </div>
            </CardHeader>
            <CardContent className="h-[350px] p-0">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={momentumData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <Tooltip
                    contentStyle={{ borderRadius: '1.5rem', border: 'none', boxShadow: '0 20px 50px -10px rgba(0,0,0,0.3)', background: 'white', fontWeight: 900, fontSize: '14px' }}
                  />
                  <Area type="monotone" dataKey="value" stroke="hsl(var(--primary))" strokeWidth={5} fillOpacity={1} fill="url(#colorValue)" />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* ATS Calculation Breakdown - TRANSPARENCY CARD */}
          <Card className="md:col-span-4 premium-border hover:shadow-2xl transition-all duration-500 bg-secondary/5">
            <CardHeader className="p-8 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-lg text-primary"><ShieldCheck size={20} /></div>
                <div>
                  <CardTitle className="text-xl font-bold tracking-tight">Calculation Audit</CardTitle>
                  <CardDescription className="text-xs font-semibold">Calculated ATS Score Components</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="px-8 pb-8 space-y-4">
              {analysisData?.ats_metrics?.breakdown ? (
                Object.entries(analysisData.ats_metrics.breakdown).map(([key, value]: [string, any]) => (
                  <div key={key} className="space-y-1.5">
                    <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest opacity-60">
                      <span>{key.replace('_', ' ')}</span>
                      <span className="text-primary">{value}/20</span>
                    </div>
                    <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary transition-all duration-1000"
                        style={{ width: `${(value / 20) * 100}%` }}
                      />
                    </div>
                  </div>
                ))
              ) : (
                <div className="h-40 flex flex-col items-center justify-center text-center space-y-2 opacity-30 italic">
                  <Zap size={32} />
                  <p className="text-xs font-bold uppercase tracking-widest">No breakdown data.<br />Upload resume to calculate.</p>
                </div>
              )}
              <div className="pt-4 mt-4 border-t border-border/40">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold uppercase tracking-widest opacity-40">Total Resume Score</span>
                  <span className="text-2xl font-black text-primary">{atsScore}/100</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Metrics Ribbon - Only show if hasResume */}
          <div className={`md:col-span-12 grid grid-cols-2 lg:grid-cols-4 gap-6 ${!hasResume ? 'opacity-50 grayscale pointer-events-none' : ''}`}>
            {[
              { label: "ATS Health", val: `${atsScore}%`, icon: ShieldCheck, color: "text-blue-500", bg: "bg-blue-500/10" },
              { label: "Market Demand", val: `${placementAnalysis?.market_demand || 0}%`, icon: Flame, color: "text-orange-500", bg: "bg-orange-500/10" },
              { label: "Salary Cap", val: `₹${placementAnalysis?.salary_estimate?.min || 0}L`, icon: Award, color: "text-purple-500", bg: "bg-purple-500/10" },
              { label: "Skills Found", val: extractedSkills?.technical?.length || 0, icon: Code, color: "text-emerald-500", bg: "bg-emerald-500/10" },
            ].map((m, i) => (
              <div key={i} className="p-8 rounded-[2rem] bg-card border border-border/50 shadow-sm transition-all hover:shadow-xl hover:-translate-y-1">
                <div className={`w-14 h-14 rounded-2xl ${m.bg} ${m.color} flex items-center justify-center mb-5`}>
                  <m.icon size={28} />
                </div>
                <div className="text-4xl font-bold mb-1">{m.val}</div>
                <div className="text-xs font-bold text-muted-foreground uppercase tracking-[0.2em]">{m.label}</div>
              </div>
            ))}
          </div>

          {/* Competency Mesh - Repositioned */}
          <Card className="md:col-span-6 premium-border hover:shadow-2xl transition-all duration-500">
            <CardHeader className="p-8">
              <CardTitle className="text-2xl font-bold">Competency Matrix</CardTitle>
              <CardDescription className="text-sm font-semibold">Multidimensional skill analysis</CardDescription>
            </CardHeader>
            <CardContent className="h-[300px] flex items-center justify-center p-0">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart outerRadius="70%" data={skillData}>
                  <PolarGrid stroke="hsl(var(--muted))" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11, fontWeight: 800 }} />
                  <Radar name="Skills" dataKey="A" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.4} />
                </RadarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Verification Track - Repositioned/Resized */}
          {/* Faculty Feedback Section */}
          {feedback.length > 0 && (
            <Card className="md:col-span-6 glass-card border-primary/20 bg-primary/5 shadow-2xl rounded-[2.5rem] overflow-hidden">
              <CardHeader className="p-10 pb-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <CardTitle className="text-2xl font-black flex items-center gap-3 tracking-tight">
                      <div className="p-3 bg-primary/20 rounded-2xl text-primary">
                        <Award size={28} />
                      </div>
                      Faculty Guidance Hub
                    </CardTitle>
                    <span className="px-3 py-1 bg-primary/10 text-primary text-[10px] font-bold rounded-full uppercase tracking-widest border border-primary/20">{feedback.length} feedback{feedback.length > 1 ? 's' : ''}</span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2 rounded-xl font-bold text-xs hover:bg-primary hover:text-white transition-all"
                    asChild
                  >
                    <Link to="/dashboard/student/faculty-feedback">
                      View All <ArrowUpRight size={14} />
                    </Link>
                  </Button>
                </div>
                <CardDescription className="text-sm font-bold uppercase tracking-widest">Personalized suggestions from your mentors</CardDescription>
              </CardHeader>
              <CardContent className="p-10 pt-0 space-y-6">
                {feedback.slice(0, 3).map((fb, i) => (
                  <div key={i} className="p-6 bg-white/50 backdrop-blur-xl border border-white rounded-[2rem] shadow-sm relative group hover:shadow-lg transition-all">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-violet-500 flex items-center justify-center text-white font-black text-xs shadow-md">
                          {fb.facultyName?.charAt(0) || 'F'}
                        </div>
                        <div>
                          <p className="font-bold text-lg text-foreground">{fb.facultyName || 'Faculty Member'}</p>
                          <p className="text-[10px] font-bold text-muted-foreground uppercase">{new Date(fb.createdAt).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <div className="p-2 bg-emerald-500/10 rounded-xl text-emerald-600">
                        <Zap size={18} />
                      </div>
                    </div>
                    <p className="text-muted-foreground font-medium leading-relaxed italic text-lg line-clamp-2">"{fb.message}"</p>
                  </div>
                ))}
                {feedback.length > 3 && (
                  <div className="text-center pt-2">
                    <Button variant="ghost" size="sm" className="gap-2 font-bold text-primary hover:bg-primary/10 rounded-xl" asChild>
                      <Link to="/dashboard/student/faculty-feedback">
                        See {feedback.length - 3} more feedback{feedback.length - 3 > 1 ? 's' : ''} <ChevronRight size={14} />
                      </Link>
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* TPO Recruitment Updates */}
          <Card className="md:col-span-6 bg-gradient-to-br from-emerald-600/5 via-background to-background border-emerald-500/20 shadow-2xl rounded-[2.5rem] overflow-hidden group">
            <CardHeader className="p-10 pb-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <CardTitle className="text-2xl font-black flex items-center gap-3 tracking-tight">
                    <div className="p-3 bg-emerald-500/20 rounded-2xl text-emerald-600 group-hover:scale-110 transition-transform duration-500">
                      <Bell size={28} />
                    </div>
                    TPO Tracking
                  </CardTitle>
                  <span className="px-3 py-1 bg-emerald-500/10 text-emerald-600 text-[10px] font-bold rounded-full uppercase tracking-widest border border-emerald-500/20">Recruitment Hub</span>
                </div>
              </div>
              <CardDescription className="text-sm font-bold uppercase tracking-widest pt-1">Real-time status updates from Placement Cell</CardDescription>
            </CardHeader>
            <CardContent className="p-10 pt-0 space-y-6">
              {tpoNotifications.length > 0 ? (
                tpoNotifications.slice(0, 3).map((notif, i) => (
                  <div key={i} className="p-6 bg-white/50 backdrop-blur-xl border border-emerald-500/10 rounded-[2rem] shadow-sm relative group hover:shadow-lg transition-all border-l-4 border-l-emerald-500">
                    <div className="flex justify-between items-start mb-2">
                      <p className="font-black text-lg text-foreground tracking-tight">{notif.title}</p>
                      <span className="text-[10px] font-black text-muted-foreground uppercase opacity-40">{new Date(notif.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="text-muted-foreground font-medium leading-relaxed text-base">{notif.message}</p>
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center p-12 text-center space-y-4 opacity-30">
                  <CheckCircle2 className="w-12 h-12 text-muted-foreground" />
                  <p className="font-black text-xs uppercase tracking-[0.2em]">All recruitment protocols current</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="md:col-span-6 glass-card border-white/40 shadow-2xl rounded-[2.5rem] overflow-hidden group">
            <CardHeader className="p-10 pb-6">
              <CardTitle className="text-2xl font-black flex items-center gap-3 tracking-tight">
                <div className="p-3 bg-primary/10 rounded-2xl text-primary">
                  <ArrowUpRight size={28} className="group-hover:rotate-45 transition-transform duration-500" />
                </div>
                Strategic Insights
              </CardTitle>
            </CardHeader>
            <CardContent className="p-10 pt-0 space-y-8">
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-base font-black text-foreground">ATS Optimization</p>
                    <p className="text-sm text-muted-foreground">Match with industry benchmarks</p>
                  </div>
                  <p className="text-3xl font-black text-primary">{atsScore}%</p>
                </div>
                <Progress value={atsScore} className="h-4 rounded-full" />
              </div>

              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-base font-black text-foreground">Placement Velocity</p>
                    <p className="text-sm text-muted-foreground">Current hiring probability</p>
                  </div>
                  <p className="text-3xl font-black text-emerald-500">{placementProb}%</p>
                </div>
                <Progress value={placementProb} className="h-4 rounded-full" />
              </div>
            </CardContent>
          </Card>
          <Card className="md:col-span-6 premium-border">
            <CardHeader className="p-8 pb-4">
              <CardTitle className="text-sm font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                <ShieldCheck size={16} className="text-emerald-500" /> Verification Track
              </CardTitle>
            </CardHeader>
            <CardContent className="px-8 space-y-6">
              <div className="flex items-center justify-between">
                <span className="text-5xl font-bold tracking-tighter">{completionPct}%</span>
                <span className="text-xs font-bold bg-emerald-500/10 text-emerald-600 px-4 py-1.5 rounded-full border border-emerald-500/20">System Verified</span>
              </div>
              <Progress value={completionPct} className="h-3" />
              <div className="grid grid-cols-2 gap-3 mt-6">
                {completionItems.map((item, i) => (
                  <div key={i} className={`flex items-center gap-3 p-4 rounded-2xl border text-[10px] font-bold uppercase tracking-widest transition-all ${item.done ? "bg-emerald-500/5 border-emerald-500/10 text-emerald-600 shadow-sm" : "bg-muted/30 border-transparent text-muted-foreground/30"}`}>
                    <div className={`w-4 h-4 rounded-full flex items-center justify-center ${item.done ? "bg-emerald-500 text-white" : "bg-muted text-transparent"}`}>
                      {item.done && "✓"}
                    </div>
                    {item.label}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions Row */}
          <div className="md:col-span-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-4">
            {quickActions.map((action, i) => (
              <Button key={i} variant="outline" className="h-24 justify-start gap-5 rounded-[2rem] border-none shadow-sm hover:shadow-2xl hover:-translate-y-1 transition-all bg-card/60 backdrop-blur-sm group p-6" asChild>
                <Link to={action.path}>
                  <div className={`p-4 rounded-[1.5rem] ${action.bg} ${action.color} group-hover:scale-110 transition-transform`}>
                    <action.icon size={28} />
                  </div>
                  <div className="text-left">
                    <span className="block font-bold text-base">{action.label}</span>
                    <span className="text-[10px] font-bold opacity-30 uppercase tracking-[0.2em] flex items-center gap-1 group-hover:text-primary transition-colors">
                      Activate <ArrowUpRight size={12} />
                    </span>
                  </div>
                </Link>
              </Button>
            ))}
          </div>

          {/* New: Strategic Skill Radar Section - Only if hasResume */}
          {hasResume && (
            <Card className="md:col-span-12 premium-border bg-gradient-to-r from-blue-500/5 to-purple-500/5 hover:shadow-xl transition-all duration-700">
              <CardHeader className="p-8">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-purple-500/10 rounded-2xl text-purple-600">
                    <Zap size={24} />
                  </div>
                  <div>
                    <CardTitle className="text-2xl font-bold">Strategic Skill Acquisition</CardTitle>
                    <CardDescription className="text-sm font-semibold">Priority targets to unlock premium MNC placements</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="px-8 pb-8">
                <div className="grid md:grid-cols-3 gap-6">
                  {(analysisData?.suggested_roles?.[0]?.missing_skills || ["System Design", "Cloud Architecture", "Advanced Algorithms"]).slice(0, 3).map((skill: string, i: number) => (
                    <div key={i} className="p-6 rounded-[2rem] bg-white dark:bg-black/20 border border-border/40 shadow-sm group hover:border-purple-500/50 transition-all">
                      <div className="flex justify-between items-start mb-4">
                        <span className="px-3 py-1 bg-purple-500/10 text-purple-600 rounded-full text-[10px] font-bold uppercase tracking-widest">Critical Gap</span>
                        <ArrowUpRight size={16} className="text-muted-foreground group-hover:text-purple-600 transition-colors" />
                      </div>
                      <div className="text-xl font-bold mb-2">{skill}</div>
                      <div className="text-xs font-semibold text-muted-foreground mb-4">Market Demand: High</div>
                      <Progress value={Math.random() * 40 + 20} className="h-1.5" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

        </div>
      </div>
    </DashboardLayout>
  );
};

export default StudentDashboard;