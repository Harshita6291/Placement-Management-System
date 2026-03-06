import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
    MessageSquare,
    Award,
    Search,
    RefreshCw,
    Loader2,
    Zap,
    Sparkles,
    Clock,
    User,
    ChevronDown,
    ChevronUp,
    Star,
    CheckCircle,
    Calendar,
    Filter,
    FileText,
} from "lucide-react";
import { useEffect, useState, useMemo } from "react";
import auth from "@/lib/auth";
import API_BASE from "@/lib/api";

interface FeedbackItem {
    id: string;
    facultyName: string;
    facultyEmail?: string;
    message: string;
    createdAt: string;
    type: "resume" | "guidance";
    source: "collection" | "embedded";
}

const timeAgo = (dateStr: string) => {
    const now = new Date();
    const date = new Date(dateStr);
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    if (seconds < 60) return "Just now";
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    const weeks = Math.floor(days / 7);
    if (weeks < 4) return `${weeks}w ago`;
    return date.toLocaleDateString();
};

const GRADIENT_PAIRS = [
    { from: "from-violet-600", to: "to-indigo-600", bg: "bg-violet-500/10", text: "text-violet-600", border: "border-violet-500/20" },
    { from: "from-blue-600", to: "to-cyan-600", bg: "bg-blue-500/10", text: "text-blue-600", border: "border-blue-500/20" },
    { from: "from-emerald-600", to: "to-teal-600", bg: "bg-emerald-500/10", text: "text-emerald-600", border: "border-emerald-500/20" },
    { from: "from-orange-600", to: "to-amber-600", bg: "bg-orange-500/10", text: "text-orange-600", border: "border-orange-500/20" },
    { from: "from-pink-600", to: "to-rose-600", bg: "bg-pink-500/10", text: "text-pink-600", border: "border-pink-500/20" },
    { from: "from-purple-600", to: "to-fuchsia-600", bg: "bg-purple-500/10", text: "text-purple-600", border: "border-purple-500/20" },
];

const getGradient = (name: string) => {
    const hash = name.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);
    return GRADIENT_PAIRS[hash % GRADIENT_PAIRS.length];
};

const FacultyFeedback = () => {
    const [feedback, setFeedback] = useState<FeedbackItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState("resume");

    const fetchAllFeedback = async () => {
        setLoading(true);
        try {
            const email = auth.getUser()?.user?.email;
            if (!email) return;

            // Fetch from dedicated collection endpoint
            const res = await fetch(`${API_BASE}/api/student/feedback/${encodeURIComponent(email)}`);

            if (res.ok) {
                const data = await res.json();
                const items: FeedbackItem[] = (data.feedback || []).map((fb: any, idx: number) => ({
                    id: fb._id || `fb-${idx}`,
                    facultyName: fb.facultyName || "Faculty Member",
                    facultyEmail: fb.facultyEmail || "",
                    message: fb.message || "",
                    createdAt: fb.createdAt || new Date().toISOString(),
                    type: fb.type || "guidance",
                    source: "collection",
                }));
                setFeedback(items);
            }
        } catch (e) {
            console.error("Failed to fetch feedback:", e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAllFeedback();
        const onFeedback = () => fetchAllFeedback();
        window.addEventListener("pms_resume_feedback", onFeedback);
        window.addEventListener("pms_resume_updated", onFeedback);
        return () => {
            window.removeEventListener("pms_resume_feedback", onFeedback);
            window.removeEventListener("pms_resume_updated", onFeedback);
        };
    }, []);

    const filtered = useMemo(() => {
        let items = feedback.filter(item => item.type === activeTab);

        // Search filter
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            items = items.filter(
                (fb) =>
                    fb.message.toLowerCase().includes(q) ||
                    fb.facultyName.toLowerCase().includes(q) ||
                    (fb.facultyEmail && fb.facultyEmail.toLowerCase().includes(q))
            );
        }

        // Sort
        items.sort((a, b) => {
            if (searchQuery.trim()) {
                return a.facultyName.localeCompare(b.facultyName);
            }
            const ta = new Date(a.createdAt).getTime();
            const tb = new Date(b.createdAt).getTime();
            return sortOrder === "newest" ? tb - ta : ta - tb;
        });

        return items;
    }, [feedback, searchQuery, sortOrder, activeTab]);

    const totalCount = feedback.length;
    const resumeCount = feedback.filter(f => f.type === 'resume').length;
    const guidanceCount = feedback.filter(f => f.type === 'guidance').length;

    return (
        <DashboardLayout title="Faculty Feedback">
            <div className="space-y-8 animate-in fade-in duration-700 max-w-5xl mx-auto">

                {/* Hero Header */}
                <section className="relative overflow-hidden rounded-[2.5rem] p-10 bg-gradient-to-br from-violet-500/10 via-primary/5 to-blue-500/10 border border-primary/20 shadow-lg">
                    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-violet-500/5 via-transparent to-transparent" />
                    <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                        <div className="space-y-3">
                            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 text-primary border border-primary/20 text-[10px] font-black uppercase tracking-widest">
                                <Sparkles size={14} className="animate-pulse" /> Mentor Insights
                            </div>
                            <h2 className="text-4xl font-black text-foreground tracking-tighter">
                                Faculty Feedback & Suggestions
                            </h2>
                            <p className="text-base font-medium text-muted-foreground max-w-lg leading-relaxed">
                                Review resume specific reviews and generic guidance from your mentors to strengthen your placement readiness.
                            </p>
                        </div>

                        {/* Stats Capsule */}
                        <div className="flex gap-4">
                            <div className="p-6 rounded-[2rem] bg-card border border-border/50 shadow-sm text-center min-w-[120px]">
                                <div className="text-3xl font-black text-primary">{resumeCount}</div>
                                <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.15em] mt-1">
                                    Resume Reviews
                                </div>
                            </div>
                            <div className="p-6 rounded-[2rem] bg-card border border-border/50 shadow-sm text-center min-w-[120px]">
                                <div className="text-3xl font-black text-emerald-500">{guidanceCount}</div>
                                <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.15em] mt-1">
                                    Guidance
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Tabs & Search */}
                <div className="flex flex-col gap-6">
                    <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                        <TabsList className="grid w-full grid-cols-2 h-14 p-1 rounded-2xl bg-muted/50">
                            <TabsTrigger value="resume" className="rounded-xl font-black tracking-tight text-base">
                                <FileText className="w-4 h-4 mr-2" /> Resume Feedback ({resumeCount})
                            </TabsTrigger>
                            <TabsTrigger value="guidance" className="rounded-xl font-black tracking-tight text-base">
                                <Award className="w-4 h-4 mr-2" /> Personal Guidance ({guidanceCount})
                            </TabsTrigger>
                        </TabsList>
                    </Tabs>

                    <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center">
                        <div className="relative flex-1">
                            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                placeholder="Search feedback message..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-12 h-12 rounded-2xl border-border/50 bg-card text-base font-medium"
                            />
                        </div>
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                className="gap-2 h-12 px-5 rounded-2xl font-bold"
                                onClick={() => setSortOrder(sortOrder === "newest" ? "oldest" : "newest")}
                            >
                                {sortOrder === "newest" ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
                                {sortOrder === "newest" ? "Newest First" : "Oldest First"}
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                className="gap-2 h-12 px-5 rounded-2xl font-bold"
                                onClick={fetchAllFeedback}
                                disabled={loading}
                            >
                                {loading ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
                                Refresh
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Loading State */}
                {loading && feedback.length === 0 && (
                    <Card className="bg-gradient-to-r from-primary/5 via-accent/5 to-primary/5 border-primary/20 rounded-[2rem]">
                        <CardContent className="py-16 flex flex-col items-center gap-4">
                            <div className="relative">
                                <Loader2 className="w-12 h-12 animate-spin text-primary" />
                                <Zap className="w-5 h-5 text-primary absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                            </div>
                            <p className="font-bold text-lg text-foreground">Loading feedback...</p>
                            <p className="text-sm text-muted-foreground">Fetching guidance from your faculty mentors</p>
                        </CardContent>
                    </Card>
                )}

                {/* Empty State */}
                {!loading && filtered.length === 0 && (
                    <Card className="rounded-[2.5rem] border-dashed border-2 border-primary/20 bg-primary/5">
                        <CardContent className="py-20 flex flex-col items-center gap-6">
                            <div className="w-20 h-20 rounded-[2rem] bg-primary/10 flex items-center justify-center">
                                {activeTab === "resume" ? <FileText size={36} className="text-primary" /> : <Award size={36} className="text-primary" />}
                            </div>
                            <div className="text-center space-y-2">
                                <h3 className="text-2xl font-black text-foreground tracking-tight">No {activeTab === "resume" ? "Resume Feedback" : "Guidance"} Yet</h3>
                                <p className="text-muted-foreground font-medium max-w-md leading-relaxed">
                                    {activeTab === "resume"
                                        ? "Your mentors haven't reviewed your resume yet. Upload it from the Resume section to get started."
                                        : "Personalized guidance from faculty based on your progress will appear here once shared."}
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                )}

                {/* Feedback List */}
                <div className="space-y-5">
                    {filtered.map((fb, i) => {
                        const gradient = getGradient(fb.facultyName);
                        const isExpanded = expandedId === fb.id;
                        const isLong = fb.message.length > 180;

                        return (
                            <Card
                                key={fb.id}
                                className={`rounded-[2rem] border overflow-hidden transition-all duration-500 hover:shadow-xl hover:-translate-y-0.5 group ${gradient.border}`}
                                style={{ animationDelay: `${i * 60}ms` }}
                            >
                                <CardContent className="p-0">
                                    <div className="flex items-stretch">
                                        {/* Faculty Avatar Column */}
                                        <div className={`w-20 shrink-0 bg-gradient-to-b ${gradient.from} ${gradient.to} flex items-center justify-center`}>
                                            <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-white font-black text-lg shadow-lg">
                                                {fb.facultyName
                                                    .split(" ")
                                                    .map((n) => n.charAt(0))
                                                    .slice(0, 2)
                                                    .join("")
                                                    .toUpperCase()}
                                            </div>
                                        </div>

                                        {/* Content */}
                                        <div className="flex-1 p-6">
                                            <div className="flex items-start justify-between gap-4 mb-3">
                                                <div>
                                                    <h3 className="text-lg font-black text-foreground tracking-tight">
                                                        {fb.facultyName}
                                                    </h3>
                                                    {fb.facultyEmail && (
                                                        <p className="text-xs font-medium text-muted-foreground mt-0.5">{fb.facultyEmail}</p>
                                                    )}
                                                </div>
                                                <div className="flex items-center gap-2 shrink-0">
                                                    <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full ${gradient.bg} ${gradient.text} text-[10px] font-bold uppercase tracking-widest`}>
                                                        <Clock size={12} />
                                                        {timeAgo(fb.createdAt)}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Message */}
                                            <div className="relative">
                                                <p className={`text-base font-medium text-muted-foreground leading-relaxed ${!isExpanded && isLong ? "line-clamp-3" : ""}`}>
                                                    "{fb.message}"
                                                </p>
                                                {isLong && (
                                                    <button
                                                        onClick={() => setExpandedId(isExpanded ? null : fb.id)}
                                                        className={`mt-2 text-xs font-bold ${gradient.text} hover:underline focus:outline-none`}
                                                    >
                                                        {isExpanded ? "Show Less" : "Read More"}
                                                    </button>
                                                )}
                                            </div>

                                            {/* Footer Meta */}
                                            <div className="flex items-center gap-4 mt-4 pt-3 border-t border-border/30">
                                                <div className="flex items-center gap-1.5 text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest">
                                                    <Calendar size={12} />
                                                    {new Date(fb.createdAt).toLocaleDateString("en-US", {
                                                        weekday: "short",
                                                        year: "numeric",
                                                        month: "short",
                                                        day: "numeric",
                                                    })}
                                                </div>
                                                <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest ${fb.type === "resume" ? "bg-amber-500/10 text-amber-600" : "bg-emerald-500/10 text-emerald-600"}`}>
                                                    {fb.type === "resume" ? "Resume Review" : "Career guidance"}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>

                {/* Helpful Tip */}
                {!loading && filtered.length > 0 && (
                    <Card className="rounded-[2rem] bg-gradient-to-r from-amber-500/5 via-orange-500/5 to-amber-500/5 border-amber-500/20">
                        <CardContent className="p-8 flex items-start gap-4">
                            <div className="p-3 bg-amber-500/10 rounded-2xl text-amber-600 shrink-0">
                                <Zap size={24} />
                            </div>
                            <div>
                                <h4 className="font-black text-foreground text-lg tracking-tight">Pro Tip</h4>
                                <p className="text-sm font-medium text-muted-foreground leading-relaxed mt-1">
                                    Faculty {activeTab === 'resume' ? 'resume reviews' : 'guidance'} are tailored to your progress.
                                    Review each suggestion carefully to improve your chances in upcoming placement drives.
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                )}

            </div>
        </DashboardLayout>
    );
};

export default FacultyFeedback;
