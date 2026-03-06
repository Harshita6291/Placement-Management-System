import TPODashboardLayout from "@/components/TPODashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    Download,
    Search,
    Users,
    Building2,
    Calendar,
    Trash2,
    Filter,
    CheckCircle2,
    FileSpreadsheet
} from "lucide-react";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import API_BASE from "@/lib/api";
import * as XLSX from 'xlsx';

const ShortlistedStudents = () => {
    const navigate = useNavigate();
    const [searchTerm, setSearchTerm] = useState("");
    const [shortlistedData, setShortlistedData] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchShortlisted = async () => {
        try {
            setLoading(true);
            const res = await fetch(`${API_BASE}/api/tpo/shortlisted-students`);
            if (res.ok) {
                const data = await res.json();
                setShortlistedData(data.students || []);
            }
        } catch (e) {
            console.error("Fetch shortlisted error:", e);
            toast.error("Process Failed", { description: "Hub connection interrupted." });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchShortlisted();
    }, []);

    const filtered = shortlistedData.filter(s =>
        s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (s.shortlistedFor?.some((c: any) => c.company.toLowerCase().includes(searchTerm.toLowerCase())))
    ).sort((a, b) => (a.name || "").localeCompare(b.name || ""));

    const exportToExcel = () => {
        if (filtered.length === 0) {
            toast.error("Export Cancelled", { description: "No candidates in the current filtered view." });
            return;
        }

        const dataToExport = shortlistedData.flatMap(student =>
            (student.shortlistedFor || [{ company: 'General Pool', date: student.updatedAt }]).map((item: any) => ({
                'Student Name': student.name,
                'Email Address': student.email,
                'Department': student.department || 'N/A',
                'Academic CGPA': student.cgpa || 'N/A',
                'Company Name': item.company,
                'Shortlisted On': new Date(item.date).toLocaleDateString(),
                'Status': student.status || 'Active'
            }))
        );

        const worksheet = XLSX.utils.json_to_sheet(dataToExport);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Shortlisted_Students");

        // Aesthetic file name
        const fileName = `Shortlisted_Candidates_${new Date().toISOString().split('T')[0]}.xlsx`;
        XLSX.writeFile(workbook, fileName);
        toast.success("Report Generated", { description: `Dossier saved as ${fileName}` });
    };

    const removeShortlist = async (email: string, company: string) => {
        try {
            const res = await fetch(`${API_BASE}/api/tpo/remove-shortlist`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, company })
            });
            if (res.ok) {
                toast.success("Protocol Reverted", { description: "Candidate removed from recruitment pool." });
                fetchShortlisted();
            } else {
                const errorData = await res.json().catch(() => ({}));
                toast.error("Reversal Failed", { description: errorData.message || "Record missing or sync issue." });
            }
        } catch (e) {
            toast.error("Reversal Failed", { description: "Hub connection error." });
        }
    };

    return (
        <TPODashboardLayout title="Shortlisted Talent Pool">
            <div className="space-y-8 animate-fade-in pb-10">
                {/* Recruitment Command Center Header */}
                <div className="relative rounded-[2.5rem] p-10 bg-gradient-to-br from-emerald-600/10 via-background to-background border border-emerald-500/20 shadow-2xl overflow-hidden">
                    <div className="absolute -right-20 -top-20 w-80 h-80 bg-emerald-500/5 rounded-full blur-[100px]" />
                    <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
                        <div className="space-y-4">
                            <div className="flex items-center gap-2">
                                <Badge className="bg-emerald-500/20 text-emerald-600 border-emerald-500/20 px-4 py-1 rounded-full font-black tracking-widest text-[10px]">CORPORATE READY</Badge>
                                <span className="text-xs text-muted-foreground font-black uppercase tracking-[0.2em]">{shortlistedData.length} VETTING RECORDS</span>
                            </div>
                            <h2 className="text-5xl font-black text-foreground tracking-tighter">Placement Shortlist</h2>
                            <p className="text-muted-foreground font-medium max-w-2xl text-lg leading-relaxed">
                                Centralized registry for students successfully vetted for specific corporate drives. Manage candidate status and generate official recruitment dossiers.
                            </p>
                        </div>
                        <div className="flex shrink-0">
                            <Button
                                onClick={exportToExcel}
                                className="h-16 px-8 rounded-2xl bg-emerald-600 hover:bg-emerald-700 shadow-xl shadow-emerald-600/20 transition-all hover:scale-[1.05] active:scale-95 gap-3"
                            >
                                <FileSpreadsheet className="w-6 h-6" />
                                <span className="font-black uppercase tracking-widest text-xs">Generate Excel Dossier</span>
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Global Filter Bar */}
                <Card className="rounded-[2rem] border-border shadow-xl overflow-hidden glass-card">
                    <CardContent className="p-6">
                        <div className="relative group">
                            <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground group-focus-within:text-emerald-500 transition-colors" />
                            <Input
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Synchronize searches for names, emails, or corporate entities..."
                                className="h-16 pl-16 rounded-2xl border-none bg-muted/30 focus:bg-background transition-all font-bold text-lg shadow-inner"
                            />
                        </div>
                    </CardContent>
                </Card>

                {/* Talent Registry Table */}
                <Card className="rounded-[2.5rem] border-border shadow-2xl overflow-hidden bg-card/50 backdrop-blur-xl">
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow className="bg-muted/30 border-b border-border/50">
                                    <TableHead className="h-16 px-8 font-black uppercase tracking-widest text-[10px] text-muted-foreground">Candidate Identity</TableHead>
                                    <TableHead className="h-16 px-4 font-black uppercase tracking-widest text-[10px] text-muted-foreground">Corporate Targets</TableHead>
                                    <TableHead className="h-16 px-4 font-black uppercase tracking-widest text-[10px] text-muted-foreground">Selection Timeline</TableHead>
                                    <TableHead className="h-16 px-8 font-black uppercase tracking-widest text-[10px] text-muted-foreground text-right font-black">Control Protocol</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loading ? (
                                    <TableRow>
                                        <TableCell colSpan={4} className="h-64 text-center">
                                            <div className="flex flex-col items-center gap-4">
                                                <div className="w-12 h-12 border-4 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
                                                <p className="font-black text-muted-foreground uppercase tracking-widest text-xs">Syncing Recruitment Hub...</p>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ) : filtered.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={4} className="h-64 text-center">
                                            <div className="flex flex-col items-center gap-4 opacity-40">
                                                <Users className="w-16 h-16 text-muted-foreground" />
                                                <p className="font-black text-muted-foreground uppercase tracking-widest text-xs">No matching credentials found in the pool</p>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filtered.map((student) => (
                                        student.shortlistedFor && student.shortlistedFor.length > 0 ? student.shortlistedFor.map((item: any, idx: number) => (
                                            <TableRow key={`${student.email}-${idx}`} className="group hover:bg-emerald-500/[0.02] border-b border-border/30 transition-colors">
                                                <TableCell className="px-8 py-6">
                                                    <div className="flex items-center gap-5">
                                                        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center text-white font-black text-xl shadow-lg shadow-emerald-500/10 group-hover:scale-110 transition-transform duration-500">
                                                            {student.name.charAt(0)}
                                                        </div>
                                                        <div className="space-y-1">
                                                            <p className="text-xl font-black text-foreground tracking-tighter group-hover:text-emerald-500 transition-colors">{student.name}</p>
                                                            <p className="text-sm font-bold text-muted-foreground tracking-tight">{student.email}</p>
                                                        </div>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-2 px-4 py-2 bg-emerald-500/5 rounded-xl border border-emerald-500/10 w-fit">
                                                        <Building2 className="w-4 h-4 text-emerald-600" />
                                                        <span className="font-black uppercase tracking-widest text-[10px] text-emerald-700">{item.company || 'General Selection'}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-2 text-muted-foreground">
                                                        <Calendar className="w-4 h-4" />
                                                        <span className="font-bold text-sm tracking-tight">{new Date(item.date).toLocaleDateString()}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="px-8 text-right">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => removeShortlist(student.email, item.company || 'General Selection')}
                                                        className="rounded-xl hover:bg-destructive/5 hover:text-destructive transition-all"
                                                    >
                                                        <Trash2 className="w-5 h-5" />
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                            : (
                                                <TableRow key={student.email} className="group hover:bg-emerald-500/[0.02] border-b border-border/30 transition-colors">
                                                    <TableCell className="px-8 py-6">
                                                        <div className="flex items-center gap-5">
                                                            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center text-white font-black text-xl shadow-lg shadow-emerald-500/10 group-hover:scale-110 transition-transform duration-500">
                                                                {student.name.charAt(0)}
                                                            </div>
                                                            <div className="space-y-1">
                                                                <p className="text-xl font-black text-foreground tracking-tighter group-hover:text-emerald-500 transition-colors">{student.name}</p>
                                                                <p className="text-sm font-bold text-muted-foreground tracking-tight">{student.email}</p>
                                                            </div>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="flex items-center gap-2 px-4 py-2 bg-emerald-500/5 rounded-xl border border-emerald-500/10 w-fit">
                                                            <Building2 className="w-4 h-4 text-emerald-600" />
                                                            <span className="font-black uppercase tracking-widest text-[10px] text-emerald-700">General Pool</span>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="flex items-center gap-2 text-muted-foreground">
                                                            <Calendar className="w-4 h-4" />
                                                            <span className="font-bold text-sm tracking-tight">{new Date(student.updatedAt || Date.now()).toLocaleDateString()}</span>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="px-8 text-right">
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() => removeShortlist(student.email, 'General Selection')}
                                                            className="rounded-xl hover:bg-destructive/5 hover:text-destructive transition-all"
                                                        >
                                                            <Trash2 className="w-5 h-5" />
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            )
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </Card>
            </div>
        </TPODashboardLayout>
    );
};

export default ShortlistedStudents;
