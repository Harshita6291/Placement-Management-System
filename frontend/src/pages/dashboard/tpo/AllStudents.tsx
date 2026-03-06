import TPODashboardLayout from "@/components/TPODashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
    Search,
    Filter,
    MessageSquare,
    Eye,
    Users,
    Download,
    CheckCircle2,
    AlertCircle,
    TrendingUp,
    Mail,
    ExternalLink,
    ChevronRight,
    Zap,
    Star,
    Building2,
    Calendar
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import API_BASE from "@/lib/api";

const COURSES = ["B.Tech", "B.Sc", "BCA", "MCA", "M.Tech", "MBA", "M.Sc", "Diploma"];

const TPOAllStudents = () => {
    const navigate = useNavigate();
    const [searchTerm, setSearchTerm] = useState("");
    const [departmentFilter, setDepartmentFilter] = useState("all");
    const [statusFilter, setStatusFilter] = useState("all");
    const [students, setStudents] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [drives, setDrives] = useState<any[]>([]);

    // Modals State
    const [selectedStudent, setSelectedStudent] = useState<any>(null);
    const [showShortlistModal, setShowShortlistModal] = useState(false);
    const [showStatusModal, setShowStatusModal] = useState(false);
    const [showMessageModal, setShowMessageModal] = useState(false);

    // Shortlist State
    const [shortlistCompany, setShortlistCompany] = useState("");

    // Message State
    const [msgTitle, setMsgTitle] = useState("Shortlist Update");
    const [msgBody, setMsgBody] = useState("");
    const [sendingMsg, setSendingMsg] = useState(false);

    useEffect(() => {
        const fetchStudents = async () => {
            try {
                const response = await fetch(`${API_BASE}/api/faculty/student-progress`);
                if (!response.ok) throw new Error("Failed to fetch students");
                const data = await response.json();
                setStudents(data.students);
            } catch (error) {
                console.error("Fetch students error:", error);
                toast.error("Could not load student data");
            } finally {
                setLoading(false);
            }
        };

        const fetchDrives = async () => {
            try {
                const response = await fetch(`${API_BASE}/api/tpo/placement-drives`);
                if (response.ok) {
                    const data = await response.json();
                    setDrives(data.drives || []);
                    if (data.drives?.length > 0) setShortlistCompany(data.drives[0].title);
                }
            } catch (e) { }
        };

        fetchStudents();
        fetchDrives();
    }, []);

    const departments = Array.from(new Set([
        ...students.map(s => (s.branch || s.department || 'General').toUpperCase()),
        "COMPUTER SCIENCE", "ELECTRONICS", "MECHANICAL", "CIVIL", "ELECTRICAL", "INFORMATION TECHNOLOGY", "MANAGEMENT", "COMMERCE"
    ])).sort();

    const filteredStudents = students.filter((student) => {
        const matchesSearch =
            (student.name?.toLowerCase() || "").startsWith(searchTerm.toLowerCase());

        const studentDept = (student.branch || student.department || 'General').toUpperCase();
        const matchesDepartment =
            departmentFilter === "all" || studentDept === departmentFilter.toUpperCase();

        const prob = Math.round(student.ats_metrics?.placement_probability || student.placementProbability || 0);
        const matchesStatus =
            statusFilter === "all" ||
            (statusFilter === "placed" && prob >= 90) ||
            (statusFilter === "ready" && prob >= 70 && prob < 90) ||
            (statusFilter === "training" && prob < 70);

        return matchesSearch && matchesDepartment && matchesStatus;
    }).sort((a, b) => (a.name || "").localeCompare(b.name || ""));

    const handleShortlist = async () => {
        if (!selectedStudent) {
            toast.error("Selection Error", { description: "Please select a candidate first." });
            return;
        }
        if (!shortlistCompany) {
            toast.error("Protocol Error", { description: "You must specify a corporate drive target." });
            return;
        }

        try {
            const res = await fetch(`${API_BASE}/api/tpo/shortlist`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: selectedStudent.email,
                    company: shortlistCompany
                })
            });

            if (res.ok) {
                toast.success("Shortlist Synchronized", {
                    description: `${selectedStudent.name} is now tagged for ${shortlistCompany}.`
                });
                setShowShortlistModal(false);
                // Proactively refresh student list if needed
            } else {
                const error = await res.json().catch(() => ({}));
                toast.error("Shortlist Failed", { description: error.message || "Protocol mismatch at recruitment hub." });
            }
        } catch (e) {
            toast.error("Sync Failure", { description: "Hub connection interrupted. Verify backend status." });
        }
    };

    const handleSendMessage = async () => {
        if (!selectedStudent || !msgBody) return;
        setSendingMsg(true);
        try {
            const res = await fetch(`${API_BASE}/api/tpo/send-message`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: selectedStudent.email,
                    title: msgTitle,
                    message: msgBody
                })
            });
            if (res.ok) {
                toast.success("Broadcast Delivered", { description: "Message sent to student dashboard." });
                setShowMessageModal(false);
                setMsgBody("");
            } else {
                const error = await res.json().catch(() => ({}));
                toast.error("Delivery Failed", { description: error.message || "Encrypted channel unreachable." });
            }
        } catch (e) {
            toast.error("Delivery Interrupted", { description: "Network backbone unstable." });
        } finally {
            setSendingMsg(false);
        }
    };

    const getStatusBadge = (prob: number) => {
        if (prob >= 90) return <Badge className="bg-emerald-500 text-white border-0">Placed / Elite</Badge>;
        if (prob >= 70) return <Badge className="bg-blue-500 text-white border-0">Placement Ready</Badge>;
        return <Badge variant="secondary">In Training</Badge>;
    };

    return (
        <TPODashboardLayout title="Batch Management">
            <div className="space-y-8 animate-fade-in">
                {/* Hub Header */}
                <div className="premium-border rounded-3xl p-8 bg-gradient-to-br from-primary/5 via-accent/5 to-transparent relative overflow-hidden group">
                    <div className="absolute -right-20 -top-20 w-64 h-64 bg-primary/10 rounded-full blur-3xl group-hover:bg-primary/20 transition-all duration-1000" />
                    <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div className="space-y-3">
                            <div className="flex items-center gap-2">
                                <Badge className="bg-primary/20 text-primary border-primary/20 font-black">MASTER DIRECTORY</Badge>
                                <span className="text-xs text-muted-foreground font-bold uppercase tracking-widest">Active Batch 2025-26</span>
                            </div>
                            <h2 className="text-4xl font-black text-foreground tracking-tighter">Student Talent Hub</h2>
                            <p className="text-muted-foreground font-medium max-w-xl">
                                TPO Central command for monitoring student readiness, facilitating corporate matches, and coordinating with departmental faculty leads.
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-3">
                            <Button variant="outline" className="rounded-2xl gap-2 font-bold border-white/40 bg-white/30 backdrop-blur-md h-12 px-6" onClick={() => (window.location.href = "/dashboard/tpo/reports")}>
                                <Download size={18} />
                                Export Data
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Dynamic Filters */}
                <Card className="glass-card border-white/40 shadow-2xl overflow-visible">
                    <CardContent className="p-6">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <div className="md:col-span-2 relative">
                                <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    className="pl-12 h-12 rounded-2xl border-white/40 bg-white/50 focus:bg-white transition-all shadow-inner"
                                    placeholder="Search by name, email or ID..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                            <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
                                <SelectTrigger className="h-12 rounded-2xl border-white/40 bg-white/50">
                                    <div className="flex items-center gap-2">
                                        <Filter size={16} className="text-primary" />
                                        <SelectValue placeholder="Department" />
                                    </div>
                                </SelectTrigger>
                                <SelectContent className="rounded-xl border-white/40 backdrop-blur-xl">
                                    <SelectItem value="all">All Departments</SelectItem>
                                    {departments.map(d => <SelectItem key={d} value={d.toLowerCase()}>{d}</SelectItem>)}
                                </SelectContent>
                            </Select>
                            <Select value={statusFilter} onValueChange={setStatusFilter}>
                                <SelectTrigger className="h-12 rounded-2xl border-white/40 bg-white/50">
                                    <div className="flex items-center gap-2">
                                        <Star size={16} className="text-amber-500" />
                                        <SelectValue placeholder="Status" />
                                    </div>
                                </SelectTrigger>
                                <SelectContent className="rounded-xl border-white/40 backdrop-blur-xl">
                                    <SelectItem value="all">All Status</SelectItem>
                                    <SelectItem value="placed">Placed / Elite</SelectItem>
                                    <SelectItem value="ready">Ready for Drives</SelectItem>
                                    <SelectItem value="training">Needs Training</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </CardContent>
                </Card>

                {/* Talent Grid */}
                <Card className="glass-card border-white/40 shadow-2xl overflow-hidden">
                    <CardHeader className="bg-white/30 border-b border-white/20 p-6">
                        <div className="flex items-center justify-between">
                            <div className="space-y-1">
                                <CardTitle className="text-2xl font-black flex items-center gap-2 tracking-tight">
                                    <Users className="text-primary" size={24} />
                                    Verified Candidate List
                                </CardTitle>
                                <CardDescription className="font-medium">Total analyzed students in the placement pool</CardDescription>
                            </div>
                            <Badge variant="secondary" className="px-4 py-1.5 rounded-full font-black text-primary">
                                {filteredStudents.length} RESULTS
                            </Badge>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow className="border-b border-white/20 bg-white/10">
                                        <TableHead className="py-4 font-black uppercase text-[10px] tracking-widest text-muted-foreground pl-8">Candidate Profile</TableHead>
                                        <TableHead className="py-4 font-black uppercase text-[10px] tracking-widest text-muted-foreground">Placement Status</TableHead>
                                        <TableHead className="py-4 font-black uppercase text-[10px] tracking-widest text-muted-foreground">Readiness</TableHead>
                                        <TableHead className="py-4 font-black uppercase text-[10px] tracking-widest text-muted-foreground text-center">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {loading ? (
                                        <TableRow>
                                            <TableCell colSpan={4} className="h-64 text-center">
                                                <div className="flex flex-col items-center justify-center gap-3">
                                                    <Zap className="animate-pulse text-primary" size={40} />
                                                    <p className="font-bold text-muted-foreground">Syncing Database...</p>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ) : filteredStudents.map((student) => (
                                        <TableRow key={student.id} className="group hover:bg-white/40 transition-all border-b border-white/10 last:border-0">
                                            <TableCell className="py-5 pl-8">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white font-black text-lg shadow-lg group-hover:scale-110 transition-transform">
                                                        {student.name.charAt(0)}
                                                    </div>
                                                    <div>
                                                        <p className="font-black text-foreground text-lg tracking-tight group-hover:text-primary transition-colors">{student.name}</p>
                                                        <div className="flex items-center gap-2 mt-1">
                                                            <p className="text-xs text-muted-foreground font-medium uppercase tracking-tighter">{student.department}</p>
                                                            <span className="w-1 h-1 bg-muted rounded-full" />
                                                            <p className="text-xs text-muted-foreground font-medium">{student.email}</p>
                                                        </div>
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="space-y-2">
                                                    {getStatusBadge(student.placementProbability)}
                                                    <div className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase">
                                                        <TrendingUp size={12} className="text-emerald-500" />
                                                        Latest Score: {student.skillScore}%
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="w-48 space-y-2">
                                                    <div className="flex items-center justify-between mb-1">
                                                        <span className="text-[10px] font-black text-primary uppercase">Readiness Score</span>
                                                        <span className="text-xs font-black">{student.placementProbability}%</span>
                                                    </div>
                                                    <Progress
                                                        value={student.placementProbability}
                                                        className="h-2 rounded-full overflow-hidden bg-primary/10 shadow-inner"
                                                    />
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center justify-center gap-2">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="rounded-xl hover:bg-primary/10 hover:text-primary transition-all"
                                                        onClick={() => {
                                                            setSelectedStudent(student);
                                                            setShowStatusModal(true);
                                                        }}
                                                    >
                                                        <Eye size={18} />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="rounded-xl hover:bg-primary/10 hover:text-primary transition-all"
                                                        onClick={() => {
                                                            setSelectedStudent(student);
                                                            setMsgBody(`Hello ${student.name.split(' ')[0]}, the TPO Office is interested in your profile for upcoming recruitment phases. Let us know if you have any skill updates.`);
                                                            setShowMessageModal(true);
                                                        }}
                                                    >
                                                        <MessageSquare size={18} />
                                                    </Button>
                                                    <Button
                                                        variant="outline"
                                                        className="rounded-xl border-primary/20 text-primary font-bold text-xs hover:bg-primary hover:text-white transition-all px-4"
                                                        onClick={() => {
                                                            setSelectedStudent(student);
                                                            setShowShortlistModal(true);
                                                        }}
                                                    >
                                                        Shortlist
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                        {!loading && filteredStudents.length === 0 && (
                            <div className="p-12 text-center flex flex-col items-center gap-4 border-t border-dashed border-white/30">
                                <div className="p-4 bg-muted/20 rounded-full">
                                    <AlertCircle size={32} className="text-muted-foreground" />
                                </div>
                                <div className="space-y-1">
                                    <p className="font-black text-lg">No Talent Matches Found</p>
                                    <p className="text-sm text-muted-foreground">Adjust your filters or try a different search term.</p>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Shortlist Modal */}
                <Dialog open={showShortlistModal} onOpenChange={setShowShortlistModal}>
                    <DialogContent className="rounded-3xl border-border shadow-2xl max-w-md p-8">
                        <DialogHeader>
                            <DialogTitle className="text-3xl font-black tracking-tight">Recruitment Tagging</DialogTitle>
                            <DialogDescription className="font-medium pt-2">
                                Select the target corporate entity for <span className="text-primary font-bold">{selectedStudent?.name}</span>'s shortlist protocol.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-6 py-6">
                            <div className="space-y-3">
                                <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Company Selection</Label>
                                {drives.length > 0 ? (
                                    <Select value={shortlistCompany} onValueChange={setShortlistCompany}>
                                        <SelectTrigger className="h-14 rounded-2xl bg-muted/30 border-border/50 font-bold text-base shadow-inner">
                                            <SelectValue placeholder="Select Target Drive" />
                                        </SelectTrigger>
                                        <SelectContent className="rounded-2xl border-border shadow-2xl">
                                            {drives.map(drive => (
                                                <SelectItem key={drive._id} value={drive.title}>{drive.title}</SelectItem>
                                            ))}
                                            <SelectItem value="Other">Other / Multi-Drive</SelectItem>
                                        </SelectContent>
                                    </Select>
                                ) : (
                                    <Input
                                        className="h-14 rounded-2xl bg-muted/30 border-border/50 font-bold text-base"
                                        placeholder="Enter Company Name"
                                        value={shortlistCompany}
                                        onChange={(e) => setShortlistCompany(e.target.value)}
                                    />
                                )}
                            </div>
                        </div>
                        <DialogFooter>
                            <Button onClick={handleShortlist} className="w-full h-14 rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-primary/20">
                                Confirm Selection
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                {/* Message Modal */}
                <Dialog open={showMessageModal} onOpenChange={setShowMessageModal}>
                    <DialogContent className="rounded-[2.5rem] border-border shadow-2xl max-w-lg p-10">
                        <DialogHeader>
                            <DialogTitle className="text-3xl font-black tracking-tight">Direct Communications</DialogTitle>
                            <DialogDescription className="font-medium pt-2">
                                Dispatching secure update to <span className="text-primary font-bold">{selectedStudent?.name}</span>'s student dashboard.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-6 py-6 font-medium">
                            <div className="space-y-3">
                                <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Broadcast Title</Label>
                                <Input
                                    value={msgTitle}
                                    onChange={(e) => setMsgTitle(e.target.value)}
                                    className="h-14 rounded-2xl bg-muted/30 border-border/50 font-bold text-base"
                                />
                            </div>
                            <div className="space-y-3">
                                <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Message Content</Label>
                                <Textarea
                                    value={msgBody}
                                    onChange={(e) => setMsgBody(e.target.value)}
                                    className="min-h-[150px] rounded-2xl bg-muted/30 border-border/50 p-4 font-bold text-base resize-none"
                                    placeholder="Compose strategic update or recruitment requirements..."
                                />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button
                                onClick={handleSendMessage}
                                disabled={sendingMsg || !msgBody}
                                className="w-full h-14 rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-primary/20"
                            >
                                {sendingMsg ? "Transmitting..." : "Deliver Update"}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                {/* View Details Modal */}
                <Dialog open={showStatusModal} onOpenChange={setShowStatusModal}>
                    <DialogContent className="max-w-3xl rounded-[2.5rem] p-0 overflow-hidden shadow-2xl border-none">
                        <div className="bg-gradient-to-br from-primary via-accent to-indigo-600 p-12 text-white relative">
                            <div className="absolute top-0 right-0 p-10 opacity-10">
                                <Zap size={150} />
                            </div>
                            <div className="flex items-center gap-8 relative z-10">
                                <div className="w-24 h-24 rounded-3xl bg-white/20 backdrop-blur-xl border border-white/20 flex items-center justify-center text-5xl font-black">
                                    {selectedStudent?.name?.charAt(0)}
                                </div>
                                <div className="space-y-2">
                                    <h2 className="text-5xl font-black tracking-tighter">{selectedStudent?.name}</h2>
                                    <div className="flex items-center gap-3">
                                        <Badge className="bg-white/20 text-white border-0 font-bold uppercase tracking-widest text-[10px]">Candidate Profile</Badge>
                                        <span className="opacity-60 text-sm font-bold">{selectedStudent?.email}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="p-12 space-y-10 bg-background font-medium">
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-8">
                                <div className="space-y-1">
                                    <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Department / Core</p>
                                    <p className="font-extrabold text-lg flex items-center gap-2"><Building2 className="w-4 h-4 text-primary" /> {selectedStudent?.department || "N/A"}</p>
                                </div>
                                <div className="space-y-1">
                                    <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Batch Year</p>
                                    <p className="font-extrabold text-lg flex items-center gap-2"><Calendar className="w-4 h-4 text-primary" /> 2025-26</p>
                                </div>
                                <div className="space-y-1">
                                    <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Current Readiness</p>
                                    <p className="font-extrabold text-lg flex items-center gap-2 text-primary"><TrendingUp className="w-4 h-4" /> {selectedStudent?.placementProbability}%</p>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <h3 className="text-xl font-black tracking-tight">Technical Proficiency Matrix</h3>
                                <div className="flex flex-wrap gap-2">
                                    {selectedStudent?.extracted_skills ? Object.keys(selectedStudent.extracted_skills).map(skill => (
                                        <Badge key={skill} variant="secondary" className="px-4 py-1.5 rounded-xl font-bold bg-muted/50">{skill}</Badge>
                                    )) : <p className="text-muted-foreground">No technical skill assets mapped yet.</p>}
                                </div>
                            </div>

                            <div className="pt-6 border-t border-border/50">
                                <Button
                                    onClick={() => window.open(`${API_BASE}/api/students/resume?email=${selectedStudent?.email}`, '_blank')}
                                    className="h-14 px-8 rounded-2xl font-black uppercase tracking-widest text-xs gap-3 shadow-xl shadow-primary/10"
                                >
                                    <ExternalLink size={18} />
                                    Access Full Resume Hub
                                </Button>
                            </div>
                        </div>
                    </DialogContent>
                </Dialog>
            </div >
        </TPODashboardLayout >
    );
};

export default TPOAllStudents;
