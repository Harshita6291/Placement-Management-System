import TPODashboardLayout from "@/components/TPODashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CalendarDays,
  Plus,
  Clock,
  Users,
  MapPin,
  Edit,
  Trash2,
  CheckCircle,
  AlertCircle,
  Briefcase,
  BellRing,
  Send,
  Megaphone
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import API_BASE from "@/lib/api";

const DriveScheduling = () => {
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [viewMode, setViewMode] = useState<"calendar" | "list">("list");
  const [drives, setDrives] = useState<any[]>([]);
  const [updates, setUpdates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Form state for Drives
  const [formData, setFormData] = useState({
    title: "",
    date: "",
    time: "",
    venue: "",
    roles: "",
    packages: "",
    eligibility: "",
    description: "",
    status: "upcoming"
  });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // Form state for Updates
  const [updateData, setUpdateData] = useState({
    title: "",
    message: "",
    priority: "medium",
    category: "Placement"
  });

  const fetchDrives = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/tpo/placement-drives`);
      if (!response.ok) throw new Error("Failed to fetch drives");
      const json = await response.json();
      setDrives(json.drives || []);
    } catch (error) {
      console.error("Fetch drives error:", error);
    }
  };

  const fetchUpdates = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/tpo/updates`);
      if (response.ok) {
        const json = await response.json();
        setUpdates(json.updates || []);
      }
    } catch (error) {
      console.error("Fetch updates error:", error);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    await Promise.all([fetchDrives(), fetchUpdates()]);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateOrUpdateDrive = async () => {
    if (!formData.title || !formData.date) {
      toast.error("Please fill in the title and date");
      return;
    }

    // Year validation: only 4 digits
    const year = formData.date.split('-')[0];
    if (year.length !== 4) {
      toast.error("Invalid year. Please enter a 4-digit year (YYYY).");
      return;
    }

    try {
      const url = editingId
        ? `${API_BASE}/api/tpo/placement-drives/${editingId}`
        : `${API_BASE}/api/tpo/placement-drives`;

      const method = editingId ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });

      if (!response.ok) throw new Error("Failed to process drive");

      toast.success(editingId ? "Changes Updated" : "Drive scheduled successfully");
      fetchDrives();
      resetForm();
      setIsDialogOpen(false);
    } catch (error) {
      toast.error(editingId ? "Could not update drive" : "Could not schedule drive");
    }
  };

  const resetForm = () => {
    setFormData({
      title: "", date: "", time: "", venue: "", roles: "",
      packages: "", eligibility: "", description: "", status: "upcoming"
    });
    setEditingId(null);
  };

  const handleEditClick = (drive: any) => {
    setFormData({
      title: drive.title || "",
      date: drive.date || "",
      time: drive.time || "",
      venue: drive.venue || "",
      roles: drive.roles || "",
      packages: drive.packages || "",
      eligibility: drive.eligibility || "",
      description: drive.description || "",
      status: drive.status || "upcoming"
    });
    setEditingId(drive._id || drive.id);
    setIsDialogOpen(true);
  };

  const handleSendUpdate = async () => {
    if (!updateData.title || !updateData.message) {
      toast.error("Please fill in the title and message");
      return;
    }

    try {
      const response = await fetch(`${API_BASE}/api/tpo/updates`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updateData)
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.message || `Server error: ${response.status}`);
      }

      toast.success("Update sent to all students");
      fetchUpdates();
      setUpdateData({ title: "", message: "", priority: "medium", category: "Placement" });
    } catch (error: any) {
      console.error("Send update error:", error);
      toast.error(`Could not send update: ${error.message}`);
    }
  };

  const handleDeleteDrive = async (id: string) => {
    if (!confirm("Are you sure you want to delete this drive?")) return;
    try {
      const response = await fetch(`${API_BASE}/api/tpo/placement-drives/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Failed to delete");
      toast.success("Drive deleted");
      fetchDrives();
    } catch (error) {
      toast.error("Could not delete drive");
    }
  };

  const handleDeleteUpdate = async (id: string) => {
    if (!confirm("Delete this update?")) return;
    try {
      const response = await fetch(`${API_BASE}/api/tpo/updates/${id}`, { method: "DELETE" });
      if (response.ok) {
        toast.success("Update deleted");
        fetchUpdates();
      }
    } catch (error) {
      toast.error("Could not delete update");
    }
  };

  if (loading) {
    return (
      <TPODashboardLayout title="Drive Scheduling">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </TPODashboardLayout>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "confirmed":
        return "bg-green-500/10 text-green-500 border-green-500/20";
      case "pending":
        return "bg-yellow-500/10 text-yellow-500 border-yellow-500/20";
      case "scheduled":
        return "bg-blue-500/10 text-blue-500 border-blue-500/20";
      default:
        return "bg-primary/10 text-primary border-primary/20";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "confirmed":
        return <CheckCircle size={14} className="text-green-500" />;
      case "pending":
        return <AlertCircle size={14} className="text-yellow-500" />;
      default:
        return <Clock size={14} className="text-blue-500" />;
    }
  };

  return (
    <TPODashboardLayout title="Drive Scheduling">
      <Tabs defaultValue="drives" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 max-w-[400px]">
          <TabsTrigger value="drives" className="flex items-center gap-2">
            <Briefcase size={16} /> Drives
          </TabsTrigger>
          <TabsTrigger value="updates" className="flex items-center gap-2">
            <BellRing size={16} /> Student Updates
          </TabsTrigger>
        </TabsList>

        <TabsContent value="drives" className="space-y-6">
          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="bg-primary/5 border-primary/20">
              <CardContent className="p-4 text-center">
                <p className="text-3xl font-black text-primary">{drives.filter(d => d.status === 'upcoming' || d.status === 'confirmed').length}</p>
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-1">Upcoming Drives</p>
              </CardContent>
            </Card>
            <Card className="bg-green-500/5 border-green-500/20">
              <CardContent className="p-4 text-center">
                <p className="text-3xl font-black text-green-500">{drives.filter(d => d.status === 'confirmed').length}</p>
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-1">Confirmed</p>
              </CardContent>
            </Card>
            <Card className="bg-yellow-500/5 border-yellow-500/20">
              <CardContent className="p-4 text-center">
                <p className="text-3xl font-black text-yellow-500">{drives.filter(d => d.status === 'pending' || d.status === 'scheduled').length}</p>
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-1">Pending/Hold</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-black text-muted-foreground mt-1">DRIVE HUB</p>
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-1">Management v4.0</p>
              </CardContent>
            </Card>
          </div>

          {/* Action Bar */}
          <div className="flex flex-col md:flex-row gap-4 justify-between items-center bg-card/50 p-4 rounded-3xl border border-border/50">
            <div className="flex gap-2">
              <Button
                variant={viewMode === "list" ? "default" : "outline"}
                onClick={() => setViewMode("list")}
                className="rounded-xl font-bold"
              >
                List View
              </Button>
              <Button
                variant={viewMode === "calendar" ? "default" : "outline"}
                onClick={() => setViewMode("calendar")}
                className="rounded-xl font-bold"
              >
                Calendar View
              </Button>
            </div>

            <Dialog open={isDialogOpen} onOpenChange={(open) => {
              setIsDialogOpen(open);
              if (!open) resetForm();
            }}>
              <DialogTrigger asChild>
                <Button className="gap-2 rounded-xl font-black px-6 shadow-xl shadow-primary/20" onClick={() => resetForm()}>
                  <Plus size={18} />
                  SCHEDULE NEW DRIVE
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg rounded-3xl">
                <DialogHeader>
                  <DialogTitle className="text-2xl font-black tracking-tight">
                    {editingId ? "Edit Placement Drive" : "Schedule Placement Drive"}
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <Label className="font-bold uppercase text-[10px] tracking-widest text-muted-foreground">Drive Title / Company Name</Label>
                    <Input
                      className="rounded-xl font-bold"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      placeholder="e.g. Google Recruitment Drive"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="font-bold uppercase text-[10px] tracking-widest text-muted-foreground">Date</Label>
                      <Input
                        type="date"
                        max="9999-12-31"
                        className="rounded-xl font-bold"
                        value={formData.date}
                        onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="font-bold uppercase text-[10px] tracking-widest text-muted-foreground">Time</Label>
                      <Input
                        type="time"
                        className="rounded-xl font-bold"
                        value={formData.time}
                        onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="font-bold uppercase text-[10px] tracking-widest text-muted-foreground">Venue / Location</Label>
                    <Input
                      className="rounded-xl font-bold"
                      value={formData.venue}
                      onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                      placeholder="e.g. Main Auditorium"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-bold uppercase text-[10px] tracking-widest text-muted-foreground">Eligible Branches</Label>
                    <Input
                      className="rounded-xl font-bold"
                      placeholder="e.g. CSE, IT, ECE"
                      value={formData.eligibility}
                      onChange={(e) => setFormData({ ...formData, eligibility: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="font-bold uppercase text-[10px] tracking-widest text-muted-foreground">Roles</Label>
                      <Input
                        className="rounded-xl font-bold"
                        placeholder="e.g. SDE-1, QA"
                        value={formData.roles}
                        onChange={(e) => setFormData({ ...formData, roles: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="font-bold uppercase text-[10px] tracking-widest text-muted-foreground">Package</Label>
                      <Input
                        className="rounded-xl font-bold"
                        placeholder="e.g. 15 LPA"
                        value={formData.packages}
                        onChange={(e) => setFormData({ ...formData, packages: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="font-bold uppercase text-[10px] tracking-widest text-muted-foreground">Description / Notes</Label>
                    <Textarea
                      className="rounded-xl font-medium min-h-[100px]"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Enter drive specifics..."
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-4">
                    <Button variant="outline" className="rounded-xl font-bold" onClick={() => { setIsDialogOpen(false); resetForm(); }}>Cancel</Button>
                    <Button onClick={handleCreateOrUpdateDrive} className="rounded-xl font-black px-8">
                      {editingId ? "Update Drive" : "Schedule Drive"}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {viewMode === "list" ? (
            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
              {drives.map((drive) => (
                <Card key={drive._id || drive.id} className="hover:shadow-2xl hover:shadow-primary/5 transition-all duration-500 border-border/50 group overflow-hidden rounded-3xl">
                  <CardContent className="p-6">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                      <div className="flex items-start gap-5">
                        <div className="p-4 bg-primary/10 rounded-2xl shrink-0 group-hover:scale-110 transition-transform duration-500">
                          <Briefcase className="text-primary" size={28} />
                        </div>
                        <div className="space-y-2">
                          <div className="flex items-center gap-3">
                            <h3 className="font-black text-xl text-foreground group-hover:text-primary transition-colors">
                              {drive.title}
                            </h3>
                            <Badge className={`font-bold px-3 py-1 ${getStatusColor(drive.status)}`}>
                              {getStatusIcon(drive.status)}
                              <span className="ml-1 uppercase tracking-wider text-[10px]">{drive.status}</span>
                            </Badge>
                          </div>
                          <div className="flex flex-wrap gap-5 text-sm text-muted-foreground font-bold">
                            <span className="flex items-center gap-1.5"><CalendarDays size={16} className="text-primary" /> {drive.date}</span>
                            <span className="flex items-center gap-1.5"><Clock size={16} className="text-primary" /> {drive.time || 'TBA'}</span>
                            <span className="flex items-center gap-1.5"><MapPin size={16} className="text-primary" /> {drive.venue || 'TBA'}</span>
                          </div>
                          <div className="flex flex-wrap gap-2 pt-1">
                            {(drive.roles || '').split(',').map((role: string, i: number) => (
                              role.trim() && <Badge key={i} variant="secondary" className="bg-secondary/50 font-bold px-3">{role.trim()}</Badge>
                            ))}
                            {drive.packages && <Badge className="bg-primary/10 text-primary border-primary/20 font-black px-3">{drive.packages}</Badge>}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 bg-muted/30 p-4 rounded-2xl border border-border/50">
                        <div className="text-center px-4 border-r border-border/50 pr-8">
                          <p className="text-2xl font-black text-foreground">{drive.registered || 0}</p>
                          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Applied</p>
                        </div>
                        <div className="flex gap-1 pl-4">
                          <Button variant="ghost" size="icon" className="rounded-xl hover:bg-primary/10 hover:text-primary" onClick={() => handleEditClick(drive)}>
                            <Edit size={18} />
                          </Button>
                          <Button variant="ghost" size="icon" className="text-destructive rounded-xl hover:bg-destructive/10" onClick={() => handleDeleteDrive(drive._id || drive.id)}>
                            <Trash2 size={18} />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {drives.length === 0 && (
                <div className="text-center py-20 bg-muted/10 rounded-3xl border-2 border-dashed border-border/50">
                  <Briefcase size={48} className="mx-auto mb-4 opacity-20" />
                  <p className="text-lg font-bold text-muted-foreground">No placement drives scheduled yet.</p>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in duration-500">
              <Card className="lg:col-span-1 border-border/50 rounded-3xl">
                <CardContent className="p-4">
                  <Calendar mode="single" selected={date} onSelect={setDate} className="rounded-md" />
                </CardContent>
              </Card>
              <Card className="lg:col-span-2 border-border/50 rounded-3xl">
                <CardHeader>
                  <CardTitle className="font-black text-xl">Drives on Selected Date</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <CalendarDays size={64} className="opacity-10 mb-4" />
                  <p className="font-bold">Select a date to view specifics</p>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="updates" className="space-y-6">
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
            {/* Create Update Card */}
            <Card className="xl:col-span-1 border-primary/20 bg-primary/[0.02] rounded-3xl shadow-xl shadow-primary/5">
              <CardHeader>
                <CardTitle className="text-2xl font-black flex items-center gap-3">
                  <Megaphone className="text-primary" />
                  New Update
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label className="font-bold uppercase text-[10px] tracking-widest text-muted-foreground">Update Headline</Label>
                  <Input
                    placeholder="Brief headline..."
                    className="rounded-xl font-bold"
                    value={updateData.title}
                    onChange={(e) => setUpdateData({ ...updateData, title: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="font-bold uppercase text-[10px] tracking-widest text-muted-foreground">Category</Label>
                  <Input
                    placeholder="e.g. Placement, Training"
                    className="rounded-xl font-bold"
                    value={updateData.category}
                    onChange={(e) => setUpdateData({ ...updateData, category: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="font-bold uppercase text-[10px] tracking-widest text-muted-foreground">Message</Label>
                  <Textarea
                    placeholder="Details for students..."
                    className="rounded-xl font-medium min-h-[120px]"
                    value={updateData.message}
                    onChange={(e) => setUpdateData({ ...updateData, message: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="font-bold uppercase text-[10px] tracking-widest text-muted-foreground">Priority</Label>
                  <div className="flex gap-2">
                    {['low', 'medium', 'high', 'urgent'].map(p => (
                      <Button
                        key={p}
                        size="sm"
                        variant={updateData.priority === p ? 'default' : 'outline'}
                        className="flex-1 rounded-lg capitalize font-bold h-8 text-[10px]"
                        onClick={() => setUpdateData({ ...updateData, priority: p })}
                      >
                        {p}
                      </Button>
                    ))}
                  </div>
                </div>
                <Button className="w-full gap-2 rounded-xl font-black h-12 shadow-lg shadow-primary/20" onClick={handleSendUpdate}>
                  <Send size={18} />
                  SEND TO STUDENTS
                </Button>
              </CardContent>
            </Card>

            {/* List of Previous Updates */}
            <div className="xl:col-span-2 space-y-4">
              <h2 className="text-xl font-black text-foreground mb-4 uppercase tracking-tight flex items-center gap-3">
                <span className="p-2 bg-muted rounded-lg"><BellRing size={20} /></span>
                Recent Announcements
              </h2>
              <div className="grid grid-cols-1 gap-4">
                {updates.map((up) => (
                  <Card key={up._id} className="border-border/50 hover:shadow-lg transition-all duration-300 rounded-2xl overflow-hidden group">
                    <CardContent className="p-5">
                      <div className="flex justify-between gap-4">
                        <div className="space-y-2 flex-1">
                          <div className="flex items-center gap-3">
                            <Badge className="font-black uppercase tracking-tighter text-[9px]">
                              {up.priority}
                            </Badge>
                            <span className="text-[10px] font-bold text-muted-foreground uppercase opacity-50 tracking-widest">
                              {new Date(up.createdAt).toLocaleString()}
                            </span>
                          </div>
                          <h4 className="font-black text-lg group-hover:text-primary transition-colors leading-tight">
                            {up.title}
                          </h4>
                          <p className="text-sm font-medium text-muted-foreground leading-relaxed">
                            {up.message}
                          </p>
                          <div className="flex items-center gap-2 pt-2">
                            <Badge variant="outline" className="text-[10px] font-bold py-0 h-5 px-2 bg-muted/50">
                              {up.category}
                            </Badge>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="self-start text-destructive hover:bg-destructive/10 rounded-xl"
                          onClick={() => handleDeleteUpdate(up._id)}
                        >
                          <Trash2 size={16} />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
                {updates.length === 0 && (
                  <div className="text-center py-20 bg-muted/5 rounded-3xl border border-dashed border-border/50">
                    <Megaphone size={40} className="mx-auto mb-3 opacity-10" />
                    <p className="font-bold text-muted-foreground">No updates sent yet</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </TPODashboardLayout>
  );
};

export default DriveScheduling;
