import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
// Switch import removed — PlacementTraining toggle no longer needed
import { Badge } from "@/components/ui/badge";
import {
  TrendingUp,
  Target,
  Map,
  Briefcase,
  Loader2,
  Flame,
  IndianRupee,
  ShieldCheck,
  UserCheck,
  Calculator,
  Zap,
  Activity,
  Sparkles,
  ArrowUpRight,
  ArrowRight,
  ChevronDown,
  CheckCircle
} from "lucide-react";

import { useLocation, Link } from "react-router-dom";
import { useState, useEffect } from "react";
import API_BASE from "@/lib/api";
import auth from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";

const PlacementCareer = () => {
  const { toast } = useToast();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState<string>(() => "prediction");
  const [analysisData, setAnalysisData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Prediction State
  const [predicting, setPredicting] = useState(false);
  const [generatingRoadmap, setGeneratingRoadmap] = useState(false);
  const [predictionResult, setPredictionResult] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    CGPA: "" as string,
    Experience: "" as string,
    Projects: "" as string,
    Workshops: "" as string,
    AptitudeTestScore: "" as string,
  });

  useEffect(() => {
    try {
      const params = new URLSearchParams(location.search);
      const tab = params.get("tab");
      if (tab === "prediction" || tab === "career") setActiveTab(tab);
    } catch (e) {
      /* ignore */
    }
  }, [location.search]);

  const fetchAnalysis = async () => {
    try {
      const stored = auth.getUser();
      const email = stored?.user?.email;
      if (!email) return;

      const res = await fetch(`${API_BASE}/api/student-analysis/${encodeURIComponent(email)}`);
      if (res.ok) {
        const data = await res.json();
        setAnalysisData(data);

        // Pre-fill form data from resume analysis if available
        if (data?.student) {
          const atsScore = data.ats_metrics?.total_score;
          setFormData({
            CGPA: data.student?.cgpa || "",
            Experience: data.resume_experience ? String(Math.min(data.resume_experience.length, 3)) : "",
            Projects: data.resume_projects ? String(Math.min(data.resume_projects.length, 4)) : "",
            Workshops: data.resume_certifications ? String(Math.min(data.resume_certifications.length, 5)) : "",
            AptitudeTestScore: data.student?.aptitude_score || atsScore || "",
          });

          // Sync prediction result from backend state if it exists — REMOVED to only show on manual click
          /* 
          if (data.student.ats_metrics?.placement_probability !== undefined) {
            setPredictionResult(data.student.ats_metrics.placement_probability);
          }
          */
        }
      }
    } catch (e) {
      /* ignore */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalysis();
    window.addEventListener("pms_resume_updated", fetchAnalysis);
    return () => window.removeEventListener("pms_resume_updated", fetchAnalysis);
  }, []);

  const handlePredict = async () => {
    setPredicting(true);
    try {
      const payload = {
        CGPA: parseFloat(formData.CGPA) || 0,
        Experience: parseInt(formData.Experience) || 0,
        Projects: parseInt(formData.Projects) || 0,
        Workshops: parseInt(formData.Workshops) || 0,
        AptitudeTestScore: parseFloat(formData.AptitudeTestScore) || 0,
        StudentEmail: auth.getUser()?.user?.email,
      };

      const res = await fetch(`${API_BASE}/api/predict-placement`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok && data.placement_probability !== undefined) {
        // Update both the high-level probability and the detailed analysis
        setPredictionResult(data.placement_probability);

        if (data.placement_analysis) {
          setAnalysisData((prev: any) => ({
            ...prev,
            has_analysis: true, // Ensure we show the results area
            ats_metrics: {
              ...(prev?.ats_metrics || {}),
              placement_analysis: data.placement_analysis,
              placement_probability: data.placement_probability
            }
          }));
        }

        const combined = data.placement_analysis?.combined_score !== undefined
          ? data.placement_analysis.combined_score
          : data.placement_probability;

        toast({
          title: "Analysis Success",
          description: `Your placement readiness has been calculated at ${Math.round(combined)}%.`,
        });
      } else {
        toast({
          title: "Analysis Failed",
          description: data.detail || "Could not generate updated forecast.",
          variant: "destructive",
        });
      }
    } catch (e) {
      toast({
        title: "Error",
        description: "Network error during analysis.",
        variant: "destructive",
      });
    } finally {
      setPredicting(false);
    }
  };

  const handleGenerateRoadmap = async () => {
    setGeneratingRoadmap(true);
    try {
      const stored = auth.getUser();
      const email = stored?.user?.email;
      if (!email) return;

      const allRoles = suggestedRolesRaw.map((r: any) => r.title);
      const payload = {
        skills: analysisData?.extracted_skills ? Object.values(analysisData.extracted_skills).flat() : [],
        ats_score: analysisData?.ats_metrics?.total_score || 0,
        placement_probability: analysisData?.ats_metrics?.placement_probability || predictionResult || 0,
        roles: allRoles.length > 0 ? allRoles : ["Software Engineer", "Full Stack Developer", "Data Analyst"],
        email: email
      };

      const res = await fetch(`${API_BASE}/api/generate-career-roadmap`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setAnalysisData((prev: any) => ({
          ...prev,
          student: {
            ...prev?.student,
            gemini_roadmaps: data.roadmaps
          }
        }));
        toast({
          title: "Roadmaps Generated",
          description: "Personalized career roadmaps are ready",
        });
      } else {
        toast({
          title: "Generation Failed",
          description: data.message || "Could not generate AI roadmaps.",
          variant: "destructive",
        });
      }
    } catch (e: any) {
      toast({
        title: "Error",
        description: `Error: ${e.message || "Network error during roadmap generation."}`,
        variant: "destructive",
      });
    } finally {
      setGeneratingRoadmap(false);
    }
  };

  const atsScore = analysisData?.ats_metrics?.total_score || 0;
  const hasAnalysis = analysisData?.has_analysis || (!!analysisData?.student); // Adjusted for data structure
  const suggestedRolesRaw = analysisData?.suggested_roles || [];
  const geminiRoadmaps = analysisData?.student?.gemini_roadmaps || [];

  // Merge Gemini roadmaps if available
  const suggestedRoles = geminiRoadmaps.length > 0 ? geminiRoadmaps.map((map: any) => {
    const originalRole = suggestedRolesRaw.find((r: any) => r.title === map.role_title);
    return {
      title: map.role_title,
      description: map.career_goal,
      match_percentage: originalRole ? originalRole.match_percentage : map.system_match,
      reason: map.job_preparation_strategy,
      missing_skills: map.skill_gaps,
      roadmap: [...map.learning_plan_3_months, ...map.learning_plan_6_months],
      isGemini: true
    };
  }) : suggestedRolesRaw;

  const placementAnalysis = analysisData?.ats_metrics?.placement_analysis;

  const displayScore = predictionResult !== null
    ? Math.round(placementAnalysis?.combined_score ?? predictionResult)
    : 0;

  // Final check: if predictionResult is null, we should probably hide the Persona section too
  const showResults = predictionResult !== null;

  if (loading) {
    return (
      <DashboardLayout title="Placement & Career">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Placement & Career">
      <div className="max-w-6xl mx-auto space-y-10 animate-in fade-in duration-700">
        <div className="flex flex-col gap-4">
          <h1 className="text-5xl font-bold tracking-tight text-foreground">Placement Intelligence Hub</h1>
          <p className="text-xl text-muted-foreground font-medium">Evaluate your placement probability and explore career growth roadmaps.</p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 h-16 rounded-[1.5rem] bg-secondary/50 p-2 border border-border/40 backdrop-blur-xl">
            <TabsTrigger value="prediction" className="rounded-xl font-bold text-sm uppercase tracking-widest data-[state=active]:bg-white data-[state=active]:shadow-lg transition-all">
              <Calculator className="w-5 h-5 mr-3" /> Readiness Analysis
            </TabsTrigger>
            <TabsTrigger value="career" className="rounded-xl font-bold text-sm uppercase tracking-widest data-[state=active]:bg-white data-[state=active]:shadow-lg transition-all">
              <Map className="w-5 h-5 mr-3" /> Strategic Roadmaps
            </TabsTrigger>
          </TabsList>

          <TabsContent value="prediction" className="space-y-8 mt-8">
            <div className="grid lg:grid-cols-2 gap-8">
              {/* Inputs */}
              <Card className="premium-border shadow-xl rounded-[2.5rem] overflow-hidden">
                <CardHeader className="p-8 bg-secondary/10 border-b border-border/10">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-primary/10 rounded-2xl text-primary"><Target size={24} /></div>
                    <div>
                      <CardTitle className="text-2xl font-bold tracking-tight">Intelligence Matrix</CardTitle>
                      <CardDescription className="text-base font-semibold text-muted-foreground/60">Fill in your academic and professional details for a quick analysis</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-8 space-y-6">
                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <Label className="text-xs font-bold uppercase tracking-widest opacity-50 italic">Academic CGPA</Label>
                      <Input
                        type="number"
                        value={formData.CGPA}
                        step="0.01"
                        min="0"
                        max="10"
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          if (val < 0) return;
                          setFormData({ ...formData, CGPA: e.target.value });
                          setPredictionResult(null); // Clear result on change
                        }}
                        className="h-14 rounded-2xl bg-secondary/20 border-none font-bold text-lg focus:bg-white transition-all text-foreground"
                        placeholder="Enter CGPA"
                      />
                    </div>
                    <div className="space-y-3">
                      <Label className="text-xs font-bold uppercase tracking-widest opacity-50 italic">Experience (Years)</Label>
                      <Input
                        type="number"
                        value={formData.Experience}
                        min="0"
                        onChange={(e) => {
                          const val = parseInt(e.target.value);
                          if (val < 0) return;
                          setFormData({ ...formData, Experience: e.target.value });
                          setPredictionResult(null); // Clear result on change
                        }}
                        className="h-14 rounded-2xl bg-secondary/20 border-none font-bold text-lg focus:bg-white transition-all text-foreground"
                        placeholder="Years of work"
                      />
                    </div>
                    <div className="space-y-3">
                      <Label className="text-xs font-bold uppercase tracking-widest opacity-50 italic">Total Projects</Label>
                      <Input
                        type="number"
                        value={formData.Projects}
                        min="0"
                        onChange={(e) => {
                          const val = parseInt(e.target.value);
                          if (val < 0) return;
                          setFormData({ ...formData, Projects: e.target.value });
                          setPredictionResult(null); // Clear result on change
                        }}
                        className="h-14 rounded-2xl bg-secondary/20 border-none font-bold text-lg focus:bg-white transition-all text-foreground"
                        placeholder="Number of projects"
                      />
                    </div>
                    <div className="space-y-3">
                      <Label className="text-xs font-bold uppercase tracking-widest opacity-50 italic">Certifications / Workshops</Label>
                      <Input
                        type="number"
                        value={formData.Workshops}
                        min="0"
                        onChange={(e) => {
                          const val = parseInt(e.target.value);
                          if (val < 0) return;
                          setFormData({ ...formData, Workshops: e.target.value });
                          setPredictionResult(null); // Clear result on change
                        }}
                        className="h-14 rounded-2xl bg-secondary/20 border-none font-bold text-lg focus:bg-white transition-all text-foreground"
                        placeholder="Number of certifications"
                      />
                    </div>
                    <div className="space-y-3 col-span-2">
                      <Label className="text-xs font-bold uppercase tracking-widest opacity-50 italic">Aptitude Test Score</Label>
                      <Input
                        type="number"
                        value={formData.AptitudeTestScore}
                        min="0"
                        max="100"
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          if (val < 0) return;
                          setFormData({ ...formData, AptitudeTestScore: e.target.value });
                          setPredictionResult(null); // Clear result on change
                        }}
                        className="h-14 rounded-2xl bg-secondary/20 border-none font-bold text-lg focus:bg-white transition-all text-foreground"
                        placeholder="Aptitude score"
                      />
                      <div className="text-[9px] font-bold text-muted-foreground/40 uppercase tracking-wider">Syncs with ATS Score ({atsScore})</div>
                    </div>
                  </div>

                  <Button
                    onClick={handlePredict}
                    className="w-full h-16 rounded-[1.5rem] text-xl font-bold shadow-2xl glow-shadow-primary hover:scale-[1.01] active:scale-95 transition-all"
                    disabled={predicting}
                  >
                    {predicting ? <Loader2 className="w-6 h-6 animate-spin mr-3" /> : <Zap className="w-6 h-6 mr-3" />}
                    Generate Prediction Score
                  </Button>
                </CardContent>
              </Card>

              {/* Result Area */}
              <div className="space-y-8">
                {predictionResult !== null ? (
                  <Card className="premium-border overflow-hidden rounded-[2.5rem] relative group h-full shadow-2xl">
                    <div className="absolute inset-0 bg-gradient-to-br from-primary via-violet-600 to-indigo-900 group-hover:scale-105 duration-1000 transition-transform"></div>
                    <div className="absolute inset-0 bg-black/5 backdrop-blur-[2px]"></div>

                    <CardContent className="relative z-10 p-12 h-full flex flex-col justify-between text-white">
                      <div className="space-y-6">
                        <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-white/10 border border-white/20 text-[10px] font-bold uppercase tracking-widest shadow-xl backdrop-blur-md">Forecast Analysis v4.2</div>
                        <h3 className="text-5xl font-extrabold leading-none tracking-tighter">Your Standing Score</h3>
                        <p className="text-xl text-white/70 font-medium leading-relaxed italic">
                          Based on our institutional analytical model, your current estimated placement readiness is <span className="text-white font-black underline decoration-primary underline-offset-4">{displayScore}%</span>.
                        </p>
                      </div>

                      <div className="bg-white/10 backdrop-blur-md rounded-[2.5rem] p-10 mt-10 border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.3)] relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-10 opacity-10"><TrendingUp size={120} /></div>
                        <div className="text-8xl font-black tracking-tighter leading-none mb-4">{displayScore}%</div>
                        <div className="h-4 bg-white/20 rounded-full overflow-hidden">
                          <div className="h-full bg-emerald-400 shadow-[0_0_30px_rgba(52,211,153,0.8)] transition-all duration-1000" style={{ width: `${displayScore}%` }}></div>
                        </div>
                        <div className="flex justify-between items-center mt-6 text-[10px] font-black uppercase tracking-[0.2em] opacity-80">
                          <div className="flex flex-col">
                            <span>Ready Factor</span>
                            <span className="text-[8px] opacity-40">Holistic Score</span>
                          </div>
                          <div className="flex flex-col items-end">
                            <span>Benchmark</span>
                            <span className="text-[8px] opacity-40">MNC Standard</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  <Card className="h-full border-dashed premium-border flex flex-col items-center justify-center p-12 text-center bg-secondary/5">
                    <div className="w-24 h-24 bg-primary/10 rounded-[2.5rem] flex items-center justify-center mb-8 shadow-inner border border-primary/10"><Calculator size={40} className="text-primary/40" /></div>
                    <h4 className="text-2xl font-bold mb-4">Awaiting Parameters</h4>
                    <p className="text-muted-foreground font-bold max-w-xs uppercase text-[10px] tracking-[0.2em] leading-loose opacity-60">Enter your details on the left to generate your personalized placement forecast.</p>
                  </Card>
                )}
              </div>
            </div>

            {/* Qualitative Synthesis (Persona) */}
            {showResults && placementAnalysis && (
              <div className="space-y-8 mt-12 animate-in fade-in slide-in-from-bottom-8 duration-1000">
                <div className="relative overflow-hidden group rounded-[3rem] p-12 bg-secondary/50 border border-border/40 shadow-sm transition-all hover:bg-secondary/60">
                  <div className="relative z-10 flex flex-col md:flex-row items-center gap-12">
                    <div className="w-36 h-36 bg-primary/10 rounded-[2.5rem] flex items-center justify-center p-8 border border-primary/20 shadow-xl group-hover:scale-105 transition-transform duration-700">
                      <UserCheck className="w-full h-full text-primary" />
                    </div>
                    <div className="text-center md:text-left space-y-4 flex-1">
                      <div className="inline-flex items-center gap-2 px-6 py-2 rounded-full bg-primary/10 text-primary border border-primary/20 text-[10px] font-black uppercase tracking-widest">Persona Profile</div>
                      <h2 className="text-5xl font-extrabold tracking-tight leading-none text-foreground">{placementAnalysis.persona}</h2>
                      <p className="text-xl text-muted-foreground font-semibold max-w-4xl leading-relaxed italic opacity-80">"{placementAnalysis.persona_description}"</p>
                    </div>
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-8">
                  <Card className="premium-border glass-card !bg-primary/5 hover:translate-y-[-4px] transition-all duration-500">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">Readiness Vector Breakdown</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="text-4xl font-black text-primary tracking-tighter">{placementAnalysis.readiness_level} Tier</div>
                      <div className="text-[10px] font-black uppercase tracking-widest p-2.5 bg-primary/10 rounded-xl text-center border border-primary/5">{placementAnalysis.readiness_status}</div>
                      <div className="space-y-4 pt-6 border-t border-primary/10 font-bold text-sm">
                        <div className="flex justify-between items-center">
                          <span className="text-muted-foreground font-black text-[10px] uppercase tracking-widest">Prediction Weight</span>
                          <span className="font-black text-primary">{placementAnalysis.ml_contribution}%</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-muted-foreground font-black text-[10px] uppercase tracking-widest">Profile Depth</span>
                          <span className="font-black text-primary">{placementAnalysis.ats_contribution}/100</span>
                        </div>
                        <div className="pt-4">
                          <Progress value={placementAnalysis.combined_score} className="h-3 shadow-sm" />
                          <div className="text-center mt-3 text-[10px] font-black uppercase tracking-[0.2em] opacity-30 italic">System Standing: {Math.round(placementAnalysis.combined_score)}%</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="premium-border glass-card !bg-orange-500/5 hover:translate-y-[-4px] transition-all duration-500">
                    <CardHeader className="pb-2"><CardTitle className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 flex items-center gap-2"><Flame size={12} className="text-orange-500" /> Market Intelligence</CardTitle></CardHeader>
                    <CardContent className="space-y-8">
                      <div className="flex items-end gap-3"><span className="text-6xl font-black text-orange-600 tracking-tighter leading-none">{placementAnalysis.market_demand}%</span><span className="text-[10px] font-bold text-orange-600/60 uppercase text-vertical tracking-[0.3em] font-black">Demand<br />Index</span></div>
                      <div>
                        <div className="text-[10px] font-black uppercase opacity-30 mb-3 ml-1 tracking-[0.2em]">Estimated Package Range</div>
                        <div className="p-6 bg-white dark:bg-black/20 rounded-[2rem] border border-orange-500/10 shadow-xl flex justify-between items-center group/sal hover:scale-[1.05] transition-all duration-500">
                          <span className="text-3xl font-black text-orange-600 tracking-tight">₹{placementAnalysis.salary_estimate?.min}L - ₹{placementAnalysis.salary_estimate?.max}L</span>
                          <IndianRupee className="w-8 h-8 text-emerald-500 opacity-20 group-hover/sal:opacity-100 group-hover/sal:rotate-12 transition-all" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="premium-border glass-card !bg-blue-500/5 hover:translate-y-[-4px] transition-all duration-500">
                    <CardHeader className="pb-2"><CardTitle className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 flex items-center gap-2"><ShieldCheck size={12} className="text-blue-500" /> Interview Strategy</CardTitle></CardHeader>
                    <CardContent className="space-y-6">
                      <div className="space-y-3">
                        {placementAnalysis.interview_focus?.slice(0, 4).map((f: string, i: number) => (
                          <div key={i} className="flex items-center gap-4 p-3.5 bg-white shadow-sm dark:bg-black/20 rounded-2xl border border-blue-500/10 group hover:bg-blue-600 hover:text-white transition-all cursor-default text-[11px] font-black tracking-tight uppercase"><div className="w-2 h-2 rounded-full bg-blue-500 group-hover:bg-white animate-pulse"></div>{f}</div>
                        ))}
                      </div>
                      <div className="mt-4 p-6 bg-blue-600 text-white rounded-[2rem] text-center shadow-2xl shadow-blue-500/40 border border-blue-400/20 group hover:scale-[1.02] transition-transform"><span className="text-[10px] font-black uppercase block opacity-70 mb-1 tracking-[0.3em] italic">Interview Readiness</span><span className="text-5xl font-black tracking-tighter">{Math.round((placementAnalysis.unique_markers?.selection_alpha || placementAnalysis.combined_score) / 10)}<span className="text-sm opacity-50 ml-1 font-black">/ 10</span></span></div>
                    </CardContent>
                  </Card>
                </div>

                {/* Unique Marker: Ecosystem Resonance */}
                <div className="mt-8">
                  <Card className="premium-border overflow-hidden rounded-[2.5rem] bg-secondary/30 group hover:bg-secondary/40 transition-all duration-500 border border-border/10">
                    <CardContent className="p-10 flex gap-8">
                      <div className="w-20 h-20 rounded-[1.5rem] bg-violet-600/10 text-violet-600 flex items-center justify-center shrink-0 group-hover:scale-110 group-hover:rotate-6 transition-all duration-700 shadow-inner">
                        <Zap size={36} className="fill-current" />
                      </div>
                      <div className="space-y-3">
                        <div className="flex items-center gap-3">
                          <h4 className="text-2xl font-black tracking-tight">{placementAnalysis.unique_markers?.labels?.resonance || "Ecosystem Resonance"}</h4>
                          <Badge className="bg-violet-600 font-black text-[9px] uppercase tracking-widest rounded-lg px-2">{placementAnalysis.unique_markers?.ecosystem_resonance || 0}%</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground font-semibold leading-relaxed italic opacity-80">
                          Your profile currently resonates with the <span className="text-violet-600 font-bold">Top {Math.max(1, 10 - Math.floor((placementAnalysis.unique_markers?.ecosystem_resonance || 0) / 10))}%</span> of global tech leaders and high-growth FinTech unicorns.
                        </p>
                        <div className="pt-2 flex gap-2">
                          <Badge variant="outline" className="rounded-lg text-[8px] font-black uppercase border-violet-500/20 text-violet-600 bg-violet-500/5">High-Signal Ready</Badge>
                          <Badge variant="outline" className="rounded-lg text-[8px] font-black uppercase border-violet-500/20 text-violet-600 bg-violet-500/5">Product Specialist</Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            )}
          </TabsContent>


          <TabsContent value="career" className="space-y-12 mt-8 animate-in fade-in duration-700">
            {!hasAnalysis || suggestedRoles.length === 0 ? (
              <Card className="border-dashed py-24 premium-border text-center bg-secondary/5">
                <div className="w-28 h-28 bg-primary/5 rounded-[3rem] flex items-center justify-center mx-auto mb-8 shadow-inner"><Map size={48} className="text-primary/20" /></div>
                <h3 className="text-3xl font-bold mb-4">Roadmap Locked</h3>
                <p className="text-muted-foreground font-bold mb-10 max-w-sm mx-auto uppercase text-xs tracking-widest">Analyze your metadata components to generate high-probability career vectors.</p>
                <Button className="h-14 px-12 rounded-2xl font-black shadow-2xl" asChild><Link to="/dashboard/student/resume-skills">Activate Analysis</Link></Button>
              </Card>
            ) : (
              <>
                <div className="relative overflow-hidden group rounded-[3rem] p-12 bg-secondary/50 border border-border/40 shadow-sm">
                  <div className="relative z-10 space-y-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                      <div className="flex items-center gap-4">
                        <div className="p-4 bg-primary/10 rounded-2xl border border-primary/20 text-primary shadow-sm"><Map size={36} /></div>
                        <h2 className="text-5xl font-bold tracking-tight">Strategic Trajectory</h2>
                      </div>

                      {geminiRoadmaps.length === 0 && (
                        <Button
                          onClick={handleGenerateRoadmap}
                          disabled={generatingRoadmap}
                          className="h-14 px-8 rounded-2xl font-black shadow-xl bg-primary hover:bg-primary/90 hover:scale-105 transition-all"
                        >
                          {generatingRoadmap ? <Loader2 className="w-5 h-5 animate-spin mr-3" /> : <Sparkles className="w-5 h-5 mr-3" />}
                          Generate Roadmaps
                        </Button>
                      )}
                    </div>
                    <p className="text-muted-foreground font-medium max-w-3xl text-lg italic leading-relaxed">Career roadmap based on ATS score ({atsScore}/100) and current market dynamics.</p>
                  </div>
                </div>

                {geminiRoadmaps.length === 0 ? (
                  <Card className="border-dashed py-20 premium-border text-center bg-secondary/5">
                    <div className="w-20 h-20 bg-primary/5 rounded-[2rem] flex items-center justify-center mx-auto mb-6 shadow-inner"><Sparkles size={32} className="text-primary/40" /></div>
                    <h3 className="text-2xl font-bold mb-3">Roadmaps Locked</h3>
                    <p className="text-muted-foreground font-bold mb-8 max-w-sm mx-auto uppercase text-[10px] tracking-[0.2em] opacity-60">Click the button above to generate your high probability career roadmaps</p>
                  </Card>
                ) : (
                  <div className="grid gap-10">
                    {suggestedRoles.map((role: any, idx: number) => (
                      <Card key={idx} className="overflow-hidden premium-border hover:shadow-2xl transition-all duration-700 border-l-[16px] border-l-primary group bg-white/50 dark:bg-black/20">
                        <div className="grid lg:grid-cols-12 gap-10 p-10">
                          <div className="lg:col-span-4 space-y-8">
                            <div className="space-y-4">
                              <div className="flex items-center gap-3">
                                <h3 className="text-4xl font-bold text-primary tracking-tight group-hover:translate-x-2 transition-transform duration-700">{role.title}</h3>
                              </div>
                              <p className="text-base font-medium text-muted-foreground leading-relaxed italic">"{role.description}"</p>
                            </div>
                            <div className="p-6 bg-secondary/50 rounded-[2.5rem] space-y-4 border border-border/50 shadow-inner"><div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-widest"><span>System Match</span><span className="text-primary text-sm font-bold">{role.match_percentage}%</span></div><Progress value={role.match_percentage} className="h-4" /></div>
                            <div className="p-6 bg-primary/5 rounded-[2rem] border border-primary/10 text-[10px] font-bold tracking-widest leading-relaxed text-muted-foreground uppercase"><span className="text-primary block mb-3 text-xs tracking-normal font-bold">AI Assessment</span>{role.reason}</div>
                          </div>

                          <div className="lg:col-span-4 space-y-8">
                            <div className="flex items-center gap-3"><div className="p-3 bg-primary/10 rounded-2xl"><Briefcase className="w-6 h-6 text-primary" /></div><h4 className="text-2xl font-bold">Competency Gap</h4></div>
                            {role.missing_skills && role.missing_skills.length > 0 && (
                              <div className="space-y-6">
                                <div className="text-[10px] font-bold uppercase text-muted-foreground/50 tracking-widest pb-2 border-b-2 border-primary/20">Acquisition Targets</div>
                                <div className="flex flex-wrap gap-3">{role.missing_skills.map((s: string, i: number) => (<span key={i} className="px-5 py-2 bg-red-500/10 text-red-600 dark:text-red-400 text-[10px] font-bold uppercase tracking-widest rounded-2xl border border-red-500/10 shadow-sm">{s}</span>))}</div>
                              </div>
                            )}
                          </div>

                          <div className="lg:col-span-4 bg-secondary/20 p-8 rounded-[3rem] border border-border/50 relative group/roadmap overflow-hidden shadow-inner">
                            <div className="absolute top-0 right-0 p-8 opacity-5 -rotate-12 group-hover/roadmap:rotate-0 transition-transform duration-1000"><Map size={120} /></div>
                            <h4 className="text-2xl font-bold flex items-center gap-4 mb-8 relative">Action Roadmap</h4>
                            <div className="space-y-8 relative pl-8 border-l-4 border-emerald-500/10">
                              {role.roadmap?.map((s: string, i: number) => (
                                <div key={i} className="relative group/step">
                                  <div className="absolute -left-[42px] top-1.5 w-6 h-6 rounded-full bg-white border-[6px] border-primary shadow-xl scale-75 group-hover/step:scale-100 transition-all duration-500" />
                                  <p className="text-sm font-bold text-muted-foreground/80 leading-relaxed group-hover/step:text-foreground transition-colors">{s}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default PlacementCareer;
