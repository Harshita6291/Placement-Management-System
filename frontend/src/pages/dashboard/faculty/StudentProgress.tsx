import FacultyDashboardLayout from "@/components/FacultyDashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useNavigate } from "react-router-dom";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Users,
  Award,
  AlertCircle,
  Activity,
  Loader2,
  GraduationCap,
  MapPin,
  CheckCircle,
  Brain,
  MessageSquare,
  Send,
  FileText,
  Search,
  ArrowRight,
  Globe,
  Database
} from "lucide-react";
import { useEffect, useState, useMemo } from "react";
import { toast } from "sonner";
import API_BASE from "@/lib/api";
import auth from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

const StudentProgress = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [courseFilter, setCourseFilter] = useState("all");
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  useEffect(() => {
    const fetchStudents = async () => {
      try {
        const response = await fetch(`${API_BASE}/api/faculty/student-progress`);
        if (!response.ok) throw new Error("Failed to fetch student progress");
        const data = await response.json();
        setStudents(data.students);
      } catch (error) {
        console.error("Fetch students error:", error);
        toast.error("Could not load student data");
      } finally {
        setLoading(false);
      }
    };

    fetchStudents();
  }, []);

  const handleSendFeedback = async () => {
    if (!selectedStudent) return;
    setSending(true);
    const user = auth.getUser();
    try {
      const response = await fetch(`${API_BASE}/api/faculty/send-feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: selectedStudent.id,
          studentEmail: selectedStudent.email,
          facultyEmail: user?.user?.email,
          facultyName: user?.user?.name,
          message: feedbackMessage,
          type: 'guidance'
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to send feedback");

      toast.success(`Guidance sent to ${selectedStudent.name}`);
      setIsDialogOpen(false);
      setFeedbackMessage("");
    } catch (error: any) {
      toast.error(error.message || "Could not send feedback");
    } finally {
      setSending(false);
    }
  };

  const filteredStudents = useMemo(() => {
    return students.filter((student) => {
      const matchesSearch =
        (student.name || '').toLowerCase().startsWith(searchTerm.toLowerCase()) ||
        (student.rollNo || '').toLowerCase().startsWith(searchTerm.toLowerCase());

      const sDept = (student.department || '').toLowerCase();
      const sCourse = (student.course || student.department || '').toLowerCase(); // Fallback if course not explicit

      const matchesDepartment =
        departmentFilter === "all" || sDept === departmentFilter.toLowerCase();

      const matchesCourse =
        courseFilter === "all" || sCourse.includes(courseFilter.toLowerCase());

      return matchesSearch && matchesDepartment && matchesCourse;
    }).sort((a, b) => (a.name || "").localeCompare(b.name || ""));
  }, [students, searchTerm, departmentFilter, courseFilter]);

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case "up":
        return <TrendingUp size={16} className="text-emerald-500" />;
      case "down":
        return <TrendingDown size={16} className="text-red-500" />;
      default:
        return <Minus size={16} className="text-muted-foreground" />;
    }
  };

  const getProbabilityColor = (probability: number) => {
    if (probability >= 75) return "text-emerald-500";
    if (probability >= 50) return "text-amber-500";
    return "text-red-500";
  };

  const getScoreBg = (score: number) => {
    if (score >= 75) return "bg-emerald-500/10 border-emerald-500/20";
    if (score >= 50) return "bg-amber-500/10 border-amber-500/20";
    return "bg-red-500/10 border-red-500/20";
  };

  const highPerformers = students.filter(s => s.placementProbability >= 75).length;
  const averagePerformers = students.filter(s => s.placementProbability >= 50 && s.placementProbability < 75).length;
  const needAttention = students.filter(s => s.placementProbability < 50).length;
  const improving = students.filter(s => s.trend === 'up').length;

  const courses = Array.from(new Set([
    "B.Tech", "M.Tech", "BCA", "MCA", "B.Sc", "M.Sc", "MBA", "Diploma",
    ...students.map(s => s.course).filter(Boolean)
  ])).sort();

  const departments = useMemo(() => {
    const defaultDepts = [
      "Computer Science", "Information Technology", "Electrical Engineering",
      "Electronics & Communication", "Mechanical Engineering", "Civil Engineering",
      "Chemical Engineering", "Biotechnology", "AI & Machine Learning",
      "Data Science", "Cyber Security"
    ];
    const fromDB = students.map(s => s.department).filter(d => d && d !== 'N/A');
    return Array.from(new Set([...defaultDepts, ...fromDB])).sort();
  }, [students]);

  if (loading) {
    return (
      <FacultyDashboardLayout title="Student Progress">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="relative">
            <Loader2 className="w-12 h-12 animate-spin text-primary" />
          </div>
        </div>
      </FacultyDashboardLayout>
    );
  }

  return (
    <FacultyDashboardLayout title="Student Progress">
      <div className="space-y-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[
            { label: "High Performers", value: highPerformers, icon: Award, color: "emerald", desc: "≥75% probability" },
            { label: "Average", value: averagePerformers, icon: Activity, color: "amber", desc: "50–74% probability" },
            { label: "Need Attention", value: needAttention, icon: AlertCircle, color: "red", desc: "<50% probability" },
            { label: "Improving", value: improving, icon: TrendingUp, color: "blue", desc: "Trending upward" },
          ].map((stat, i) => (
            <Card key={i} className="glass-card border-white/40 hover:shadow-lg transition-all">
              <CardContent className="p-5 flex items-center gap-4">
                <div className={`p-3 bg-${stat.color}-500/10 rounded-2xl`}>
                  <stat.icon size={22} className={`text-${stat.color}-500`} />
                </div>
                <div>
                  <p className={`text-2xl font-black text-${stat.color}-500`}>{stat.value}</p>
                  <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">{stat.label}</p>
                  <p className="text-[10px] text-muted-foreground">{stat.desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Filters */}
        <Card className="glass-card border-white/40">
          <CardContent className="p-5">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-1">
                <Search
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  placeholder="Search by name, roll no, or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 rounded-xl h-11 bg-white/50"
                />
              </div>

              <div className="flex items-center gap-2">
                <GraduationCap size={16} className="text-muted-foreground" />
                <Select value={courseFilter} onValueChange={setCourseFilter}>
                  <SelectTrigger className="w-full md:w-40 rounded-xl h-11 bg-white/50">
                    <SelectValue placeholder="Course" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border-border/40 backdrop-blur-xl max-h-[300px]">
                    <SelectItem value="all">All Courses</SelectItem>
                    {courses.map(c => (
                      <SelectItem key={c} value={c.toLowerCase()}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-2">
                <MapPin size={16} className="text-muted-foreground" />
                <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
                  <SelectTrigger className="w-full md:w-48 rounded-xl h-11 bg-white/50">
                    <SelectValue placeholder="Branch" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border-border/40 backdrop-blur-xl max-h-[300px]">
                    <SelectItem value="all">Global Matrix</SelectItem>
                    {departments.map(dept => (
                      <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Students Table */}
        <Card className="glass-card border-white/40 overflow-hidden shadow-xl">
          <CardHeader className="bg-white/30 backdrop-blur-sm border-b border-white/20 p-6">
            <CardTitle className="flex items-center gap-3 font-black tracking-tight">
              <div className="p-2 bg-primary/20 rounded-xl text-primary">
                <Users size={20} />
              </div>
              Student Performance Overview
              <Badge variant="outline" className="ml-2 font-bold">{filteredStudents.length} students</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {filteredStudents.length === 0 ? (
              <div className="text-center py-12 space-y-2">
                <div className="text-4xl">📊</div>
                <p className="text-sm font-bold text-foreground">No students found</p>
                <p className="text-xs text-muted-foreground">Try adjusting your search or filter.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-white/20">
                      <TableHead className="font-bold text-xs uppercase tracking-wider">Student</TableHead>
                      <TableHead className="font-bold text-xs uppercase tracking-wider">Department</TableHead>
                      <TableHead className="font-bold text-xs uppercase tracking-wider">Placement Probability</TableHead>
                      <TableHead className="font-bold text-xs uppercase tracking-wider">Skill Score</TableHead>
                      <TableHead className="font-bold text-xs uppercase tracking-wider">Trend</TableHead>
                      <TableHead className="font-bold text-xs uppercase tracking-wider text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredStudents.map((student) => (
                      <TableRow key={student.id} className="hover:bg-white/30 transition-colors">
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary/20 to-violet-500/20 flex items-center justify-center text-primary font-black text-xs">
                              {(student.name || '?').charAt(0)}
                            </div>
                            <div>
                              <p className="font-bold text-foreground">{student.name}</p>
                              <p className="text-xs text-muted-foreground">{student.rollNo}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="font-bold text-[10px]">{student.department}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1.5">
                            <span className={`font-black ${getProbabilityColor(student.placementProbability)}`}>
                              {student.placementProbability}%
                            </span>
                            <Progress value={student.placementProbability} className="h-1.5 w-24" />
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1.5">
                            <span className={`font-black ${getProbabilityColor(student.skillScore)}`}>{student.skillScore}%</span>
                            <Progress value={student.skillScore} className="h-1.5 w-24" />
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold border ${student.trend === 'up' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600' :
                            student.trend === 'down' ? 'bg-red-500/10 border-red-500/20 text-red-600' :
                              'bg-muted/30 border-muted text-muted-foreground'
                            }`}>
                            {getTrendIcon(student.trend)}
                            {student.trend === 'up' ? 'Rising' : student.trend === 'down' ? 'Declining' : 'Stable'}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            className="bg-primary/10 border-primary/20 hover:bg-primary/20 font-bold text-xs rounded-xl"
                            onClick={() => {
                              setSelectedStudent(student);
                              setIsDialogOpen(true);
                            }}
                          >
                            Send Guidance
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="glass-card border-white/40 max-w-lg rounded-[2rem]">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black flex items-center gap-3 tracking-tight">
              <div className="p-2 bg-primary/20 rounded-xl text-primary">
                <TrendingUp size={24} />
              </div>
              Provide Guidance
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="flex items-center gap-4 p-4 bg-secondary/20 rounded-2xl">
              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-black">
                {selectedStudent?.name?.charAt(0)}
              </div>
              <div>
                <p className="font-bold text-foreground">{selectedStudent?.name}</p>
                <p className="text-xs text-muted-foreground">{selectedStudent?.rollNo}</p>
              </div>
            </div>
            <div className="space-y-3">
              <Label className="text-xs font-black uppercase tracking-widest opacity-60">Personalized Feedback & Guidance</Label>
              <Textarea
                placeholder="Share tips, career advice, or specific areas for improvement..."
                className="min-h-[150px] rounded-2xl bg-secondary/20 border-border/20 font-medium placeholder:italic focus:bg-white transition-all text-base"
                value={feedbackMessage}
                onChange={(e) => setFeedbackMessage(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter className="gap-3 sm:gap-0">
            <Button variant="ghost" onClick={() => setIsDialogOpen(false)} className="rounded-xl font-bold">Cancel</Button>
            <Button
              onClick={handleSendFeedback}
              disabled={sending}
              className="rounded-xl font-black uppercase tracking-widest px-8 bg-primary shadow-lg shadow-primary/20"
            >
              {sending ? <Loader2 className="animate-spin" /> : "Dispatch Guidance"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </FacultyDashboardLayout>
  );
};

export default StudentProgress;
