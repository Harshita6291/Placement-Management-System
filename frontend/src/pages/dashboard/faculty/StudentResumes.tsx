import FacultyDashboardLayout from "@/components/FacultyDashboardLayout";
import { useEffect, useState } from "react";
import API_BASE from '@/lib/api';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import auth from "@/lib/auth";
import { useNavigate } from "react-router-dom";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, FileText, ExternalLink, MessageSquare, Users, Filter, Send, Loader2, X, CheckCircle, GraduationCap } from "lucide-react";
import { toast } from "sonner";

const StudentResumes = () => {
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [courseFilter, setCourseFilter] = useState('all');
  const [branchFilter, setBranchFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selected, setSelected] = useState<any | null>(null);
  const [feedback, setFeedback] = useState("");
  const [sending, setSending] = useState(false);
  const user = auth.getUser()?.user;

  const fetchList = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/faculty/students-resumes`);
      const text = await res.text();
      try {
        const data = JSON.parse(text || "null");
        if (res.ok) {
          const list = Array.isArray(data) ? data : data?.students || [];
          setStudents(list || []);
        } else {
          toast.error(`Failed to load: ${res.status}`);
          setStudents([]);
        }
      } catch (parseErr) {
        toast.error("Unexpected response from server");
        setStudents([]);
      }
    } catch (e) {
      toast.error("Network error while loading students");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchList();
  }, []);

  const handlePreview = (s: any) => {
    const url = `${API_BASE}/api/students/resume?email=${encodeURIComponent(s.email)}`;
    window.open(url, "_blank");
  };

  const handleGiveFeedback = async () => {
    if (!selected) return;
    setSending(true);
    try {
      const res = await fetch(`${API_BASE}/api/faculty/give-feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: selected._id || selected.id,
          studentEmail: selected.email,
          message: feedback,
          from: user?.name || user?.email || 'Faculty',
          type: 'resume'
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to send feedback");

      toast.success(`Feedback sent to ${selected.name || selected.email}`);
      setFeedback("");
      setSelected(null);
      fetchList();
      window.dispatchEvent(new CustomEvent('pms_resume_feedback'));
      // The Dialog is uncontrolled via DialogTrigger, so we don't need setIsFeedbackOpen(false)
      // but let's clear the state to be safe.
    } catch (err: any) {
      toast.error(err.message || "Could not send feedback");
    } finally {
      setSending(false);
    }
  };

  const getStudentCourse = (s: any) => (s.course || s.branch || s.department || '').trim();

  const filteredStudents = students.filter(s => {
    const sCourse = (s.course || '').toLowerCase();
    const sBranch = (s.branch || s.department || '').toLowerCase();

    const matchesCourse = courseFilter === 'all' || sCourse.includes(courseFilter.toLowerCase());
    const matchesBranch = branchFilter === 'all' || sBranch.includes(branchFilter.toLowerCase());

    const matchesSearch = !searchTerm ||
      (s.name || '').toLowerCase().startsWith(searchTerm.toLowerCase());

    return matchesCourse && matchesBranch && matchesSearch;
  }).sort((a, b) => (a.name || "").localeCompare(b.name || ""));

  const courses = Array.from(new Set([
    "B.Tech", "M.Tech", "BCA", "MCA", "B.Sc", "M.Sc", "MBA", "Diploma",
    ...students.map(s => s.course).filter(Boolean)
  ])).sort();

  const branches = Array.from(new Set([
    "Computer Science", "Information Technology", "Electrical Engineering",
    "Electronics & Communication", "Mechanical Engineering", "Civil Engineering",
    "Chemical Engineering", "Biotechnology", "AI & Machine Learning",
    "Data Science", "Cyber Security"
  ])).sort();
  const withResume = students.filter(s => s.resumeFileName).length;
  const withoutResume = students.length - withResume;

  return (
    <FacultyDashboardLayout title="Student Resumes">
      <div className="space-y-6">
        {/* Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="glass-card border-white/40 hover:shadow-lg transition-all">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="p-3 bg-blue-500/10 rounded-2xl">
                <Users size={22} className="text-blue-500" />
              </div>
              <div>
                <p className="text-2xl font-black text-foreground">{students.length}</p>
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Total Students</p>
              </div>
            </CardContent>
          </Card>
          <Card className="glass-card border-white/40 hover:shadow-lg transition-all">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="p-3 bg-emerald-500/10 rounded-2xl">
                <CheckCircle size={22} className="text-emerald-500" />
              </div>
              <div>
                <p className="text-2xl font-black text-emerald-500">{withResume}</p>
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Resumes Uploaded</p>
              </div>
            </CardContent>
          </Card>
          <Card className="glass-card border-white/40 hover:shadow-lg transition-all">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="p-3 bg-amber-500/10 rounded-2xl">
                <FileText size={22} className="text-amber-500" />
              </div>
              <div>
                <p className="text-2xl font-black text-amber-500">{withoutResume}</p>
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Pending Upload</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search & Filter */}
        <Card className="glass-card border-white/40">
          <CardContent className="p-5">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-1">
                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search by name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 rounded-xl h-11 bg-white/50"
                />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <GraduationCap size={16} className="text-muted-foreground" />
                  <Select value={courseFilter} onValueChange={setCourseFilter}>
                    <SelectTrigger className="w-full md:w-32 rounded-xl h-11 bg-white/50 border-white/40 shadow-sm">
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
                  <Filter size={16} className="text-muted-foreground" />
                  <Select value={branchFilter} onValueChange={setBranchFilter}>
                    <SelectTrigger className="w-full md:w-48 rounded-xl h-11 bg-white/50 border-white/40 shadow-sm">
                      <SelectValue placeholder="Branch" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-border/40 backdrop-blur-xl max-h-[300px]">
                      <SelectItem value="all">Global Matrix</SelectItem>
                      {branches.map(b => (
                        <SelectItem key={b} value={b.toLowerCase()}>{b}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Student List */}
        <Card className="glass-card border-white/40 overflow-hidden shadow-xl">
          <CardHeader className="bg-white/30 backdrop-blur-sm border-b border-white/20 p-6">
            <CardTitle className="flex items-center gap-3 font-black tracking-tight">
              <div className="p-2 bg-primary/20 rounded-xl text-primary">
                <FileText size={20} />
              </div>
              Student Resumes
              <Badge variant="outline" className="ml-2 font-bold">{filteredStudents.length} shown</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : filteredStudents.length === 0 ? (
              <div className="text-center py-12 space-y-2">
                <div className="text-4xl">📋</div>
                <p className="text-sm font-bold text-foreground">No students found</p>
                <p className="text-xs text-muted-foreground">Try adjusting your search or filter.</p>
              </div>
            ) : (
              <div className="grid gap-3">
                {filteredStudents.map((s) => (
                  <div key={s.email} className="flex items-center justify-between p-4 bg-white/40 rounded-2xl border border-white/50 hover:bg-white/60 hover:shadow-md transition-all group">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-violet-500/20 flex items-center justify-center text-primary font-black text-sm">
                        {(s.name || s.email || '?').charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-bold text-foreground">{s.name || s.email}</div>
                        <div className="text-xs text-muted-foreground">{s.email}</div>
                        <div className="flex items-center gap-2 mt-1">
                          {s.resumeFileName ? (
                            <Badge variant="outline" className="text-[10px] font-bold border-emerald-500/30 text-emerald-600 bg-emerald-500/5">
                              <CheckCircle size={10} className="mr-1" /> Resume uploaded
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-[10px] font-bold border-amber-500/30 text-amber-600 bg-amber-500/5">
                              No resume
                            </Badge>
                          )}
                          {getStudentCourse(s) && (
                            <Badge variant="outline" className="text-[10px] font-bold cursor-pointer hover:bg-primary/10" onClick={() => setCourseFilter(getStudentCourse(s))}>
                              {getStudentCourse(s)}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 opacity-80 group-hover:opacity-100 transition-opacity">
                      <Button
                        onClick={() => handlePreview(s)}
                        disabled={!s.resumeFileName}
                        variant="ghost"
                        size="sm"
                        className="gap-1 rounded-xl text-xs font-bold"
                      >
                        <ExternalLink size={14} /> Preview
                      </Button>
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button
                            onClick={() => setSelected(s)}
                            disabled={!s.resumeFileName}
                            size="sm"
                            className="gap-1 rounded-xl text-xs font-bold"
                          >
                            <MessageSquare size={14} /> Feedback
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="rounded-2xl">
                          <DialogHeader>
                            <DialogTitle className="font-black tracking-tight">
                              Send feedback to {selected?.name || selected?.email}
                            </DialogTitle>
                          </DialogHeader>
                          <div className="space-y-3">
                            <textarea
                              className="w-full p-4 border rounded-xl h-32 bg-white/50 focus:bg-white transition-colors resize-none text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                              value={feedback}
                              onChange={(e) => setFeedback(e.target.value)}
                              placeholder="Write constructive feedback about their resume..."
                            />
                            <p className="text-[10px] text-muted-foreground">
                              This feedback will appear in the student's notification panel.
                            </p>
                          </div>
                          <DialogFooter>
                            <Button variant="outline" onClick={() => { setSelected(null); setFeedback(''); }} className="rounded-xl">
                              Cancel
                            </Button>
                            <Button onClick={handleGiveFeedback} disabled={sending} className="gap-2 rounded-xl">
                              {sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                              {sending ? "Sending..." : "Send Feedback"}
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </FacultyDashboardLayout>
  );
};

export default StudentResumes;
