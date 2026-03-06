import FacultyDashboardLayout from "@/components/FacultyDashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { User, Mail, Phone, BookOpen, Building2, Save, Loader2, Award, Shield, Camera, X, Sparkles } from "lucide-react";
import API_BASE from '@/lib/api';
import { useState, useEffect } from "react";
import auth from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";

const FacultyProfile = () => {
  const { toast } = useToast();
  const [profile, setProfile] = useState<any>({
    name: "",
    email: "",
    phone: "",
    department: "",
    designation: "",
    employeeId: "",
    specialization: "",
    profileFileName: "",
    profileData: "",
  });

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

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
      toast({ title: "No File Selected", description: "Please choose an image to upload", variant: "destructive" });
      return;
    }

    try {
      setUploading(true);
      const stored = auth.getUser();
      const role = stored?.role || "faculty";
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
        try {
          window.dispatchEvent(new Event("pms_auth_updated"));
        } catch (e) { }
      }

      toast({ title: "Upload Successful", description: data?.message || "Profile photo uploaded" });
    } catch (err: any) {
      toast({ title: "Upload Error", description: err?.message || "Upload failed", variant: "destructive" });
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
      const role = stored?.role || "faculty";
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
      toast({ title: "Removed", description: "Profile photo removed" });
    } catch (err: any) {
      toast({ title: "Remove Error", description: err?.message || "Unable to remove", variant: "destructive" });
    }
  };

  useEffect(() => {
    const loadProfile = () => {
      const stored = auth.getUser();
      if (stored && stored.user && stored.role === "faculty") {
        const { email, ...rest } = stored.user;
        setProfile((p: any) => ({ ...p, ...rest, email: "" }));
      }
    };
    loadProfile();
    window.addEventListener('pms_auth_updated', loadProfile);
    return () => window.removeEventListener('pms_auth_updated', loadProfile);
  }, []);

  const handleSaveRemote = async () => {
    try {
      setSaving(true);
      // Validate phone
      if (profile.phone && !/^\d{10}$/.test(String(profile.phone).trim())) {
        toast({ title: 'Invalid phone', description: 'Phone number must be exactly 10 digits', variant: 'destructive' });
        setSaving(false);
        return;
      }

      const stored = auth.getUser();
      const role = stored?.role || "faculty";
      const path = roleToPath(role);

      const safe = { ...profile };
      delete safe.profileData;
      delete safe.profileFileName;

      const res = await fetch(`${API_BASE}/api/${path}/update`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: profile.email, ...safe }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "Update failed");

      const updated = data.faculty || data.user || data[role] || data;
      if (updated) {
        setProfile((p: any) => ({ ...p, ...updated }));
        auth.saveUser(updated, role);
        try { window.dispatchEvent(new Event('pms_auth_updated')); } catch (e) { }
      }

      toast({ title: "Profile Updated", description: data?.message || "Your profile has been saved successfully." });
    } catch (err: any) {
      toast({ title: "Save Error", description: err?.message || "Unable to save", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const profileFields = [
    { id: "name", label: "Full Name", icon: User, placeholder: "Professor Name", type: "text" },
    { id: "email", label: "Email", icon: Mail, placeholder: "faculty@university.edu", type: "email", readOnly: false },
    { id: "phone", label: "Phone", icon: Phone, placeholder: "9876543210", type: "text" },
    { id: "employeeId", label: "Employee ID", icon: Shield, placeholder: "EMP-001", type: "text" },
    { id: "department", label: "Department", icon: Building2, placeholder: "Computer Science", type: "text" },
    { id: "designation", label: "Designation", icon: Award, placeholder: "Assistant Professor", type: "text" },
  ];

  return (
    <FacultyDashboardLayout title="My Profile">
      <div className="max-w-4xl mx-auto space-y-8 pb-12">
        {/* Profile Header — Premium Style */}
        <Card className="overflow-hidden border border-border/40 shadow-sm rounded-[2rem] relative group bg-secondary/50">
          <div className="relative z-10 p-12">
            <div className="flex flex-col md:flex-row items-center gap-12">
              {/* Avatar */}
              <div className="relative">
                <div className="w-48 h-48 rounded-[2rem] overflow-hidden shadow-xl flex-shrink-0 border-4 border-white/20 p-1 bg-white/20 backdrop-blur-2xl">
                  {(previewUrl || profile.profileData) ? (
                    <img
                      src={(previewUrl || getProfileImageSrc(profile)) as string}
                      alt="Profile"
                      className="w-full h-full object-cover rounded-[1.5rem]"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-primary via-violet-500 to-indigo-600 text-white flex items-center justify-center text-6xl font-bold rounded-[1.5rem]">
                      {profile.name ? profile.name.charAt(0) : 'F'}
                    </div>
                  )}
                </div>
                {uploading && (
                  <div className="absolute inset-0 bg-black/60 backdrop-blur-sm rounded-[2rem] flex items-center justify-center">
                    <Loader2 className="w-12 h-12 animate-spin text-white" />
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="flex-1 text-center md:text-left space-y-3">
                <div className="inline-flex px-4 py-1.5 rounded-full bg-primary/10 text-primary border border-primary/20 text-[10px] font-bold uppercase tracking-widest">
                  Faculty Profile
                </div>
                <h2 className="text-3xl font-bold tracking-tight text-foreground leading-tight">{profile.name || "Faculty Member"}</h2>
                <p className="text-muted-foreground font-medium">
                  {profile.designation && <span>{profile.designation}</span>}
                  {profile.designation && profile.department && <span> — </span>}
                  {profile.department && <span>{profile.department}</span>}
                </p>
                {profile.employeeId && (
                  <p className="text-xs text-muted-foreground">ID: {profile.employeeId}</p>
                )}

                {/* Photo controls */}
                <div className="flex flex-wrap gap-3 pt-4 justify-center md:justify-start">
                  <label>
                    <input id="profileFile" type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                    <Button size="sm" variant="outline" onClick={() => document.getElementById("profileFile")?.click()} className="gap-2 rounded-xl">
                      <Camera size={14} /> {profile.profileData ? "Change Photo" : "Upload Photo"}
                    </Button>
                  </label>
                  {selectedFile && (
                    <Button size="sm" onClick={handleUpload} disabled={uploading} className="gap-2 rounded-xl">
                      {uploading ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                      {uploading ? "Uploading..." : "Save Photo"}
                    </Button>
                  )}
                  {profile.profileData && !selectedFile && (
                    <Button size="sm" variant="ghost" onClick={handleRemove} className="gap-2 rounded-xl text-destructive hover:text-destructive">
                      <X size={14} /> Remove
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Profile Form — Premium Style */}
        <Card className="border border-border/40 shadow-sm rounded-[2rem] overflow-hidden">
          <CardHeader className="bg-white/30 backdrop-blur-sm border-b border-white/20 p-8">
            <CardTitle className="flex items-center gap-3 text-xl font-black tracking-tight">
              <div className="p-2 bg-primary/10 rounded-xl text-primary">
                <User size={20} />
              </div>
              Personal Information
            </CardTitle>
          </CardHeader>
          <CardContent className="p-8 space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              {profileFields.map((field) => (
                <div key={field.id} className="space-y-2">
                  <Label htmlFor={field.id} className="flex items-center gap-2 text-sm font-bold text-foreground">
                    <field.icon size={14} className="text-primary" /> {field.label}
                  </Label>
                  <Input
                    id={field.id}
                    type={field.type}
                    placeholder={field.placeholder}
                    value={(profile as any)[field.id] || ""}
                    onChange={(e) => setProfile({ ...profile, [field.id]: e.target.value })}
                    readOnly={field.readOnly}
                    className={`rounded-xl h-12 border-border/50 bg-white/50 focus:bg-white transition-colors ${field.readOnly ? 'opacity-60 cursor-not-allowed' : ''}`}
                  />
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <Label htmlFor="specialization" className="flex items-center gap-2 text-sm font-bold text-foreground">
                <Sparkles size={14} className="text-primary" /> Specialization (comma separated)
              </Label>
              <Input
                id="specialization"
                placeholder="Machine Learning, Data Science, NLP"
                value={profile.specialization || ""}
                onChange={(e) => setProfile({ ...profile, specialization: e.target.value })}
                className="rounded-xl h-12 border-border/50 bg-white/50 focus:bg-white transition-colors"
              />
            </div>

            {/* Specialization tags display */}
            {profile.specialization && (
              <div className="flex flex-wrap gap-2">
                {profile.specialization.split(',').map((s: string, i: number) => s.trim()).filter(Boolean).map((s: string, i: number) => (
                  <span key={i} className="px-3 py-1.5 bg-primary/10 text-primary text-xs font-bold rounded-full border border-primary/20">
                    {s}
                  </span>
                ))}
              </div>
            )}

            <div className="flex justify-end pt-4">
              <Button onClick={handleSaveRemote} disabled={saving} className="gap-2 rounded-xl px-8 h-12 font-bold text-sm">
                {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                {saving ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Quick Stats Card */}
        <Card className="border border-border/40 shadow-sm rounded-[2rem] overflow-hidden">
          <CardContent className="p-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {[
                { label: "Department", value: profile.department || "—", icon: Building2, color: "primary" },
                { label: "Designation", value: profile.designation || "—", icon: Award, color: "emerald-500" },
                { label: "Employee ID", value: profile.employeeId || "—", icon: Shield, color: "amber-500" },
                { label: "Specializations", value: profile.specialization ? profile.specialization.split(',').filter((s: string) => s.trim()).length : 0, icon: BookOpen, color: "violet-500" },
              ].map((stat, i) => (
                <div key={i} className="text-center space-y-2 p-4 bg-white/40 rounded-2xl border border-white/50">
                  <stat.icon size={24} className={`text-${stat.color} mx-auto`} />
                  <p className="text-lg font-black text-foreground truncate">{stat.value}</p>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{stat.label}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </FacultyDashboardLayout>
  );
};

export default FacultyProfile;