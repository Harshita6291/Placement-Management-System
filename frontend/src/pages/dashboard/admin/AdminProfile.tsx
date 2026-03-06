import AdminDashboardLayout from "@/components/AdminDashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { User, Mail, Phone, Shield, Building2, Save, Camera, Trash2, CheckCircle2 } from "lucide-react";
import { useState, useEffect } from "react";
import API_BASE from '@/lib/api';
import auth from "@/lib/auth";
import { toast } from "sonner";
import { motion } from "framer-motion";

const AdminProfile = () => {
  const [profile, setProfile] = useState<any>({
    name: "",
    email: "",
    phone: "",
    role: "",
    employeeId: "",
    accessLevel: "Full",
    profileFileName: "",
    profileData: "",
  });

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const roleToPath = (r: string) =>
    r === "student" ? "students" : r === "faculty" ? "faculty" : r === "tpo" ? "tpo" : r === "admin" ? "admin" : "students";

  const getProfileImageSrc = (p: any) => {
    if (p?.profileData && p?.profileFileName) {
      const fn = p.profileFileName.toLowerCase();
      const mime = fn.endsWith(".png") ? "image/png" : fn.endsWith(".jpg") || fn.endsWith(".jpeg") ? "image/jpeg" : "image/*";
      return `data:${mime};base64,${p.profileData}`;
    }
    return null;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files && e.target.files[0];
    if (file) {
      setSelectedFile(file);
      // Automatically upload on selection for a better UX
      handleUpload(file);
    }
  };

  const handleUpload = async (file: File) => {
    try {
      setUploading(true);
      const role = auth.getUser()?.role || "admin";
      const path = roleToPath(role);

      const form = new FormData();
      form.append("file", file, file.name);

      const res = await fetch(`${API_BASE}/api/${path}/upload-profile`, {
        method: "POST",
        headers: { "x-user-email": profile.email },
        body: form,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "Upload failed");

      const updated = data.admin || data.user || data[role] || data;
      if (updated) {
        setProfile((p: any) => ({ ...p, ...updated }));
        auth.saveUser(updated, role);
        window.dispatchEvent(new Event("pms_auth_updated"));
        toast.success("Identity visual updated successfully");
      }
    } catch (err: any) {
      toast.error(err?.message || "Visual synchronization failed");
    } finally {
      setUploading(false);
      setSelectedFile(null);
    }
  };

  const handleRemove = async () => {
    try {
      if (!profile.profileData) return;
      const role = auth.getUser()?.role || "admin";
      const path = roleToPath(role);

      const res = await fetch(`${API_BASE}/api/${path}/update`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: profile.email, profileFileName: null, profileData: null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "Remove failed");
      const updated = data.admin || data.user || data[role] || data;
      if (updated) {
        setProfile((p: any) => ({ ...p, ...updated }));
        auth.saveUser(updated, role);
        window.dispatchEvent(new Event("pms_auth_updated"));
        toast.success("Profile visual reset to default");
      }
    } catch (err: any) {
      toast.error("Cleanup failed");
    }
  };

  useEffect(() => {
    const stored = auth.getUser();
    if (stored && stored.user && stored.role === "admin") {
      const { email, ...rest } = stored.user;
      setProfile((p: any) => ({ ...p, ...rest, email: "", accessLevel: stored.user.accessLevel || "Full" }));
    }
  }, []);

  const handleSaveRemote = async () => {
    try {
      const role = auth.getUser()?.role || "admin";
      const path = roleToPath(role);

      const res = await fetch(`${API_BASE}/api/${path}/update`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: profile.email, ...profile }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "Update failed");

      const updated = data.admin || data.user || data[role] || data;
      if (updated) {
        auth.saveUser(updated, role);
        toast.success("Profile logistics synchronized successfully");
      }
    } catch (err: any) {
      toast.error("Data persistence failed");
    }
  };

  return (
    <AdminDashboardLayout title="Identity Hub">
      <div className="max-w-4xl mx-auto space-y-8 animate-fade-in pb-12">
        {/* Profile Command Center Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative rounded-[2.5rem] overflow-hidden bg-gradient-to-br from-destructive/20 via-primary/5 to-transparent border border-border/50 p-10 shadow-2xl"
        >
          <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-[100px] -mr-32 -mt-32" />

          <div className="relative z-10 flex flex-col md:flex-row items-center gap-10">
            <div className="relative group">
              <div className="w-40 h-40 rounded-[3rem] overflow-hidden shadow-3xl border-4 border-white transform group-hover:scale-105 transition-all duration-700">
                {profile.profileData ? (
                  <img src={getProfileImageSrc(profile) as string} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-destructive text-destructive-foreground flex items-center justify-center text-6xl font-black">
                    {profile.name ? profile.name.charAt(0) : "A"}
                  </div>
                )}
              </div>
              <button
                onClick={() => document.getElementById("profile-upload")?.click()}
                className="absolute -bottom-4 -right-4 p-4 bg-white shadow-xl rounded-2xl text-primary hover:bg-primary hover:text-white transition-all duration-300 group-hover:rotate-12"
              >
                <Camera size={24} />
              </button>
              <input id="profile-upload" type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
            </div>

            <div className="text-center md:text-left space-y-3">
              <div className="flex flex-col md:flex-row md:items-center gap-3">
                <h1 className="text-5xl font-black text-foreground tracking-tighter">{profile.name}</h1>
                <div className="flex items-center gap-2 px-3 py-1 bg-white/50 backdrop-blur-md rounded-full border border-white/50 w-fit self-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest leading-none">Verified Admin</span>
                </div>
              </div>
              <p className="text-xl font-bold text-muted-foreground opacity-60 flex items-center justify-center md:justify-start gap-2">
                <Shield size={20} className="text-primary" />
                {profile.role.toUpperCase()} • System Operations
              </p>
              <div className="flex gap-3 pt-2">
                <Button variant="outline" onClick={handleRemove} className="rounded-full px-6 font-black uppercase tracking-widest text-[10px] border-border/50 hover:bg-destructive hover:text-white transition-all">
                  <Trash2 size={14} className="mr-2" /> Reset Visuals
                </Button>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Core Profile Intelligence */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <Card className="lg:col-span-2 border-border/50 shadow-xl rounded-[2.5rem] overflow-hidden">
            <div className="p-10 space-y-8">
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-black tracking-tight">Administrative Logistics</h3>
                <CheckCircle2 className="text-emerald-500" size={24} />
              </div>

              <div className="grid md:grid-cols-2 gap-8">
                <div className="space-y-2">
                  <Label className="text-xs font-black uppercase tracking-[0.2em] opacity-40 ml-1">Official Name</Label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-primary/40" size={18} />
                    <Input
                      value={profile.name}
                      onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                      className="h-14 pl-12 rounded-2xl bg-muted/20 border-border/50 font-bold focus:ring-primary/20"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-black uppercase tracking-[0.2em] opacity-40 ml-1">Primary Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-primary/40" size={18} />
                    <Input
                      type="email"
                      value={profile.email}
                      onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                      className="h-14 pl-12 rounded-2xl bg-muted/20 border-border/50 font-bold focus:ring-primary/20"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-black uppercase tracking-[0.2em] opacity-40 ml-1">Contact Intel</Label>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-primary/40" size={18} />
                    <Input
                      value={profile.phone}
                      onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                      className="h-14 pl-12 rounded-2xl bg-muted/20 border-border/50 font-bold focus:ring-primary/20"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-black uppercase tracking-[0.2em] opacity-40 ml-1">Employee Hash</Label>
                  <div className="relative">
                    <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 text-primary/40" size={18} />
                    <Input
                      value={profile.employeeId}
                      onChange={(e) => setProfile({ ...profile, employeeId: e.target.value })}
                      className="h-14 pl-12 rounded-2xl bg-muted/20 border-border/50 font-bold focus:ring-primary/20"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-border/50">
                <Button
                  onClick={handleSaveRemote}
                  className="h-14 w-full md:w-auto px-10 rounded-2xl font-black uppercase tracking-[0.2em] shadow-lg shadow-primary/20 hover:shadow-xl transition-all"
                >
                  <Save size={18} className="mr-3" /> Save Logistics Update
                </Button>
              </div>
            </div>
          </Card>

          <Card className="border-border/50 shadow-xl rounded-[2.5rem] overflow-hidden bg-primary/5">
            <div className="p-8 space-y-6">
              <h3 className="text-xl font-black tracking-tight flex items-center gap-2">
                <Shield className="text-primary" size={20} />
                Access Privileges
              </h3>

              <div className="space-y-6">
                <div className="p-6 bg-white rounded-3xl border border-border/50 shadow-sm space-y-2">
                  <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Clearance Level</p>
                  <p className="text-2xl font-black text-foreground">{profile.accessLevel}</p>
                </div>

                <div className="p-6 bg-white rounded-3xl border border-border/50 shadow-sm space-y-4">
                  <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Active Modules</p>
                  <div className="flex flex-wrap gap-2">
                    {["Users", "System", "ML Engine", "Corporate"].map(m => (
                      <span key={m} className="px-3 py-1 bg-primary/10 text-primary rounded-lg text-[10px] font-black uppercase tracking-tighter">
                        {m}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="p-6 bg-destructive/10 rounded-3xl border border-destructive/20 shadow-sm space-y-2">
                  <p className="text-[10px] font-black uppercase tracking-widest text-destructive">Security Note</p>
                  <p className="text-xs font-bold text-destructive/80 leading-relaxed italic">
                    All administrative actions are logged and audited in the system ledger.
                  </p>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </AdminDashboardLayout>
  );
};

export default AdminProfile;