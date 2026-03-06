import TPODashboardLayout from "@/components/TPODashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  FileBarChart,
  Download,
  Calendar,
  Users,
  FileText,
  Printer,
  FileSpreadsheet,
  PieChart as PieIcon,
  ChevronRight,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import API_BASE from "@/lib/api";

const TPOReports = () => {
  const [selectedPeriod, setSelectedPeriod] = useState("semester");
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [studentSearch, setStudentSearch] = useState("");
  const [searchingStudent, setSearchingStudent] = useState(false);
  const [foundStudents, setFoundStudents] = useState<any[]>([]);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await fetch(`${API_BASE}/api/tpo/reports-data`);
        if (!response.ok) throw new Error("Failed to fetch stats");
        const json = await response.json();
        setStats(json.stats);
      } catch (error) {
        console.error("Fetch reports stats error:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const handleStudentSearch = async () => {
    if (!studentSearch) return;
    setSearchingStudent(true);
    try {
      const res = await fetch(`${API_BASE}/api/faculty/student-progress`);
      if (res.ok) {
        const data = await res.json();
        const filtered = data.students.filter((s: any) =>
          s.name.toLowerCase().includes(studentSearch.toLowerCase()) ||
          s.email.toLowerCase().includes(studentSearch.toLowerCase())
        ).sort((a: any, b: any) => a.name.localeCompare(b.name));
        setFoundStudents(filtered.slice(0, 5));
      }
    } catch (e) {
      console.error("Student search error:", e);
    } finally {
      setSearchingStudent(false);
    }
  };

  const handleDownload = (id: string, format: string = 'csv') => {
    const url = `${API_BASE}/api/tpo/download-report/${id}?format=${format}`;
    window.open(url, '_blank');
    toast.success(`Generating ${format.toUpperCase()} Report`, {
      description: "Your document is being compiled and will download shortly."
    });
  };

  const handleStudentReport = (email: string) => {
    // For individual reports, we can use the same endpoint with a specific ID or a new one
    // Let's assume placement-summary with a query param for student
    const url = `${API_BASE}/api/faculty/download-report/academic-strategic-plan?email=${encodeURIComponent(email)}&format=pdf`;
    window.open(url, '_blank');
    toast.info("Generating Individual Audit", {
      description: `Compiling career trajectory for ${email}`
    });
  };

  const reportTemplates = [
    {
      id: "placement-summary",
      title: "Placement Summary Report",
      description: "Complete overview of placements including department-wise statistics and trends",
      icon: FileBarChart,
      lastGenerated: "Real-time sync",
      format: "PDF/Excel",
    },
    {
      id: "drive-activity",
      title: "Drive Activity Report",
      description: "Details of all placement drives conducted and hiring outcomes",
      icon: Calendar,
      lastGenerated: "Real-time sync",
      format: "CSV/Excel",
    },
    {
      id: "student-placement",
      title: "Student Placement Report",
      description: "Individual student placement status with offer details and package information",
      icon: Users,
      lastGenerated: "Real-time sync",
      format: "PDF",
    },
    {
      id: "campus-analytics",
      title: "Campus Analytics 2025-26",
      description: "Deep dive into hiring trends, salary distributions, and sector-wise performance",
      icon: PieIcon,
      lastGenerated: "Dynamic",
      format: "Interactive/CSV",
    }
  ];

  return (
    <TPODashboardLayout title="Batch Reporting">
      <div className="space-y-8 animate-fade-in relative pb-12">
        <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none">
          <FileBarChart size={300} className="text-primary" />
        </div>

        {/* Strategic Header */}
        <div className="premium-border rounded-[2.5rem] p-10 bg-gradient-to-br from-primary/10 via-accent/5 to-transparent relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-80 h-80 bg-primary/20 rounded-full blur-[100px] -mr-20 -mt-20 group-hover:bg-primary/30 transition-all duration-1000" />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-4">
              <Badge className="bg-primary/20 text-primary border-primary/20 font-black px-4 py-1.5 rounded-full">INSTITUTIONAL ARCHIVE</Badge>
              <h1 className="text-4xl lg:text-5xl font-black text-foreground tracking-tighter leading-tight">
                Report <span className="gradient-text">Generation</span> Terminal
              </h1>
              <p className="text-muted-foreground font-medium max-w-xl text-lg leading-relaxed">
                Export high-fidelity placement data across departments. These reports represent the official success metrics for the current academic session.
              </p>
            </div>
            <div className="flex flex-col gap-3">
              <label className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] ml-2">Temporal Window</label>
              <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                <SelectTrigger className="w-64 h-14 rounded-2xl border-white/40 bg-white/50 backdrop-blur-xl shadow-xl">
                  <Calendar size={18} className="mr-2 text-primary" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-2xl border-white/20">
                  <SelectItem value="month">Current Month Cycle</SelectItem>
                  <SelectItem value="quarter">Quarterly Business Review</SelectItem>
                  <SelectItem value="semester" className="font-bold">Full Academic Semester</SelectItem>
                  <SelectItem value="year">Annual Placement Year</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Tactical Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            { label: "Active Cohort", value: stats?.totalStudents || "0", sub: "Target Students", color: "indigo" },
            { label: "Verified Offers", value: stats?.studentsPlaced || "0", sub: "Career Successes", color: "emerald" },
            { label: "Engagements", value: stats?.activeDrives || "0", sub: "Live Engagements", color: "amber" },
            { label: "Campus Average", value: stats?.avgPackage ? `${stats.avgPackage} LPA` : "0 LPA", sub: "Annual Reward", color: "violet" },
          ].map((stat, i) => (
            <Card key={i} className="glass-card border-white/40 shadow-xl overflow-hidden rounded-[1.5rem] group hover:shadow-2xl transition-all duration-500">
              <CardContent className="p-6 relative">
                <div className={`absolute top-0 right-0 p-4 opacity-5 group-hover:scale-110 transition-transform`}>
                  <FileText size={60} />
                </div>
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">{stat.label}</p>
                <p className={`text-3xl font-black text-foreground mt-1`}>{stat.value}</p>
                <p className="text-[10px] font-bold text-muted-foreground mt-1">{stat.sub}</p>
                <div className={`h-1 w-12 bg-primary/20 rounded-full mt-4 group-hover:w-24 transition-all duration-500`} />
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Individual Student Report Finder */}
        <Card className="glass-card border-white/40 shadow-2xl overflow-hidden rounded-[2rem] p-8">
          <div className="flex flex-col md:flex-row gap-6 items-center">
            <div className="flex-1 space-y-4">
              <h3 className="text-2xl font-black tracking-tight">Individual Student Insights</h3>
              <p className="text-sm text-muted-foreground font-medium">Generate a comprehensive talent audit for a specific candidate including skills, readiness, and feedback history.</p>
              <div className="flex gap-2">
                <Input
                  placeholder="Search by student name or email..."
                  className="h-12 rounded-xl border-white/40 bg-white/50"
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleStudentSearch()}
                />
                <Button className="h-12 rounded-xl px-8 font-black" onClick={handleStudentSearch} disabled={searchingStudent}>
                  {searchingStudent ? "Searching..." : "FIND STUDENT"}
                </Button>
              </div>
            </div>
            <div className="w-full md:w-96 space-y-3">
              {foundStudents.map((s, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 bg-white/40 rounded-xl border border-white/60 hover:bg-white/60 transition-colors group">
                  <div className="flex flex-col">
                    <span className="font-bold text-sm">{s.name}</span>
                    <span className="text-[10px] text-muted-foreground uppercase font-medium">{s.email}</span>
                  </div>
                  <Button size="sm" variant="ghost" className="text-primary hover:text-primary h-8 w-8 p-0 rounded-full bg-primary/10" onClick={() => handleStudentReport(s.email)}>
                    <Download size={14} />
                  </Button>
                </div>
              ))}
              {studentSearch && foundStudents.length === 0 && !searchingStudent && (
                <p className="text-center text-xs text-muted-foreground italic py-4">No matching student found.</p>
              )}
            </div>
          </div>
        </Card>

        {/* Template Catalog */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {reportTemplates.map((report) => {
            const Icon = report.icon;
            return (
              <Card key={report.id} className="glass-card border-white/40 shadow-2xl overflow-hidden rounded-[2rem] group hover:-translate-y-1 transition-all duration-500">
                <CardContent className="p-0">
                  <div className="flex flex-col sm:flex-row">
                    <div className={`sm:w-32 bg-primary/5 flex items-center justify-center p-8 sm:p-0 group-hover:bg-primary/10 transition-colors`}>
                      <Icon size={48} className="text-primary opacity-40 group-hover:opacity-100 transition-opacity" />
                    </div>
                    <div className="flex-1 p-8 space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xl font-black text-foreground tracking-tight group-hover:text-primary transition-colors">{report.title}</h3>
                        <Badge variant="outline" className="border-white/60 bg-white/20 text-[10px] font-black uppercase">{report.format}</Badge>
                      </div>
                      <p className="text-sm font-medium text-muted-foreground leading-relaxed italic border-l-2 border-primary/20 pl-4">{report.description}</p>
                      <div className="flex items-center justify-between pt-4 border-t border-white/20">
                        <div className="flex flex-col">
                          <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">Status</span>
                          <span className="text-xs font-bold">{report.lastGenerated}</span>
                        </div>
                        <div className="flex gap-2">
                          <Select onValueChange={(val) => handleDownload(report.id, val)}>
                            <SelectTrigger className="w-32 h-10 rounded-xl text-xs font-bold bg-white/40 border-white/60">
                              <Printer size={14} className="mr-1" /> EXPORT
                            </SelectTrigger>
                            <SelectContent className="rounded-xl">
                              <SelectItem value="pdf">PDF Format</SelectItem>
                              <SelectItem value="excel">Excel/XLSX</SelectItem>
                              <SelectItem value="csv">CSV Sheet</SelectItem>
                              <SelectItem value="doc">MS Word</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

      </div>
    </TPODashboardLayout>
  );
};

export default TPOReports;
