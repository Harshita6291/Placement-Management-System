import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { User, Mail, Phone, GraduationCap, Code, Save, IdCard, Loader2, Award, Briefcase, TrendingUp, RefreshCw, Zap } from "lucide-react";
import { useState, useEffect } from "react";
import auth from "@/lib/auth";
import API_BASE from '@/lib/api';
import { useToast } from "@/hooks/use-toast";
import { isEmailStrict } from '@/lib/validation';

const Profile = () => {
  const { toast } = useToast();
  const [profile, setProfile] = useState({
    name: "",
    email: "",
    phone: "",
    studentId: "",
    branch: "",
    course: "",
    year: "",
    cgpa: "",
    skills: "",
    github: "",
    linkedin: "",
    profileFileName: "",
    profileData: "",
  });

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const roleToPath = (r: string) => (r === "student" ? "students" : r === "faculty" ? "faculty" : r === "tpo" ? "tpo" : r === "admin" ? "admin" : "students");

  const getProfileImageSrc = (p: any) => {
    if (p?.profileData && p?.profileFileName) {
      const fn = p.profileFileName.toLowerCase();
      const mime = fn.endsWith('.png') ? 'image/png' : fn.endsWith('.jpg') || fn.endsWith('.jpeg') ? 'image/jpeg' : 'image/*';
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
      toast({ title: 'No File Selected', description: 'Please choose an image to upload', variant: 'destructive' });
      return;
    }

    try {
      setUploading(true);
      const stored = auth.getUser();
      const role = stored?.role || 'student';
      const path = roleToPath(role);

      const form = new FormData();
      form.append('file', selectedFile, selectedFile.name);

      const res = await fetch(`${API_BASE}/api/${path}/upload-profile`, {
        method: 'POST',
        headers: { 'x-user-email': profile.email },
        body: form,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || 'Upload failed');

      const updated = data.student || data.user || data[role] || data;
      if (updated) {
        setProfile((p) => ({ ...p, ...updated }));
        auth.saveUser(updated, role);
        try { window.dispatchEvent(new Event('pms_auth_updated')); } catch (e) { }
      }

      toast({ title: 'Upload Successful', description: data?.message || 'Profile photo uploaded' });
    } catch (err: any) {
      toast({ title: 'Upload Error', description: err?.message || 'Upload failed', variant: 'destructive' });
    } finally {
      setUploading(false);
      setSelectedFile(null);
      setPreviewUrl(null);
    }
  };

  const syncFromResume = async () => {
    if (!profile.email) return;
    try {
      setSyncing(true);
      const res = await fetch(`${API_BASE}/api/student-analysis/${encodeURIComponent(profile.email)}`);
      if (!res.ok) throw new Error("Failed to fetch latest analysis");

      const data = await res.json();
      if (data?.student) {
        setProfile(p => ({ ...p, ...data.student }));
        const stored = auth.getUser();
        if (stored) {
          auth.saveUser({ ...stored.user, ...data.student }, stored.role);
          try { window.dispatchEvent(new Event('pms_auth_updated')); } catch (e) { }
        }
        toast({
          title: "🔄 Sync Complete",
          description: "Your profile details have been refreshed from your latest resume analysis.",
        });
      }
    } catch (err: any) {
      toast({
        title: "Sync Failed",
        description: err.message,
        variant: "destructive"
      });
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    const loadProfile = () => {
      const stored = auth.getUser();
      if (stored && stored.user) {
        // If it's a student, check for resume data or analysis
        if (stored.role === 'student') {
          const hasResume = !!(stored.user.resume_text || stored.user.ats_metrics?.score || stored.user.last_analyzed || stored.user.resumeFileName);
          if (!hasResume) {
            setProfile({
              name: "",
              email: "",
              phone: "",
              studentId: "",
              branch: "",
              course: "",
              year: "",
              cgpa: "",
              skills: "",
              github: "",
              linkedin: "",
              profileFileName: "",
              profileData: "",
            });
            return;
          }
        }
        setProfile((p) => ({ ...p, ...stored.user }));
      }
    };
    loadProfile();

    // Listen for profile updates from resume analysis
    window.addEventListener('pms_auth_updated', loadProfile);
    window.addEventListener('pms_resume_updated', loadProfile);
    return () => {
      window.removeEventListener('pms_auth_updated', loadProfile);
      window.removeEventListener('pms_resume_updated', loadProfile);
    };
  }, []);

  const handleSave = async () => {
    try {
      if (!isEmailStrict(profile.email)) {
        toast({ title: 'Invalid email', description: 'Enter a valid email', variant: 'destructive' });
        return;
      }
      if (profile.phone && !/^\d{10}$/.test(String(profile.phone).trim())) {
        toast({ title: 'Invalid phone', description: 'Phone number must be exactly 10 digits', variant: 'destructive' });
        return;
      }

      const stored = auth.getUser();
      const role = stored?.role || "student";
      const path = roleToPath(role);

      const safe = { ...profile } as any;
      delete safe.profileData;
      delete safe.profileFileName;
      delete safe.resumeData;
      delete safe.resumeFileName;

      const res = await fetch(`${API_BASE}/api/${path}/update`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: profile.email, ...safe }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "Update failed");

      const updated = data.student || data.user || data[role] || data;
      if (updated) {
        setProfile((p) => ({ ...p, ...updated }));
        auth.saveUser(updated, role);
        try { window.dispatchEvent(new Event('pms_auth_updated')); } catch (e) { }
      }

      toast({ title: "Profile Updated", description: "Your profile has been saved successfully." });
    } catch (err: any) {
      toast({ title: "Save Error", description: err?.message || "Unable to save", variant: "destructive" });
    }
  };

  return (
    <DashboardLayout title="Student Profile">
      <div className="max-w-5xl mx-auto space-y-8 pb-12 animate-fade-in">
        {/* Hero Section */}
        <Card className="overflow-hidden border border-border/40 shadow-sm rounded-[2.5rem] bg-secondary/30 backdrop-blur-md">
          <div className="p-8 md:p-12">
            <div className="flex flex-col md:flex-row items-center gap-10">
              <div className="relative group">
                <div className="w-40 h-40 rounded-[2rem] overflow-hidden shadow-2xl border-4 border-white/50 p-1 bg-white/20 backdrop-blur-2xl transition-transform group-hover:scale-105 duration-300">
                  {profile.profileData ? (
                    <img src={getProfileImageSrc(profile) as string} alt="Profile" className="w-full h-full object-cover rounded-[1.7rem]" />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-primary to-accent text-white flex items-center justify-center text-5xl font-black rounded-[1.7rem]">
                      {profile.name ? profile.name.charAt(0) : 'S'}
                    </div>
                  )}
                </div>
                {uploading && (
                  <div className="absolute inset-0 bg-black/40 backdrop-blur-sm rounded-[2rem] flex items-center justify-center">
                    <Loader2 className="w-10 h-10 animate-spin text-white" />
                  </div>
                )}
                <div className="absolute -bottom-2 -right-2 flex gap-2">
                  <Button size="icon" variant="secondary" className="rounded-full shadow-lg h-10 w-10 border border-white/50" onClick={() => document.getElementById('profileFile')?.click()}>
                    <User size={18} />
                  </Button>
                </div>
                <input id="profileFile" type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
              </div>

              <div className="flex-1 text-center md:text-left space-y-4">
                <div className="inline-flex px-4 py-1 rounded-full bg-primary/20 text-primary border border-primary/20 text-[9px] font-black uppercase tracking-[0.2em]">Verified Student</div>
                <h2 className="text-4xl font-black tracking-tighter text-foreground">{profile.name || "Academic Profile"}</h2>
                <div className="flex flex-wrap justify-center md:justify-start gap-3 text-muted-foreground font-bold text-xs">
                  <span className="flex items-center gap-1.5 px-3 py-1.5 bg-background/50 rounded-xl border border-border/50">
                    <GraduationCap size={14} className="text-primary" /> {profile.course || "No Course"}
                  </span>
                  <span className="flex items-center gap-1.5 px-3 py-1.5 bg-background/50 rounded-xl border border-border/50">
                    <Briefcase size={14} className="text-warning" /> {profile.branch || "General Branch"}
                  </span>
                  <span className="flex items-center gap-1.5 px-3 py-1.5 bg-background/50 rounded-xl border border-border/50 font-black text-primary">
                    <TrendingUp size={14} /> {profile.year || "Year N/A"}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <Button variant="outline" className="h-12 px-8 rounded-2xl border-white/20 bg-white/10 backdrop-blur-sm hover:bg-white/20 transition-all font-black text-[10px] uppercase tracking-widest text-foreground shadow-sm" onClick={syncFromResume} disabled={syncing}>
                  {syncing ? <Loader2 size={16} className="animate-spin mr-2" /> : <RefreshCw size={16} className="mr-2" />}
                  Sync from Resume
                </Button>
                {selectedFile && (
                  <Button className="h-12 px-8 rounded-2xl bg-primary hover:bg-primary/90 shadow-xl transition-all font-black text-[10px] uppercase tracking-widest" onClick={handleUpload} disabled={uploading}>
                    Confirm Photo
                  </Button>
                )}
              </div>
            </div>
          </div>
        </Card>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Identity Info */}
          <div className="lg:col-span-2 space-y-8">
            <Card className="premium-border shadow-xl rounded-[2.5rem] bg-white/40 dark:bg-black/40 backdrop-blur-xl">
              <CardHeader className="p-8 border-b border-border/10">
                <CardTitle className="text-xl font-black tracking-tight flex items-center gap-3">
                  <IdCard className="text-primary" size={24} />
                  Primary Identity Matrix
                </CardTitle>
              </CardHeader>
              <CardContent className="p-8 space-y-8">
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label className="text-sm font-black uppercase tracking-[0.2em] opacity-70 px-1">Full Name</Label>
                    <Input value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} className="h-14 rounded-xl bg-secondary/20 border-border/20 font-bold px-4 text-lg" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-black uppercase tracking-[0.2em] opacity-70 px-1">University Email</Label>
                    <Input value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} className="h-14 rounded-xl bg-secondary/20 border-border/20 font-bold px-4 text-lg" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-black uppercase tracking-[0.2em] opacity-70 px-1">Mobile Link</Label>
                    <Input value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} className="h-14 rounded-xl bg-secondary/20 border-border/20 font-bold px-4 text-lg" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-black uppercase tracking-[0.2em] opacity-70 px-1">System Enrollment ID</Label>
                    <Input value={profile.studentId} onChange={(e) => setProfile({ ...profile, studentId: e.target.value })} className="h-14 rounded-xl bg-secondary/20 border-border/20 font-bold px-4 text-lg" />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-black uppercase tracking-[0.2em] opacity-70 px-1">Social Architecture (GitHub/LinkedIn)</Label>
                  <div className="grid md:grid-cols-2 gap-4">
                    <Input placeholder="GitHub URL" value={profile.github} onChange={(e) => setProfile({ ...profile, github: e.target.value })} className="h-14 rounded-xl bg-secondary/20 border-border/20 font-bold px-4 text-lg" />
                    <Input placeholder="LinkedIn URL" value={profile.linkedin} onChange={(e) => setProfile({ ...profile, linkedin: e.target.value })} className="h-14 rounded-xl bg-secondary/20 border-border/20 font-bold px-4 text-lg" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="premium-border shadow-xl rounded-[2.5rem] bg-white/40 dark:bg-black/40 backdrop-blur-xl">
              <CardHeader className="p-8 border-b border-border/10">
                <CardTitle className="text-xl font-black tracking-tight flex items-center gap-3">
                  <TrendingUp className="text-accent" size={24} />
                  Academic Vectors
                </CardTitle>
              </CardHeader>
              <CardContent className="p-8 space-y-8">
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div className="space-y-2">
                    <Label className="text-sm font-black uppercase tracking-[0.2em] opacity-70 px-1">CGPA (Current)</Label>
                    <Input type="number" step="0.01" min="0" max="10" value={profile.cgpa} onChange={(e) => {
                      const val = e.target.value;
                      if (val === "") { setProfile({ ...profile, cgpa: "" }); return; }
                      const num = parseFloat(val);
                      if (!isNaN(num) && num >= 0 && num <= 10) { setProfile({ ...profile, cgpa: val }); }
                      else if (!isNaN(num) && num > 10) { setProfile({ ...profile, cgpa: "10" }); }
                      else if (!isNaN(num) && num < 0) { setProfile({ ...profile, cgpa: "0" }); }
                    }} className="h-14 rounded-xl bg-secondary/20 border-border/20 font-bold px-4 text-lg" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-black uppercase tracking-[0.2em] opacity-70 px-1">Current Academic Year</Label>
                    <select value={profile.year} onChange={(e) => setProfile({ ...profile, year: e.target.value })} className="w-full h-14 px-4 rounded-xl bg-secondary/20 border-border/20 font-bold text-lg">
                      <option value="">Select Year</option>
                      <option value="1">1st Year</option>
                      <option value="2">2nd Year</option>
                      <option value="3">3rd Year</option>
                      <option value="4">4th Year</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-black uppercase tracking-[0.2em] opacity-70 px-1">Degree Path</Label>
                    <select value={profile.course} onChange={(e) => setProfile({ ...profile, course: e.target.value })} className="w-full h-14 px-4 rounded-xl bg-secondary/20 border-border/20 font-bold text-lg">
                      <option value="">Select Course</option>
                      <option value="BTECH">B.Tech</option>
                      <option value="MTECH">M.Tech</option>
                      <option value="BCA">BCA</option>
                      <option value="MCA">MCA</option>
                      <option value="BSC">B.Sc</option>
                      <option value="BA">B.A</option>
                    </select>
                  </div>
                  <div className="space-y-2 lg:col-span-3">
                    <Label className="text-sm font-black uppercase tracking-[0.2em] opacity-70 px-1">Academic Stream / Branch</Label>
                    <Input value={profile.branch} onChange={(e) => setProfile({ ...profile, branch: e.target.value })} className="h-14 rounded-xl bg-secondary/20 border-border/20 font-bold px-4 text-lg" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Side Panels */}
          <div className="space-y-8">
            <Card className="premium-border shadow-xl rounded-[2.5rem] bg-primary text-white overflow-hidden group">
              <CardHeader className="p-8 pb-4">
                <CardTitle className="text-sm font-black uppercase tracking-[0.2em] flex items-center gap-2">
                  <Award size={18} /> Skill Matrix
                </CardTitle>
              </CardHeader>
              <CardContent className="p-8 pt-0 space-y-6">
                <textarea
                  value={profile.skills}
                  onChange={(e) => setProfile({ ...profile, skills: e.target.value })}
                  placeholder="Python, React, Machine Learning..."
                  className="w-full min-h-[120px] bg-white/10 border-white/20 rounded-2xl p-4 text-sm font-bold placeholder:text-white/40 focus:bg-white/20 transition-all outline-none"
                />
                <p className="text-[9px] font-black uppercase tracking-wider opacity-60">Separate skills with commas for optimal AI detection.</p>
              </CardContent>
            </Card>

            <Card className="premium-border shadow-xl rounded-[2.5rem] bg-navy text-white overflow-hidden">
              <CardHeader className="p-8 pb-4">
                <CardTitle className="text-sm font-black uppercase tracking-[0.2em] flex items-center gap-2">
                  <Zap size={18} className="text-accent" /> Save Profile
                </CardTitle>
              </CardHeader>
              <CardContent className="p-8 pt-0 space-y-6">
                <p className="text-sm font-medium opacity-60">Ensure all your identity and academic vectors are correct before saving to the central database.</p>
                <div className="pt-4 border-t border-white/10">
                  <Button onClick={handleSave} className="w-full h-16 rounded-2xl bg-accent text-navy hover:bg-accent/90 font-black uppercase tracking-widest text-sm group">
                    <Save size={20} className="mr-2 group-hover:rotate-12 transition-transform" /> Commit Changes
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Profile;
