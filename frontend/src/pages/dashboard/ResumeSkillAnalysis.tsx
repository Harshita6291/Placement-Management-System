import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Upload,
  FileText,
  CheckCircle,
  X,
  Award,
  Code,
  Briefcase,
  GraduationCap,
  Target,
  Lightbulb,
  TrendingUp,
  RefreshCw,
  Loader2,
  AlertTriangle,
  Zap,
  Trophy,
  BookOpen,
  ChevronRight,
  Wrench,
  Star,
  Shield,
  ArrowUpRight,
  History,
} from "lucide-react";
import API_BASE from '@/lib/api';
import { useState, useRef, useEffect, useCallback } from "react";
import { useToast } from "@/hooks/use-toast";
import auth from "@/lib/auth";

// Types for the analysis data
interface ATSMetrics {
  total_score: number;
  breakdown: {
    formatting: number;
    keywords: number;
    experience_relevance: number;
    skills_match: number;
    education: number;
  };
  summary?: string;
}

interface SuggestedRole {
  title: string;
  match_percentage: number;
  reason?: string;
}

interface ExtractedSkills {
  technical?: string[];
  soft?: string[];
  tools?: string[];
  languages?: string[];
}

interface Project {
  name: string;
  description?: string;
  technologies?: string[];
  impact?: string;
}

interface Experience {
  company?: string;
  role?: string;
  duration?: string;
  highlights?: string[];
}

interface Tip {
  title: string;
  description: string;
  priority: string;
  category: string;
  icon: string;
}

interface GapsData {
  missing_high?: string[];
  missing_medium?: string[];
  coverage?: number;
  recommendation?: string;
  is_top_performer?: boolean;
  detected_track?: string;
  strengths?: string[];
  weaknesses?: string[];
  total_skills_found?: number;
  track_core_found?: number;
  track_core_total?: number;
}

interface AnalysisData {
  has_analysis: boolean;
  ats_metrics?: ATSMetrics;
  extracted_skills?: ExtractedSkills;
  suggested_roles?: SuggestedRole[];
  resume_projects?: Project[];
  resume_experience?: Experience[];
  resume_certifications?: string[];
  resume_achievements?: string[];
  resume_recommendations?: (string | Tip)[];
  resume_strengths?: string[];
  resume_weaknesses?: string[];
  resume_gaps?: GapsData;
}

const ResumeSkillAnalysis = () => {
  const { toast } = useToast();
  const [uploadedFile, setUploadedFile] = useState<{ name: string; size: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [analysisData, setAnalysisData] = useState<AnalysisData | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [autoAnalyzing, setAutoAnalyzing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Helper: sync profile fields from analysis response into localStorage
  const syncProfileToAuth = (profileData: Record<string, any>) => {
    if (!profileData || Object.keys(profileData).length === 0) return;
    try {
      const stored = auth.getUser();
      if (stored?.user) {
        const merged = { ...stored.user, ...profileData };
        auth.saveUser(merged, stored.role);
        try { window.dispatchEvent(new Event('pms_auth_updated')); } catch (e) { }
      }
    } catch (e) {
      // ignore sync errors
    }
  };

  // Fetch analysis data from the backend
  const fetchAnalysis = useCallback(async () => {
    const stored = auth.getUser();
    const email = stored?.user?.email;
    if (!email) return;

    setAnalysisLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/student-analysis/${encodeURIComponent(email)}`);
      if (res.ok) {
        const data = await res.json();
        setAnalysisData(data);

        // Sync student profile fields from the full student record
        if (data?.student) {
          syncProfileToAuth(data.student);
        }

        return data;
      }
    } catch (e) {
      // ignore - analysis may not exist yet
    } finally {
      setAnalysisLoading(false);
    }
    return null;
  }, []);

  // Auto-trigger ATS analysis after upload
  const triggerAutoAnalysis = async () => {
    const stored = auth.getUser();
    const id = stored?.user?._id || stored?.user?.id;
    if (!id) return;

    setAutoAnalyzing(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/score-resume/${encodeURIComponent(id)}`,
        { method: "POST" }
      );
      const data = await res.json();
      if (res.ok) {
        // Sync profile fields from resume analysis back to localStorage
        if (data?.updated_profile) {
          syncProfileToAuth(data.updated_profile);
        }

        // Analysis complete — show immediate results
        toast({
          title: "✨ Resume Analyzed!",
          description: `ATS Score: ${data?.result?.ats_metrics?.total_score || 'N/A'}/100 — Profile auto-updated from resume.`,
        });
        // Fetch full analysis data immediately
        await fetchAnalysis();
        try { window.dispatchEvent(new Event("pms_resume_updated")); } catch (e) { }
      } else {
        console.warn("[AutoAnalysis] Error:", data);
        startPolling();
      }
    } catch (err: any) {
      console.warn("[AutoAnalysis] Fetch failed:", err?.message);
      startPolling();
    } finally {
      setAutoAnalyzing(false);
    }
  };

  // Poll for results if auto-analysis doesn't return immediately
  const startPolling = () => {
    if (pollRef.current) clearInterval(pollRef.current);
    let attempts = 0;
    pollRef.current = setInterval(async () => {
      attempts++;
      const data = await fetchAnalysis();
      if ((data && data.has_analysis) || attempts >= 6) {
        if (pollRef.current) clearInterval(pollRef.current);
        pollRef.current = null;
        if (data?.has_analysis) {
          toast({
            title: "Analysis Ready",
            description: "Your resume analysis results are now available!",
          });
        }
      }
    }, 5000);
  };

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  const handleFileSelect = async (file: File) => {
    // Validate file type
    const validTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!validTypes.includes(file.type)) {
      toast({
        title: "Invalid File",
        description: "Please upload a PDF or DOCX file",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File Too Large",
        description: "Maximum file size is 5MB",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('resume', file);

      const stored = auth.getUser();
      const email = stored?.user?.email;

      const res = await fetch(`${API_BASE}/api/students/upload-resume`, {
        method: 'POST',
        body: formData,
        headers: {
          'X-Student-Email': email,
        },
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || 'Upload failed');

      // Use filename from response if provided
      const fileName = data?.resumeFileName || file.name;
      setUploadedFile({ name: fileName, size: file.size });

      // notify other parts of app
      try { window.dispatchEvent(new Event('pms_resume_updated')); } catch (e) { }

      toast({
        title: "📄 Resume Uploaded!",
        description: "Auto-analyzing your resume... Results will appear in a moment.",
      });

      // Auto-trigger ATS analysis immediately (no manual click needed)
      setLoading(false);
      triggerAutoAnalysis();
    } catch (err: any) {
      toast({
        title: "Upload Error",
        description: err?.message || "Failed to upload resume",
        variant: "destructive",
      });
      setLoading(false);
    }
  };

  const handleDragDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFileSelect(file);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.currentTarget.files?.[0];
    if (file) handleFileSelect(file);
  };

  // Check if a resume already exists for the logged in user
  const fetchExistingResume = async () => {
    const stored = auth.getUser();
    const email = stored?.user?.email;
    if (!email) return;
    try {
      const res = await fetch(`${API_BASE}/api/students/resume?email=${encodeURIComponent(email)}`, {
        method: 'GET',
      });
      if (!res.ok) return; // no resume
      const filename = res.headers.get('x-resume-filename') || 'Resume';
      const length = res.headers.get('content-length');
      setUploadedFile({ name: filename, size: length ? parseInt(length, 10) : 0 });
    } catch (e) {
      // ignore
    }
  };

  // remove resume
  const removeResume = async () => {
    const stored = auth.getUser();
    const email = stored?.user?.email;
    if (!email) return;
    try {
      const res = await fetch(`${API_BASE}/api/students/update`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          resumeFileName: null,
          resumeData: null,
          resumeText: null,
          ats_metrics: null,
          suggested_roles: [],
          extracted_skills: {},
          resume_projects: [],
          resume_experience: [],
          resume_education: [],
          resume_certifications: [],
          resume_achievements: [],
          resume_recommendations: [],
          resume_strengths: [],
          resume_weaknesses: [],
          resume_gaps: {},
          resume_advice: [],
          gemini_roadmap: null,
          gemini_roadmaps: []
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || 'Remove failed');
      setUploadedFile(null);
      setAnalysisData(null);
      try { window.dispatchEvent(new Event('pms_resume_updated')); } catch (e) { }
      toast({ title: 'Removed', description: 'Resume and all associated analysis data removed' });
    } catch (err: any) {
      toast({ title: 'Remove Error', description: err?.message || 'Unable to remove', variant: 'destructive' });
    }
  };

  // attempt to fetch existing resume and analysis on mount
  useEffect(() => {
    fetchExistingResume();
    fetchAnalysis();
    const onUpdate = () => {
      fetchExistingResume();
      fetchAnalysis();
    };
    window.addEventListener('storage', onUpdate);
    window.addEventListener('pms_resume_updated', onUpdate);
    return () => {
      window.removeEventListener('storage', onUpdate);
      window.removeEventListener('pms_resume_updated', onUpdate);
    };
  }, []);

  const atsMetrics = analysisData?.ats_metrics;
  const skills = analysisData?.extracted_skills;
  const suggestedRoles = analysisData?.suggested_roles;
  const projects = analysisData?.resume_projects;
  const experience = analysisData?.resume_experience;
  const recommendations = analysisData?.resume_recommendations;
  const gaps = analysisData?.resume_gaps;

  const getScoreColor = (score: number) => {
    if (score >= 75) return "text-emerald-500";
    if (score >= 50) return "text-amber-500";
    return "text-red-500";
  };

  const getScoreBg = (score: number) => {
    if (score >= 75) return "bg-emerald-500/10";
    if (score >= 50) return "bg-amber-500/10";
    return "bg-red-500/10";
  };

  const getProgressColor = (score: number, max: number) => {
    const pct = (score / max) * 100;
    if (pct >= 75) return "";
    if (pct >= 50) return "[&>div]:bg-amber-500";
    return "[&>div]:bg-red-500";
  };

  // Determine if recommendations are the new rich format (objects) or legacy (strings)
  const isRichTips = recommendations && recommendations.length > 0 && typeof recommendations[0] === 'object';

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "High": return "text-red-500 bg-red-500/10 border-red-500/20";
      case "Medium": return "text-amber-500 bg-amber-500/10 border-amber-500/20";
      case "Low": return "text-emerald-500 bg-emerald-500/10 border-emerald-500/20";
      default: return "text-blue-500 bg-blue-500/10 border-blue-500/20";
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "formatting": return <FileText className="w-5 h-5" />;
      case "keywords": return <Zap className="w-5 h-5" />;
      case "structure": return <BookOpen className="w-5 h-5" />;
      case "skills": return <Code className="w-5 h-5" />;
      case "improvements": return <Wrench className="w-5 h-5" />;
      case "strengths": return <Star className="w-5 h-5" />;
      case "general": return <Shield className="w-5 h-5" />;
      default: return <Lightbulb className="w-5 h-5" />;
    }
  };

  // Manual re-analyze
  const handleReAnalyze = async () => {
    const stored = auth.getUser();
    const id = stored?.user?._id || stored?.user?.id;
    if (!id) return;

    setAutoAnalyzing(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/score-resume/${encodeURIComponent(id)}`,
        { method: "POST" }
      );
      const data = await res.json();
      if (res.ok) {
        // Sync profile fields from re-analysis
        if (data?.updated_profile) {
          syncProfileToAuth(data.updated_profile);
        }

        toast({
          title: "✨ Analysis Updated!",
          description: `New ATS Score: ${data?.result?.ats_metrics?.total_score || 'N/A'}/100 — Profile auto-updated.`,
        });
        await fetchAnalysis();
        try { window.dispatchEvent(new Event("pms_resume_updated")); } catch (e) { }
      } else {
        toast({
          title: "Analysis Error",
          description: data?.message || data?.detail || "Failed to analyze resume.",
          variant: "destructive",
        });
      }
    } catch (e: any) {
      toast({
        title: "Error",
        description: e?.message || "Failed to reach the analysis service.",
        variant: "destructive",
      });
    } finally {
      setAutoAnalyzing(false);
    }
  };

  return (
    <DashboardLayout title="Resume & Skill Analysis">
      <div className="space-y-6">
        {/* Upload Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="text-primary" />
              Upload Your Resume
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div
              className={`border-2 border-dashed rounded-[2rem] p-16 text-center transition-all duration-500 cursor-pointer ${uploadedFile ? "border-primary bg-primary/5 shadow-inner" : "border-border/60 hover:border-primary/50 hover:bg-primary/5"
                }`}
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDragDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx"
                onChange={handleInputChange}
                className="hidden"
              />
              {uploadedFile ? (
                <div className="space-y-2">
                  <CheckCircle className="w-12 h-12 mx-auto text-primary" />
                  <p className="font-medium">{uploadedFile.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {(uploadedFile.size / 1024).toFixed(2)} KB
                  </p>
                  <div className="flex items-center justify-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        const stored = auth.getUser();
                        const email = stored?.user?.email;
                        if (!email) return;
                        window.open(`${API_BASE}/api/students/resume?email=${encodeURIComponent(email)}`, '_blank');
                      }}
                      className="gap-2"
                    >
                      Preview
                    </Button>

                    <Button
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        fileInputRef.current?.click();
                      }}
                      className="gap-2"
                    >
                      Change
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={async (e) => {
                        e.stopPropagation();
                        await removeResume();
                      }}
                      className="gap-2"
                    >
                      <X size={16} /> Remove
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <FileText className="w-12 h-12 mx-auto text-muted-foreground" />
                  <div>
                    <p className="font-medium">Drag & drop your resume here</p>
                    <p className="text-sm text-muted-foreground">or click to browse (PDF, DOCX)</p>
                  </div>
                  <Button variant="outline" disabled={loading}>
                    {loading ? "Uploading..." : "Select File"}
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Auto-analyzing indicator */}
        {(autoAnalyzing || loading) && (
          <Card className="bg-gradient-to-r from-primary/5 via-accent/5 to-primary/5 border-primary/20">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="relative">
                  <Loader2 className="w-10 h-10 animate-spin text-primary" />
                  <Zap className="w-4 h-4 text-primary absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                </div>
                <div>
                  <p className="font-semibold text-foreground">
                    {loading ? "Uploading your resume..." : "🔍 Analyzing your resume with AI..."}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {loading
                      ? "Processing file upload"
                      : "Extracting skills, projects, scoring ATS compatibility, and generating personalized tips. This may take 10-20 seconds."}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {uploadedFile && !autoAnalyzing && !loading && (
          <>
            <Card className="bg-primary/5 border-primary/20">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">
                    ✓ Resume uploaded successfully. {analysisData?.has_analysis ? "Analysis results are shown below." : "Your resume is being analyzed..."}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={handleReAnalyze}
                      disabled={autoAnalyzing}
                      className="gap-2"
                    >
                      {autoAnalyzing ? (
                        <><Loader2 className="w-4 h-4 animate-spin" /> Analyzing...</>
                      ) : (
                        <><RefreshCw size={16} /> Re-Analyze</>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => fetchAnalysis()}
                      disabled={analysisLoading}
                      className="gap-2"
                    >
                      {analysisLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw size={16} />}
                      Refresh
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Analysis Results */}
            {analysisData?.has_analysis ? (
              <Tabs defaultValue="ats" className="space-y-4">
                <TabsList className="grid w-full grid-cols-6 max-w-3xl">
                  <TabsTrigger value="ats" className="gap-1.5 text-xs sm:text-sm">
                    <Award size={14} /> ATS Score
                  </TabsTrigger>
                  <TabsTrigger value="skills" className="gap-1.5 text-xs sm:text-sm">
                    <Code size={14} /> Skills
                  </TabsTrigger>
                  <TabsTrigger value="experience" className="gap-2 font-black data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-lg rounded-xl transition-all">
                    <History size={16} /> Experience
                  </TabsTrigger>
                  <TabsTrigger value="projects" className="gap-1.5 text-xs sm:text-sm">
                    <Briefcase size={14} /> Projects
                  </TabsTrigger>
                  <TabsTrigger value="roles" className="gap-1.5 text-xs sm:text-sm">
                    <Target size={14} /> Roles
                  </TabsTrigger>
                  <TabsTrigger value="tips" className="gap-1.5 text-xs sm:text-sm">
                    <Lightbulb size={14} /> Tips
                  </TabsTrigger>
                </TabsList>

                {/* ATS Score Tab */}
                <TabsContent value="ats" className="space-y-4">
                  {atsMetrics && (
                    <>
                      {/* Overall Score */}
                      <Card className="overflow-hidden">
                        <div className="relative overflow-hidden p-10 bg-secondary/5 border-b border-border/50">
                          <div className="relative z-10 flex flex-col md:flex-row items-center gap-12">
                            {/* Score Circle */}
                            <div className="relative w-56 h-56 flex items-center justify-center">
                              <svg className="w-full h-full transform -rotate-90">
                                <circle
                                  cx="112"
                                  cy="112"
                                  r="100"
                                  className="fill-none stroke-secondary"
                                  strokeWidth="12"
                                />
                                <circle
                                  cx="112"
                                  cy="112"
                                  r="100"
                                  className={`fill-none stroke-primary transition-all duration-1000 ease-out`}
                                  strokeWidth="18"
                                  strokeDasharray={628}
                                  strokeDashoffset={628 - (628 * atsMetrics.total_score) / 100}
                                  strokeLinecap="round"
                                />
                              </svg>
                              <div className="absolute inset-0 flex flex-col items-center justify-center">
                                <span className={`text-5xl font-bold ${getScoreColor(atsMetrics.total_score)}`}>
                                  {atsMetrics.total_score}
                                </span>
                                <span className="text-[10px] font-bold uppercase tracking-widest opacity-40">ATS Score</span>
                              </div>
                              <div className={`absolute inset-0 rounded-full blur-3xl opacity-30 -z-10 bg-primary`}></div>
                            </div>

                            <div className="flex-1 text-center md:text-left space-y-4">
                              <h2 className="text-3xl font-bold tracking-tight leading-none">ATS Score</h2>
                              <div className={`inline-flex px-4 py-1.5 rounded-xl font-bold text-xs uppercase tracking-widest shadow-md ${getScoreBg(atsMetrics.total_score)} ${getScoreColor(atsMetrics.total_score)} underline decoration-2 underline-offset-4`}>
                                {atsMetrics.total_score >= 75 ? "Elite Standing" : atsMetrics.total_score >= 50 ? "Competitive" : "Action Required"}
                              </div>
                              {atsMetrics.summary && (
                                <p className="text-lg text-muted-foreground font-medium max-w-xl leading-relaxed italic opacity-80 decoration-primary/20">
                                  "{atsMetrics.summary}"
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      </Card>

                      {/* Breakdown */}
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <TrendingUp className="text-primary" />
                            Score Breakdown
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          {atsMetrics.breakdown && Object.entries(atsMetrics.breakdown).map(([key, value]) => (
                            <div key={key} className="space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="font-medium capitalize">
                                  {key.replace(/_/g, " ")}
                                </span>
                                <span className={`text-sm font-semibold ${getScoreColor((value / 20) * 100)}`}>
                                  {value}/20
                                </span>
                              </div>
                              <Progress
                                value={(value / 20) * 100}
                                className={`h-2 ${getProgressColor(value, 20)}`}
                              />
                            </div>
                          ))}
                        </CardContent>
                      </Card>
                    </>
                  )}
                </TabsContent>

                {/* Skills Tab */}
                <TabsContent value="skills" className="space-y-4">
                  {skills && (
                    <div className="grid md:grid-cols-2 gap-4">
                      {skills.technical && skills.technical.length > 0 && (
                        <Card>
                          <CardHeader>
                            <CardTitle className="text-lg flex items-center gap-2">
                              <Code className="w-5 h-5 text-blue-500" />
                              Technical Skills
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <div className="flex flex-wrap gap-2">
                              {skills.technical.map((skill, i) => (
                                <span
                                  key={i}
                                  className="px-3 py-1.5 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-full text-sm font-medium"
                                >
                                  {skill}
                                </span>
                              ))}
                            </div>
                          </CardContent>
                        </Card>
                      )}

                      {skills.soft && skills.soft.length > 0 && (
                        <Card>
                          <CardHeader>
                            <CardTitle className="text-lg flex items-center gap-2">
                              <Lightbulb className="w-5 h-5 text-amber-500" />
                              Soft Skills
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <div className="flex flex-wrap gap-2">
                              {skills.soft.map((skill, i) => (
                                <span
                                  key={i}
                                  className="px-3 py-1.5 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-full text-sm font-medium"
                                >
                                  {skill}
                                </span>
                              ))}
                            </div>
                          </CardContent>
                        </Card>
                      )}

                      {skills.tools && skills.tools.length > 0 && (
                        <Card>
                          <CardHeader>
                            <CardTitle className="text-lg flex items-center gap-2">
                              <Briefcase className="w-5 h-5 text-emerald-500" />
                              Tools & Frameworks
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <div className="flex flex-wrap gap-2">
                              {skills.tools.map((tool, i) => (
                                <span
                                  key={i}
                                  className="px-3 py-1.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-full text-sm font-medium"
                                >
                                  {tool}
                                </span>
                              ))}
                            </div>
                          </CardContent>
                        </Card>
                      )}

                      {skills.languages && skills.languages.length > 0 && (
                        <Card>
                          <CardHeader>
                            <CardTitle className="text-lg flex items-center gap-2">
                              <GraduationCap className="w-5 h-5 text-purple-500" />
                              Programming Languages
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <div className="flex flex-wrap gap-2">
                              {skills.languages.map((lang, i) => (
                                <span
                                  key={i}
                                  className="px-3 py-1.5 bg-purple-500/10 text-purple-600 dark:text-purple-400 rounded-full text-sm font-medium"
                                >
                                  {lang}
                                </span>
                              ))}
                            </div>
                          </CardContent>
                        </Card>
                      )}
                    </div>
                  )}

                  {/* Skill Gap Coverage */}
                  {gaps && typeof gaps.coverage === 'number' && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-lg flex items-center gap-2">
                          <Target className="w-5 h-5 text-primary" />
                          Skill Coverage
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-medium">High-Priority Skills Coverage</span>
                            <span className={`text-sm font-semibold ${getScoreColor(gaps.coverage)}`}>
                              {gaps.coverage}%
                            </span>
                          </div>
                          <Progress
                            value={gaps.coverage}
                            className={`h-3 ${getProgressColor(gaps.coverage, 100)}`}
                          />
                        </div>
                        {gaps.missing_high && gaps.missing_high.length > 0 && (
                          <div>
                            <p className="text-sm font-medium text-muted-foreground mb-2">
                              {gaps.is_top_performer ? "Recommended Advanced Skills:" : "Missing High-Priority Skills:"}
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {gaps.missing_high.slice(0, 8).map((skill, i) => (
                                <span
                                  key={i}
                                  className={`px-2 py-1 rounded text-xs font-medium border ${gaps.is_top_performer
                                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                                    : "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20"
                                    }`}
                                >
                                  {skill}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )}

                  {(!skills || (
                    (!skills.technical || skills.technical.length === 0) &&
                    (!skills.soft || skills.soft.length === 0) &&
                    (!skills.tools || skills.tools.length === 0) &&
                    (!skills.languages || skills.languages.length === 0)
                  )) && (
                      <Card>
                        <CardContent className="pt-6 text-center text-muted-foreground">
                          No skills extracted yet. Click "Re-Analyze" to analyze your resume.
                        </CardContent>
                      </Card>
                    )}
                </TabsContent>

                {/* Projects Tab */}
                <TabsContent value="projects" className="space-y-4">
                  {projects && projects.length > 0 ? (
                    <>
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-xl font-semibold flex items-center gap-2">
                          <Briefcase className="text-primary" />
                          Extracted Projects ({projects.length})
                        </h3>
                      </div>
                      <div className="grid gap-4">
                        {projects.map((project, i) => (
                          <Card key={i} className="hover:shadow-md transition-shadow border-l-4 border-l-primary/40">
                            <CardContent className="pt-6">
                              <div className="flex items-start justify-between mb-3">
                                <h3 className="text-lg font-semibold flex items-center gap-2">
                                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                                    {i + 1}
                                  </div>
                                  {project.name}
                                </h3>

                              </div>
                              {project.description && (
                                <p className="text-sm text-muted-foreground mb-3 leading-relaxed">{project.description}</p>
                              )}


                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </>
                  ) : (
                    <Card className="border-dashed">
                      <CardContent className="pt-8 pb-8 text-center">
                        <Briefcase className="w-12 h-12 mx-auto text-muted-foreground/40 mb-3" />
                        <p className="font-medium text-muted-foreground">No projects found in your resume</p>
                        <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
                          Make sure your resume has a clearly labeled "Projects" section with project names, descriptions, and technologies used.
                        </p>
                      </CardContent>
                    </Card>
                  )}
                </TabsContent>

                {/* Experience & Professional History Tab */}
                <TabsContent value="experience" className="space-y-6">
                  {/* Work Experience Section */}
                  {experience && experience.length > 0 && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-xl font-semibold flex items-center gap-2">
                          <History className="text-primary" size={20} />
                          Work Experience ({experience.length})
                        </h3>
                      </div>
                      <div className="grid gap-4">
                        {experience.map((exp, i) => (
                          <Card key={i} className="border-l-4 border-l-amber-500/40 hover:shadow-md transition-shadow">
                            <CardContent className="pt-6">
                              <div className="flex items-start justify-between mb-2">
                                <div>
                                  <h4 className="font-semibold text-lg">{exp.company}</h4>
                                  <p className="text-primary font-medium">{exp.role}</p>
                                </div>
                                {exp.duration && (
                                  <span className="text-xs font-medium text-muted-foreground bg-secondary/50 border border-border px-2.5 py-1 rounded-full">
                                    {exp.duration}
                                  </span>
                                )}
                              </div>
                              {exp.highlights && exp.highlights.length > 0 && (
                                <ul className="space-y-2 text-sm text-foreground/80 mt-4 bg-secondary/10 p-4 rounded-lg">
                                  {exp.highlights.map((h, j) => (
                                    <li key={j} className="flex items-start gap-2">
                                      <div className="w-1.5 h-1.5 rounded-full bg-primary/40 mt-1.5 shrink-0" />
                                      {h}
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Certifications Section */}
                  {analysisData?.resume_certifications && analysisData.resume_certifications.length > 0 && (
                    <div className="space-y-4">
                      <div className="flex items-center mb-2">
                        <h3 className="text-xl font-semibold flex items-center gap-2">
                          <Award className="text-blue-500" size={20} />
                          Certifications ({analysisData.resume_certifications.length})
                        </h3>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {analysisData.resume_certifications.map((cert, i) => (
                          <div key={i} className="flex items-center gap-3 p-4 bg-blue-500/5 border border-blue-500/10 rounded-xl">
                            <div className="w-8 h-8 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-600">
                              <CheckCircle size={16} />
                            </div>
                            <span className="text-sm font-medium">{cert}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Achievements Section */}
                  {analysisData?.resume_achievements && analysisData.resume_achievements.length > 0 && (
                    <div className="space-y-4">
                      <div className="flex items-center mb-2">
                        <h3 className="text-xl font-semibold flex items-center gap-2">
                          <Trophy className="text-amber-500" size={20} />
                          Achievements & Awards
                        </h3>
                      </div>
                      <div className="grid gap-3">
                        {analysisData.resume_achievements.map((ach, i) => (
                          <div key={i} className="flex items-start gap-3 p-4 bg-amber-500/5 border border-amber-500/10 rounded-xl">
                            <Star className="text-amber-500 shrink-0 mt-0.5" size={16} />
                            <span className="text-sm">{ach}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Empty State */}
                  {(!experience || experience.length === 0) &&
                    (!analysisData?.resume_certifications || analysisData.resume_certifications.length === 0) &&
                    (!analysisData?.resume_achievements || analysisData.resume_achievements.length === 0) && (
                      <Card className="border-dashed">
                        <CardContent className="pt-8 pb-8 text-center">
                          <History className="w-12 h-12 mx-auto text-muted-foreground/40 mb-3" />
                          <p className="font-medium text-muted-foreground">No professional history found</p>
                          <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
                            Ensure your resume has sections for Experience, Certifications, or Achievements/Awards.
                          </p>
                        </CardContent>
                      </Card>
                    )}
                </TabsContent>

                {/* Suggested Roles Tab */}
                <TabsContent value="roles" className="space-y-4">
                  {suggestedRoles && suggestedRoles.length > 0 ? (
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {suggestedRoles.map((role, i) => (
                        <Card key={i} className="premium-border glass-card !bg-primary/5 hover:scale-[1.02] transition-all duration-500 overflow-hidden group">
                          <CardContent className="p-6">
                            <div className="flex items-center justify-between mb-4">
                              <h3 className="text-xl font-black flex items-center gap-3 tracking-tighter group-hover:text-primary transition-colors">
                                <div className="p-2 bg-primary/10 rounded-xl">
                                  <Target size={16} className="text-primary" />
                                </div>
                                {role.title}
                              </h3>
                              <div className={`text-2xl font-black ${getScoreColor(role.match_percentage)} tracking-tighter`}>
                                {role.match_percentage}<span className="text-xs opacity-50 ml-1">%</span>
                              </div>
                            </div>
                            <Progress
                              value={role.match_percentage}
                              className={`h-3 mb-4 bg-primary/10 ${getProgressColor(role.match_percentage, 100)}`}
                            />
                            {role.reason && (
                              <p className="text-xs font-bold text-muted-foreground leading-relaxed italic opacity-80 decoration-primary/10">"{role.reason}"</p>
                            )}
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <Card>
                      <CardContent className="pt-6 text-center text-muted-foreground">
                        No role suggestions yet. Click "Re-Analyze" to get personalized role recommendations.
                      </CardContent>
                    </Card>
                  )}
                </TabsContent>

                {/* Enhanced Tips Tab */}
                <TabsContent value="tips" className="space-y-4">
                  {isRichTips ? (
                    <>
                      {/* Categorized Tips */}
                      {(() => {
                        const tips = recommendations as Tip[];
                        const highPriority = tips.filter(t => t.priority === "High");
                        const mediumPriority = tips.filter(t => t.priority === "Medium");
                        const lowPriority = tips.filter(t => t.priority === "Low");

                        return (
                          <>
                            {/* Critical / High Priority */}
                            {highPriority.length > 0 && (
                              <Card className="border-red-500/20">
                                <CardHeader>
                                  <CardTitle className="flex items-center gap-2 text-red-500">
                                    <AlertTriangle className="w-5 h-5" />
                                    Critical Improvements ({highPriority.length})
                                  </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                  {highPriority.map((tip, i) => (
                                    <div key={i} className="flex items-start gap-4 p-4 bg-red-500/5 rounded-lg border border-red-500/10 hover:bg-red-500/10 transition-colors">
                                      <div className="w-10 h-10 rounded-lg bg-red-500/10 flex items-center justify-center shrink-0 text-red-500">
                                        {getCategoryIcon(tip.category)}
                                      </div>
                                      <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-1">
                                          <h4 className="font-semibold text-foreground">{tip.icon} {tip.title}</h4>
                                          <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium border ${getPriorityColor(tip.priority)}`}>
                                            {tip.priority}
                                          </span>
                                        </div>
                                        <p className="text-sm text-muted-foreground leading-relaxed">{tip.description}</p>
                                      </div>
                                    </div>
                                  ))}
                                </CardContent>
                              </Card>
                            )}

                            {/* Medium Priority */}
                            {mediumPriority.length > 0 && (
                              <Card className="border-amber-500/20">
                                <CardHeader>
                                  <CardTitle className="flex items-center gap-2 text-amber-500">
                                    <Lightbulb className="w-5 h-5" />
                                    Recommended Improvements ({mediumPriority.length})
                                  </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                  {mediumPriority.map((tip, i) => (
                                    <div key={i} className="flex items-start gap-4 p-4 bg-amber-500/5 rounded-lg border border-amber-500/10 hover:bg-amber-500/10 transition-colors">
                                      <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center shrink-0 text-amber-500">
                                        {getCategoryIcon(tip.category)}
                                      </div>
                                      <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-1">
                                          <h4 className="font-semibold text-foreground">{tip.icon} {tip.title}</h4>
                                          <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium border ${getPriorityColor(tip.priority)}`}>
                                            {tip.priority}
                                          </span>
                                        </div>
                                        <p className="text-sm text-muted-foreground leading-relaxed">{tip.description}</p>
                                      </div>
                                    </div>
                                  ))}
                                </CardContent>
                              </Card>
                            )}

                            {/* Low Priority / Positives */}
                            {lowPriority.length > 0 && (
                              <Card className="border-emerald-500/20">
                                <CardHeader>
                                  <CardTitle className="flex items-center gap-2 text-emerald-500">
                                    <CheckCircle className="w-5 h-5" />
                                    Doing Well ({lowPriority.length})
                                  </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                  {lowPriority.map((tip, i) => (
                                    <div key={i} className="flex items-start gap-4 p-4 bg-emerald-500/5 rounded-lg border border-emerald-500/10 hover:bg-emerald-500/10 transition-colors">
                                      <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center shrink-0 text-emerald-500">
                                        {getCategoryIcon(tip.category)}
                                      </div>
                                      <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-1">
                                          <h4 className="font-semibold text-foreground">{tip.icon} {tip.title}</h4>
                                        </div>
                                        <p className="text-sm text-muted-foreground leading-relaxed">{tip.description}</p>
                                      </div>
                                    </div>
                                  ))}
                                </CardContent>
                              </Card>
                            )}
                          </>
                        );
                      })()}

                      {/* Skill Gap Summary */}
                      {gaps && (
                        <Card className="premium-border overflow-hidden relative group">
                          <div className="absolute inset-0 mesh-gradient opacity-10"></div>
                          <CardHeader className="relative z-10">
                            <CardTitle className="text-2xl font-black flex items-center gap-4 tracking-tight">
                              <Target className="text-primary w-8 h-8" />
                              Skill Gap Matrix
                              {gaps.detected_track && (
                                <span className="ml-auto text-xs font-bold uppercase tracking-widest px-4 py-2 bg-primary/10 text-primary rounded-full border border-primary/20">
                                  {gaps.detected_track}
                                </span>
                              )}
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="space-y-8 relative z-10">
                            <div className="flex flex-col md:flex-row items-center gap-8 p-8 bg-secondary/30 rounded-[2.5rem] border border-border/50 shadow-inner group-hover:bg-white/60 transition-all duration-500">
                              <div className="text-center space-y-2 shrink-0">
                                <span className={`text-6xl font-black ${getScoreColor(gaps.coverage || 0)} tracking-tighter`}>
                                  {gaps.coverage || 0}<span className="text-sm opacity-50 ml-1">%</span>
                                </span>
                                <p className="text-[10px] font-black uppercase tracking-[0.3em] opacity-40">Track Coverage</p>
                              </div>
                              <div className="flex-1 border-l-4 border-primary/20 pl-8">
                                <div className="flex items-center gap-4 mb-3">
                                  {gaps.track_core_total !== undefined && gaps.track_core_total > 0 && (
                                    <span className="px-3 py-1 bg-primary text-primary-foreground text-[10px] font-black uppercase tracking-widest rounded-full shadow-lg">
                                      Core Competency: {gaps.track_core_found}/{gaps.track_core_total}
                                    </span>
                                  )}
                                  <span className="px-3 py-1 bg-white/50 text-foreground/60 text-[10px] font-bold uppercase tracking-widest rounded-full border border-border/50">
                                    Industry Benchmark: High
                                  </span>
                                </div>
                                <p className="text-lg font-black text-foreground italic leading-tight">"{gaps.recommendation || "System is analyzing your competency vectors."}"</p>
                              </div>
                            </div>

                            {/* Gap Analyzer Strengths & Weaknesses */}
                            {(gaps.strengths?.length > 0 || gaps.weaknesses?.length > 0) && (
                              <div className="grid md:grid-cols-2 gap-6">
                                {gaps.strengths && gaps.strengths.length > 0 && (
                                  <div className="space-y-3">
                                    <p className="text-[10px] font-black uppercase tracking-[0.4em] opacity-50 flex items-center gap-3">
                                      <TrendingUp className="w-4 h-4 text-emerald-500" /> Your Strengths
                                    </p>
                                    <div className="space-y-2">
                                      {gaps.strengths.map((s: string, i: number) => (
                                        <div key={i} className="flex items-start gap-3 p-3 bg-emerald-500/5 border border-emerald-500/10 rounded-xl">
                                          <CheckCircle className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                                          <span className="text-sm font-medium">{s}</span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                                {gaps.weaknesses && gaps.weaknesses.length > 0 && (
                                  <div className="space-y-3">
                                    <p className="text-[10px] font-black uppercase tracking-[0.4em] opacity-50 flex items-center gap-3">
                                      <AlertTriangle className="w-4 h-4 text-amber-500" /> Areas to Improve
                                    </p>
                                    <div className="space-y-2">
                                      {gaps.weaknesses.map((w: string, i: number) => (
                                        <div key={i} className="flex items-start gap-3 p-3 bg-amber-500/5 border border-amber-500/10 rounded-xl">
                                          <Lightbulb className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                                          <span className="text-sm font-medium">{w}</span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}

                            <div className="grid md:grid-cols-2 gap-8">
                              {gaps.missing_high && gaps.missing_high.length > 0 && (
                                <div className="space-y-4">
                                  <p className="text-[10px] font-black uppercase tracking-[0.4em] opacity-50 flex items-center gap-3">
                                    <AlertTriangle className="w-4 h-4 text-red-500" /> Skills to Learn Next
                                  </p>
                                  <div className="flex flex-wrap gap-3">
                                    {gaps.missing_high.map((skill, i) => (
                                      <span key={i} className="px-5 py-2 bg-red-500/10 text-red-600 dark:text-red-400 text-[10px] font-black uppercase tracking-widest rounded-2xl border border-red-500/20 shadow-sm transition-all hover:bg-red-500 hover:text-white hover:scale-110">
                                        {skill}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {gaps.missing_medium && gaps.missing_medium.length > 0 && (
                                <div className="space-y-4">
                                  <p className="text-[10px] font-black uppercase tracking-[0.4em] opacity-50 flex items-center gap-3">
                                    <Lightbulb className="w-4 h-4 text-amber-500" /> Nice to Have
                                  </p>
                                  <div className="flex flex-wrap gap-3">
                                    {gaps.missing_medium.slice(0, 10).map((skill, i) => (
                                      <span key={i} className="px-5 py-2 bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[10px] font-black uppercase tracking-widest rounded-2xl border border-amber-500/20 shadow-sm transition-all hover:bg-amber-500 hover:text-white hover:scale-110">
                                        {skill}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      )}
                    </>
                  ) : (
                    <>
                      {/* Legacy string-based recommendations */}
                      {recommendations && recommendations.length > 0 && (
                        <Card>
                          <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                              <Lightbulb className="text-amber-500" />
                              Improvement Recommendations
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <div className="grid md:grid-cols-2 gap-3">
                              {recommendations.map((rec, i) => (
                                <div key={i} className="flex items-start gap-3 p-4 bg-secondary/50 rounded-lg">
                                  <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-medium shrink-0">
                                    {i + 1}
                                  </span>
                                  <span className="text-sm">{typeof rec === 'string' ? rec : (rec as Tip).description}</span>
                                </div>
                              ))}
                            </div>
                          </CardContent>
                        </Card>
                      )}
                    </>
                  )}

                  {/* Strengths & Weaknesses */}
                  <div className="grid md:grid-cols-2 gap-4">
                    {analysisData?.resume_strengths && analysisData.resume_strengths.length > 0 && (
                      <Card className="border-emerald-500/20">
                        <CardHeader>
                          <CardTitle className="text-lg flex items-center gap-2 text-emerald-500">
                            <TrendingUp className="w-5 h-5" />
                            Strengths
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <ul className="space-y-2">
                            {analysisData.resume_strengths.map((s, i) => (
                              <li key={i} className="flex items-start gap-2 text-sm">
                                <CheckCircle className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                                {s}
                              </li>
                            ))}
                          </ul>
                        </CardContent>
                      </Card>
                    )}

                    {analysisData?.resume_weaknesses && analysisData.resume_weaknesses.length > 0 && (
                      <Card className="border-red-500/20">
                        <CardHeader>
                          <CardTitle className="text-lg flex items-center gap-2 text-red-500">
                            <AlertTriangle className="w-5 h-5" />
                            Areas for Improvement
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <ul className="space-y-2">
                            {analysisData.resume_weaknesses.map((w, i) => (
                              <li key={i} className="flex items-start gap-2 text-sm">
                                <X className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
                                {w}
                              </li>
                            ))}
                          </ul>
                        </CardContent>
                      </Card>
                    )}
                  </div>

                  {(!recommendations || recommendations.length === 0) &&
                    (!analysisData?.resume_strengths || analysisData.resume_strengths.length === 0) && (
                      <Card>
                        <CardContent className="pt-6 text-center text-muted-foreground">
                          No recommendations yet. Click "Re-Analyze" to get improvement tips.
                        </CardContent>
                      </Card>
                    )}
                </TabsContent>
              </Tabs>
            ) : (
              analysisLoading ? (
                <Card>
                  <CardContent className="pt-6 text-center">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary mb-3" />
                    <p className="text-muted-foreground">Loading your analysis results...</p>
                    <p className="text-xs text-muted-foreground mt-1">This may take a few seconds</p>
                  </CardContent>
                </Card>
              ) : (
                <Card className="border-dashed">
                  <CardContent className="pt-6 text-center">
                    <Award className="w-12 h-12 mx-auto text-muted-foreground/40 mb-3" />
                    <p className="font-medium text-muted-foreground">No analysis results yet</p>
                    <p className="text-sm text-muted-foreground mt-1 mb-4">
                      Click "Re-Analyze" to analyze your resume with AI
                    </p>
                    <Button onClick={handleReAnalyze} disabled={autoAnalyzing} className="gap-2">
                      {autoAnalyzing ? (
                        <><Loader2 className="w-4 h-4 animate-spin" /> Analyzing...</>
                      ) : (
                        <><Zap className="w-4 h-4" /> Analyze Resume</>
                      )}
                    </Button>
                  </CardContent>
                </Card>
              )
            )
            }
          </>
        )}
      </div >
    </DashboardLayout >
  );
};

export default ResumeSkillAnalysis;
