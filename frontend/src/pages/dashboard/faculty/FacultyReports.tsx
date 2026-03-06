import FacultyDashboardLayout from "@/components/FacultyDashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  FileBarChart,
  Download,
  Filter,
  Users,
  Calendar,
  ArrowRight,
  Sparkles,
  PieChart as PieChartIcon,
  Search,
  CheckCircle,
  FileText,
  Clock,
  Zap,
} from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import API_BASE from '@/lib/api';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from "recharts";

const reportTypes = [
  {
    id: "academic-strategic-plan",
    title: "Academic Strategic Plan",
    description: "Multi-semester roadmap based on batch performance and current industrial technology trends.",
    icon: Calendar,
    color: "blue",
    availability: "Available Now"
  },
  {
    id: "market-alignment",
    title: "Market Alignment Index",
    description: "Detailed analysis of current batch skills vs job market requirements with specific intervention paths.",
    icon: Sparkles,
    color: "amber",
    availability: "Available Now"
  },
  {
    id: "employment-potential",
    title: "Employment Potential Audit",
    description: "Comprehensive breakdown of students by employability probability with targeted guidance plans.",
    icon: PieChartIcon,
    color: "emerald",
    availability: "Available Now"
  },
  {
    id: "departmental-roi",
    title: "Departmental ROI Report",
    description: "Comparative analytics of academic throughput across different branch specializations.",
    icon: FileBarChart,
    color: "violet",
    availability: "Available Now"
  }
];

const FacultyReports = () => {
  const [generating, setGenerating] = useState<string | null>(null);
  const [chartData, setChartData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [reportFormat, setReportFormat] = useState<"csv" | "pdf" | "doc">("csv");

  const fetchStats = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/faculty/reports-data`);
      if (res.ok) {
        const data = await res.json();
        setChartData(data.chartData);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const handleGenerate = async (id: string, title: string) => {
    setGenerating(id);
    try {
      const res = await fetch(`${API_BASE}/api/faculty/download-report/${id}?format=${reportFormat}`);
      if (!res.ok) throw new Error("Failed to generate report");

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const ext = reportFormat === "csv" ? "csv" : reportFormat === "pdf" ? "pdf" : "doc";
      a.download = `PMS_${title.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.${ext}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();

      toast.success(`${title} report generated and downloaded!`);
    } catch (err) {
      toast.error("Report generation failed. Please try again.");
    } finally {
      setGenerating(null);
    }
  };

  const recentDownloads = [
    { name: "Q1_Batch_Analysis.csv", date: "2 hours ago", size: "2.4 MB", type: "Employability" },
    { name: "Curriculum_Gaps_CSE.csv", date: "Yesterday", size: "1.8 MB", type: "Academic" },
    { name: "Top_Performers_List.csv", date: "3 days ago", size: "850 KB", type: "Data" },
  ];

  return (
    <FacultyDashboardLayout title="Intelligence Reports">
      <div className="space-y-8 animate-fade-in">
        {/* Hero Section - Removed Customize Data Matrix */}
        <div className="premium-border rounded-[3rem] p-12 overflow-hidden relative group">
          <div className="absolute inset-0 bg-gradient-to-br from-violet-600/10 via-indigo-600/5 to-transparent"></div>
          <div className="absolute top-0 right-0 p-12 opacity-5">
            <FileBarChart size={240} />
          </div>
          <div className="relative z-10 space-y-6">
            <div className="inline-flex items-center gap-2 px-6 py-2 rounded-full bg-violet-500/10 text-violet-600 border border-violet-500/20 text-[10px] font-bold uppercase tracking-widest">
              Analytical Engine 2.0
            </div>
            <div className="max-w-2xl space-y-4">
              <h2 className="text-5xl font-black text-foreground tracking-tight leading-none">Export Intelligence.</h2>
              <p className="text-xl text-muted-foreground font-medium leading-relaxed">
                Transform student metadata into actionable growth strategies. Generate high-fidelity reports for board meetings and academic audits.
              </p>

              <div className="flex items-center gap-4 pt-4">
                <span className="text-xs font-black uppercase text-muted-foreground">Preferred Format:</span>
                <div className="flex gap-2">
                  {["csv", "pdf", "doc"].map((fmt) => (
                    <button
                      key={fmt}
                      onClick={() => setReportFormat(fmt as any)}
                      className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase border-2 transition-all ${reportFormat === fmt
                        ? "bg-primary text-white border-primary shadow-lg shadow-primary/20 scale-105"
                        : "bg-white/50 text-muted-foreground border-white/40 hover:bg-white"
                        }`}
                    >
                      {fmt === "csv" ? "Excel / CSV" : fmt.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Report Generation Area */}
          <div className="lg:col-span-2 space-y-8">
            <div className="grid md:grid-cols-2 gap-6">
              {reportTypes.map((report) => (
                <Card key={report.id} className="glass-card border-white/40 overflow-hidden group hover:shadow-2xl hover:-translate-y-2 transition-all duration-500 rounded-[2.5rem]">
                  <CardContent className="p-8 space-y-6">
                    <div className="flex justify-between items-start">
                      <div className={`p-4 bg-${report.color}-500/10 rounded-2xl text-${report.color}-500 group-hover:bg-${report.color}-500 group-hover:text-white transition-colors duration-500`}>
                        <report.icon size={28} />
                      </div>
                      <Badge className="bg-white/50 border-white/40 text-[10px] uppercase font-black text-muted-foreground p-2 rounded-lg">
                        {report.availability}
                      </Badge>
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-xl font-bold text-foreground">{report.title}</h3>
                      <p className="text-sm text-muted-foreground font-medium leading-relaxed h-12 overflow-hidden line-clamp-2">
                        {report.description}
                      </p>
                    </div>
                    <Button
                      onClick={() => handleGenerate(report.id, report.title)}
                      disabled={generating === report.id}
                      className="w-full h-14 rounded-2xl font-black shadow-lg group/btn mt-4 bg-emerald-500 hover:bg-emerald-600 text-white border-none"
                    >
                      {generating === report.id ? <Zap size={20} className="animate-spin mr-2" /> : <Download size={20} className="mr-2" />}
                      {generating === report.id ? "SYST ANALYZING..." : "GENERATE HIGH-FIDELITY"}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Quick Stats & Recent Area */}
          <div className="space-y-8">
            {/* Visual Preview - Now dynamic */}
            <Card className="glass-card border-white/40 shadow-xl overflow-hidden rounded-[2.5rem]">
              <CardHeader className="bg-white/30 backdrop-blur-sm p-8 border-b border-white/20">
                <CardTitle className="text-sm font-black uppercase tracking-widest text-muted-foreground">Live Data Summary</CardTitle>
              </CardHeader>
              <CardContent className="p-8">
                {loading ? (
                  <div className="h-[200px] flex items-center justify-center font-bold text-muted-foreground">Analyzing Data...</div>
                ) : (
                  <>
                    <div className="h-[200px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={chartData}
                            cx="50%"
                            cy="50%"
                            innerRadius={40}
                            outerRadius={70}
                            paddingAngle={5}
                            dataKey="value"
                          >
                            {chartData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="grid grid-cols-3 gap-2 mt-4">
                      {chartData.map((item, i) => (
                        <div key={i} className="text-center">
                          <p className="text-lg font-black" style={{ color: item.color }}>{item.value}%</p>
                          <p className="text-[10px] font-bold text-muted-foreground uppercase">{item.name}</p>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Recent Downloads */}
            <Card className="glass-card border-white/40 shadow-xl overflow-hidden rounded-[2.5rem]">
              <CardHeader className="bg-white/30 backdrop-blur-sm p-8 border-b border-white/20">
                <CardTitle className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-500/10 rounded-xl text-emerald-500"><CheckCircle size={18} /></div>
                  <span className="font-black tracking-tight block">Recent Downloads</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-4">
                  {recentDownloads.map((dl, i) => (
                    <div key={i} className="p-4 bg-white/40 rounded-2xl border border-white/50 hover:bg-white/60 transition-all cursor-pointer group flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="p-2 bg-secondary/50 rounded-xl"><FileText size={16} className="text-muted-foreground" /></div>
                        <div>
                          <p className="text-sm font-bold text-foreground truncate max-w-[120px]">{dl.name}</p>
                          <p className="text-[10px] text-muted-foreground uppercase font-bold">{dl.type} • {dl.date}</p>
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" className="group-hover:text-primary transition-colors">
                        <Download size={14} />
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Global Filter Bar - Removed Change Filters Button */}
        <Card className="glass-card border-white/40 shadow-inner overflow-hidden rounded-[2.5rem]">
          <CardContent className="p-8 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="flex items-center gap-6">
              <div className="p-4 bg-primary/10 rounded-full text-primary"><Filter size={24} /></div>
              <div className="space-y-1">
                <h4 className="text-lg font-black text-foreground">Live Analytical Sync</h4>
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-widest">Reports are currently synchronized with real-time student metadata</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-4">
              <Badge variant="outline" className="px-5 py-2 rounded-xl border-white/50 font-bold flex gap-2 text-foreground">
                <Users size={14} className="text-primary" /> Batch: Active
              </Badge>
              <Badge variant="outline" className="px-5 py-2 rounded-xl border-white/50 font-bold flex gap-2 text-foreground">
                <Calendar size={14} className="text-primary" /> Real-time
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </FacultyDashboardLayout>
  );
};

export default FacultyReports;
