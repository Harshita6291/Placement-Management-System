import TPODashboardLayout from "@/components/TPODashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { User, Mail, Phone, Building2, Briefcase, Save, Plus, Shield } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import API_BASE from '@/lib/api';
import auth from "@/lib/auth";

const TPOProfile = () => {
  const [profile, setProfile] = useState<any>({
    name: "",
    email: "",
    phone: "",
    department: "",
    designation: "",
    employeeId: "",
    profileFileName: "",
    profileData: "",
  });

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const roleToPath = (r: string) =>
    r === "student" ? "students" : r === "faculty" ? "faculty" : r === "tpo" ? "tpo" : r === "admin" ? "admin" : "students";

  const getProfileImageSrc = (p: any) => {
    if (p?.profileData && p?.profileFileName) {
      const fn = p.profileFileName.toLowerCase();
      const mime = fn.endsWith(".png")
        ? "image/png"
        : fn.endsWith(".jpg") || fn.endsWith(".jpeg")
          ? "image/jpeg"
          : "image/*";
      return `data:${mime};base64,${p.profileData}`;
    }
    return null;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files && e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      toast.error("No File Selected", { description: "Please choose an image to upload" });
      return;
    }

    try {
      setUploading(true);
      const stored = auth.getUser();
      const role = stored?.role || "tpo";
      const path = roleToPath(role);

      const form = new FormData();
      form.append("file", selectedFile, selectedFile.name);

      const res = await fetch(`${API_BASE}/api/${path}/upload-profile`, {
        method: "POST",
        headers: { "x-user-email": profile.email },
        body: form,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "Upload failed");

      const updated = data.student || data.user || data[role] || data;
      if (updated) {
        setProfile((p: any) => ({ ...p, ...updated }));
        auth.saveUser(updated, role);
        try { window.dispatchEvent(new Event("pms_auth_updated")); } catch (e) { }
      }

      toast.success("Upload Successful", { description: data?.message || "Profile photo uploaded" });
    } catch (err: any) {
      toast.error("Upload Error", { description: err?.message || "Upload failed" });
    } finally {
      setUploading(false);
      setSelectedFile(null);
      setPreviewUrl(null);
    }
  };

  const handleRemove = async () => {
    try {
      if (!profile.profileData) return;
      const stored = auth.getUser();
      const role = stored?.role || "tpo";
      const path = roleToPath(role);

      const res = await fetch(`${API_BASE}/api/${path}/update`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: profile.email, profileFileName: null, profileData: null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "Remove failed");
      const updated = data.student || data.user || data[role] || data;
      if (updated) {
        setProfile((p: any) => ({ ...p, ...updated }));
        auth.saveUser(updated, role);
        try { window.dispatchEvent(new Event("pms_auth_updated")); } catch (e) { }
      }
      toast.success("Removed", { description: "Profile photo removed" });
    } catch (err: any) {
      toast.error("Remove Error", { description: err?.message || "Unable to remove" });
    }
  };

  useEffect(() => {
    const stored = auth.getUser();
    if (stored && stored.user && stored.role === "tpo") {
      const { email, ...rest } = stored.user;
      setProfile((p: any) => ({ ...p, ...rest, email: "" }));
    }
  }, []);

  const handleSaveRemote = async () => {
    try {
      // Validate phone
      if (profile.phone && !/^\d{10}$/.test(String(profile.phone).trim())) {
        toast.error('Invalid phone', { description: 'Phone number must be exactly 10 digits' });
        return;
      }

      const stored = auth.getUser();
      const role = stored?.role || "tpo";
      const path = roleToPath(role);

      const res = await fetch(`${API_BASE}/api/${path}/update`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: profile.email, ...profile }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "Update failed");

      const updated = data.tpo || data.user || data[role] || data;
      if (updated) {
        setProfile((p: any) => ({ ...p, ...updated }));
        auth.saveUser(updated, role);
        try { window.dispatchEvent(new Event('pms_auth_updated')); } catch (e) { }
      }

      toast.success("Profile Updated", { description: data?.message || "Your profile has been saved successfully." });
    } catch (err: any) {
      toast.error("Save Error", { description: err?.message || "Unable to save" });
    }
  };

  return (
    <TPODashboardLayout title="Identity Hub">
      <div className="max-w-5xl mx-auto space-y-8 animate-fade-in pb-10">
        {/* Premium Profile Header */}
        <div className="relative rounded-[2.5rem] overflow-hidden bg-card border border-border shadow-2xl">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-accent/5 to-background z-0" />
          <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-[100px] -mr-48 -mt-48 animate-pulse" />

          <div className="relative z-10 p-10 md:p-14">
            <div className="flex flex-col md:flex-row items-center gap-10">
              <div className="relative group">
                <div className="absolute -inset-1.5 bg-gradient-to-tr from-primary to-accent rounded-full blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200" />
                <div className="relative w-40 h-40 rounded-full overflow-hidden border-4 border-background shadow-2xl bg-muted ring-4 ring-primary/10">
                  {profile.profileData || previewUrl ? (
                    <img
                      src={previewUrl || getProfileImageSrc(profile) as string}
                      alt="Profile"
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-6xl font-black text-white">
                      {profile.name ? profile.name.charAt(0) : "T"}
                    </div>
                  )}

                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer" onClick={() => document.getElementById("profileFile")?.click()}>
                    <Plus className="text-white w-10 h-10" />
                  </div>
                </div>
              </div>

              <div className="flex-1 text-center md:text-left space-y-4">
                <div className="space-y-1">
                  <Badge className="bg-primary/20 text-primary border-primary/20 px-4 py-1 rounded-full font-black tracking-widest text-[10px] uppercase">Official TPO Profile</Badge>
                  <h2 className="text-5xl font-black text-foreground tracking-tighter">{profile.name || "TPO Officer"}</h2>
                </div>

                <div className="flex flex-wrap justify-center md:justify-start gap-4">
                  <div className="flex items-center gap-2 px-4 py-2 bg-muted/50 rounded-2xl border border-border/50">
                    <Briefcase className="w-4 h-4 text-primary" />
                    <span className="text-sm font-bold tracking-tight">{profile.designation || "Not Set"}</span>
                  </div>
                  <div className="flex items-center gap-2 px-4 py-2 bg-muted/50 rounded-2xl border border-border/50">
                    <Building2 className="w-4 h-4 text-accent" />
                    <span className="text-sm font-bold tracking-tight">{profile.department || "General TPO"}</span>
                  </div>
                </div>

                <div className="flex flex-wrap justify-center md:justify-start gap-3 pt-2">
                  <input id="profileFile" type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => document.getElementById("profileFile")?.click()}
                    className="rounded-xl font-bold h-10 border-primary/20 hover:bg-primary/5"
                  >
                    Change Photo
                  </Button>
                  {selectedFile && (
                    <Button
                      size="sm"
                      onClick={handleUpload}
                      disabled={uploading}
                      className="rounded-xl font-bold h-10 shadow-lg shadow-primary/25"
                    >
                      <Save className="w-4 h-4 mr-2" />
                      {uploading ? "Uploading..." : "Confirm Upload"}
                    </Button>
                  )}
                  {profile.profileData && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleRemove}
                      className="rounded-xl font-bold h-10 text-destructive hover:bg-destructive/5"
                    >
                      Remove
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Informational Core */}
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <Card className="rounded-[2rem] border-border shadow-xl overflow-hidden">
              <CardHeader className="p-8 border-b border-border/50 bg-muted/30">
                <CardTitle className="text-2xl font-black tracking-tight flex items-center gap-3">
                  <div className="p-2 bg-primary/10 rounded-xl">
                    <User className="text-primary w-6 h-6" />
                  </div>
                  Personal Dossier
                </CardTitle>
              </CardHeader>
              <CardContent className="p-8 space-y-8">
                <div className="grid md:grid-cols-2 gap-8">
                  <div className="space-y-3 group">
                    <Label htmlFor="name" className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Full Identity</Label>
                    <div className="relative">
                      <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                      <Input
                        id="name"
                        value={profile.name}
                        onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                        className="h-14 pl-12 rounded-2xl bg-muted/30 border-border/50 focus:bg-background transition-all font-bold text-base shadow-inner"
                        placeholder="Official Name"
                      />
                    </div>
                  </div>

                  <div className="space-y-3 group">
                    <Label htmlFor="email" className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Secure Email</Label>
                    <div className="relative">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                      <Input
                        id="email"
                        type="email"
                        value={profile.email}
                        onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                        className="h-14 pl-12 rounded-2xl bg-muted/30 border-border/50 font-bold text-base focus:bg-background transition-all"
                        placeholder="Secure Email"
                      />
                    </div>
                  </div>

                  <div className="space-y-3 group">
                    <Label htmlFor="phone" className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Contact Backbone</Label>
                    <div className="relative">
                      <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                      <Input
                        id="phone"
                        value={profile.phone}
                        onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                        className="h-14 pl-12 rounded-2xl bg-muted/30 border-border/50 focus:bg-background transition-all font-bold text-base shadow-inner"
                        placeholder="10-digit Mobile"
                      />
                    </div>
                  </div>

                  <div className="space-y-3 group">
                    <Label htmlFor="employeeId" className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">System Registry ID</Label>
                    <div className="relative">
                      <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                      <Input
                        id="employeeId"
                        value={profile.employeeId}
                        onChange={(e) => setProfile({ ...profile, employeeId: e.target.value })}
                        className="h-14 pl-12 rounded-2xl bg-muted/30 border-border/50 focus:bg-background transition-all font-bold text-base shadow-inner"
                        placeholder="EMP-XXXX"
                      />
                    </div>
                  </div>

                  <div className="space-y-3 group">
                    <Label htmlFor="department" className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Sector / Department</Label>
                    <div className="relative">
                      <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                      <Input
                        id="department"
                        value={profile.department}
                        onChange={(e) => setProfile({ ...profile, department: e.target.value })}
                        className="h-14 pl-12 rounded-2xl bg-muted/30 border-border/50 focus:bg-background transition-all font-bold text-base shadow-inner"
                        placeholder="e.g. Corporate Relations"
                      />
                    </div>
                  </div>

                  <div className="space-y-3 group">
                    <Label htmlFor="designation" className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Active Mandate</Label>
                    <div className="relative">
                      <Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                      <Input
                        id="designation"
                        value={profile.designation}
                        onChange={(e) => setProfile({ ...profile, designation: e.target.value })}
                        className="h-14 pl-12 rounded-2xl bg-muted/30 border-border/50 focus:bg-background transition-all font-bold text-base shadow-inner"
                        placeholder="e.g. Senior Placement Officer"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-6 border-t border-border/50">
                  <Button
                    onClick={handleSaveRemote}
                    className="h-14 w-full md:w-auto px-10 rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-primary/20 hover:shadow-primary/40 transition-all hover:scale-[1.02] active:scale-95"
                  >
                    <span className="flex items-center gap-2">
                      <Save size={16} />
                      Update TPO Credentials
                    </span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-8">
            <Card className="rounded-[2rem] border-border shadow-xl bg-gradient-to-br from-primary/5 to-transparent border-dashed">
              <CardContent className="p-8 space-y-6">
                <h3 className="text-xl font-black tracking-tight">Access Information</h3>
                <div className="space-y-4">
                  <div className="p-4 bg-background/50 rounded-2xl border border-border/50">
                    <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">Clearance Role</p>
                    <p className="font-extrabold text-primary">TPO EXECUTIVE</p>
                  </div>
                  <div className="p-4 bg-background/50 rounded-2xl border border-border/50">
                    <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">Last Sync Date</p>
                    <p className="font-extrabold text-foreground">{new Date().toLocaleDateString()}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="p-8 rounded-[2rem] border border-primary/20 bg-primary/5 space-y-4">
              <div className="w-12 h-12 bg-primary/20 rounded-xl flex items-center justify-center">
                <Shield className="text-primary w-6 h-6" />
              </div>
              <p className="font-bold text-foreground">Officer Privacy Note</p>
              <p className="text-sm text-muted-foreground font-medium leading-relaxed">
                Your profile information is visible to the Admin and departmental heads for verification purposes. Keep your contact details updated to ensure smooth communication with corporate partners.
              </p>
            </div>
          </div>
        </div>
      </div>
    </TPODashboardLayout>
  );
};

export default TPOProfile;