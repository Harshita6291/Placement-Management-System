import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import {
    CalendarDays,
    MapPin,
    Clock,
    Briefcase,
    BellRing,
    AlertCircle,
    FileText,
    UserCheck
} from "lucide-react";
import API_BASE from "@/lib/api";
import auth from "@/lib/auth";
import { toast } from "sonner";

const ScheduledDrives = () => {
    const [drives, setDrives] = useState<any[]>([]);
    const [updates, setUpdates] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchData = async () => {
        try {
            setLoading(true);
            const [drivesRes, updatesRes] = await Promise.all([
                fetch(`${API_BASE}/api/placement-drives`),
                fetch(`${API_BASE}/api/tpo-updates`)
            ]);

            if (drivesRes.ok) {
                const drivesData = await drivesRes.json();
                setDrives(drivesData.drives || []);
            }

            if (updatesRes.ok) {
                const updatesData = await updatesRes.json();
                setUpdates(updatesData.updates || []);
            }
        } catch (error) {
            console.error("Error fetching data:", error);
            toast.error("Failed to load drives and updates");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleApply = async (drive: any) => {
        const stored = auth.getUser();
        if (!stored || !stored.user) {
            toast.error("Please login to apply");
            return;
        }
        const user = stored.user;

        try {
            const response = await fetch(`${API_BASE}/api/students/apply-drive`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: user.email, driveId: drive._id })
            });

            const data = await response.json();
            if (response.ok) {
                toast.success("Successfully applied");
                fetchData(); // Refresh to show applied status
            } else {
                toast.error(data.message || "Failed to apply");
            }
        } catch (error) {
            toast.error("An error occurred while applying");
        }
    };

    const isApplied = (drive: any) => {
        const stored = auth.getUser();
        if (!stored || !stored.user) return false;
        const user = stored.user;
        return drive.appliedStudents?.includes(user.email);
    };

    const getPriorityColor = (priority: string) => {
        switch (priority) {
            case 'urgent': return 'bg-red-500/10 text-red-500 border-red-500/20';
            case 'high': return 'bg-orange-500/10 text-orange-500 border-orange-500/20';
            case 'medium': return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
            default: return 'bg-gray-500/10 text-gray-500 border-gray-500/20';
        }
    };

    return (
        <DashboardLayout title="Scheduled Drives">
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
                {/* Left Column: Drives */}
                <div className="xl:col-span-2 space-y-6">
                    <div className="flex items-center justify-between">
                        <h2 className="text-2xl font-black text-foreground flex items-center gap-3">
                            <span className="p-2 bg-primary/10 rounded-xl text-primary">
                                <Briefcase size={24} />
                            </span>
                            Upcoming Drives
                        </h2>
                        <Badge variant="outline" className="font-bold">
                            {drives.length} drives found
                        </Badge>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                        {loading ? (
                            Array(3).fill(0).map((_, i) => (
                                <div key={i} className="h-40 rounded-3xl bg-muted animate-pulse" />
                            ))
                        ) : drives.length > 0 ? (
                            drives.map((drive) => (
                                <Card key={drive._id} className="group overflow-hidden border-border/50 hover:border-primary/50 transition-all duration-500 hover:shadow-2xl hover:shadow-primary/5 bg-card/50 backdrop-blur-sm rounded-3xl">
                                    <CardContent className="p-6">
                                        <div className="flex flex-col md:flex-row gap-6">
                                            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white shrink-0 group-hover:scale-110 transition-transform duration-500 shadow-lg">
                                                <Briefcase size={32} />
                                            </div>
                                            <div className="flex-1 space-y-4">
                                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                                    <div>
                                                        <h3 className="text-xl font-black text-foreground group-hover:text-primary transition-colors">{drive.title}</h3>
                                                        <div className="flex flex-wrap gap-2 mt-2">
                                                            {drive.roles?.split(',').map((role: string, i: number) => (
                                                                <Badge key={i} variant="secondary" className="bg-secondary/50 font-bold">{role.trim()}</Badge>
                                                            ))}
                                                            {drive.packages && (
                                                                <Badge className="bg-primary/10 text-primary border-primary/20 font-black">{drive.packages}</Badge>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-3">
                                                        <Badge className="w-fit h-fit bg-green-500/10 text-green-500 border-green-500/20 font-bold px-3 py-1">
                                                            {drive.status || 'Upcoming'}
                                                        </Badge>
                                                        {isApplied(drive) ? (
                                                            <Badge className="bg-blue-500 text-white font-black px-4 py-1.5 rounded-full shadow-lg shadow-blue-500/20">
                                                                APPLIED
                                                            </Badge>
                                                        ) : (
                                                            <Button
                                                                className="rounded-full font-black px-6 shadow-xl shadow-primary/20 hover:scale-105 transition-transform"
                                                                onClick={() => handleApply(drive)}
                                                            >
                                                                APPLY NOW
                                                            </Button>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-border/50">
                                                    <div className="flex items-center gap-2 text-muted-foreground font-bold text-sm">
                                                        <CalendarDays size={18} className="text-primary" />
                                                        {new Date(drive.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                    </div>
                                                    <div className="flex items-center gap-2 text-muted-foreground font-bold text-sm">
                                                        <Clock size={18} className="text-primary" />
                                                        {drive.time || 'TBA'}
                                                    </div>
                                                    <div className="flex items-center gap-2 text-muted-foreground font-bold text-sm">
                                                        <MapPin size={18} className="text-primary" />
                                                        <span className="truncate">{drive.venue || 'Banasthali Vidyapith'}</span>
                                                    </div>
                                                </div>

                                                {drive.eligibility && (
                                                    <div className="p-3 bg-secondary/30 rounded-2xl flex items-center justify-between border border-border/50">
                                                        <div className="flex items-center gap-3">
                                                            <UserCheck size={18} className="text-accent" />
                                                            <span className="text-sm font-bold text-muted-foreground">Eligibility: <span className="text-foreground">{drive.eligibility}</span></span>
                                                        </div>
                                                        <Badge variant="outline" className="text-[9px] font-black uppercase text-accent border-accent/20">
                                                            Shortlisted Candidates Only
                                                        </Badge>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))
                        ) : (
                            <div className="text-center py-20 bg-muted/20 rounded-3xl border-2 border-dashed border-border flex flex-col items-center">
                                <Briefcase size={48} className="text-muted-foreground mb-4 opacity-50" />
                                <h3 className="text-xl font-bold text-muted-foreground">No upcoming drives scheduled</h3>
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Column: TPO Updates */}
                <div className="space-y-6">
                    <h2 className="text-2xl font-black text-foreground flex items-center gap-3">
                        <span className="p-2 bg-accent/10 rounded-xl text-accent">
                            <BellRing size={24} />
                        </span>
                        Updates from TPO
                    </h2>

                    <div className="space-y-4">
                        {loading ? (
                            Array(3).fill(0).map((_, i) => (
                                <div key={i} className="h-32 rounded-3xl bg-muted animate-pulse" />
                            ))
                        ) : updates.length > 0 ? (
                            updates.map((update) => (
                                <Card key={update._id} className="border-border/50 bg-card/50 backdrop-blur-sm rounded-3xl overflow-hidden hover:translate-y-[-4px] transition-all duration-300">
                                    <CardContent className="p-5 space-y-3">
                                        <div className="flex items-center justify-between">
                                            <Badge className={getPriorityColor(update.priority)}>
                                                {update.priority?.toUpperCase()}
                                            </Badge>
                                            <span className="text-[10px] font-black text-muted-foreground uppercase opacity-50 tracking-wider">
                                                {new Date(update.createdAt).toLocaleDateString()}
                                            </span>
                                        </div>
                                        <h4 className="font-black text-lg text-foreground leading-tight">{update.title}</h4>
                                        <p className="text-sm text-muted-foreground font-medium leading-relaxed">
                                            {update.message}
                                        </p>
                                        {update.category && (
                                            <div className="flex items-center gap-2 pt-2 text-[10px] font-black text-primary uppercase tracking-widest">
                                                <AlertCircle size={12} />
                                                {update.category}
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>
                            ))
                        ) : (
                            <div className="text-center py-12 bg-muted/20 rounded-3xl border border-border flex flex-col items-center">
                                <BellRing size={32} className="text-muted-foreground mb-3 opacity-30" />
                                <p className="text-sm font-bold text-muted-foreground">No recent announcements</p>
                            </div>
                        )}
                    </div>

                    <Card className="rounded-3xl bg-primary/5 border-primary/20">
                        <CardContent className="p-6 flex items-center gap-4">
                            <div className="p-3 bg-primary text-white rounded-2xl shadow-lg">
                                <FileText size={24} />
                            </div>
                            <div>
                                <h4 className="font-black text-primary">Need Help?</h4>
                                <p className="text-xs font-bold text-muted-foreground mt-1">Contact your dedicated placement advisor for drive support.</p>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </DashboardLayout>
    );
};

export default ScheduledDrives;
