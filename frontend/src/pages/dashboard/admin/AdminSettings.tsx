import { useState, useEffect } from "react";
import AdminDashboardLayout from "@/components/AdminDashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Settings,
  Bell,
  Shield,
  Database,
  Mail,
  Globe,
  Palette,
  Save,
  RefreshCw,
  Server,
  Zap,
  Upload,
  Moon,
  Sun
} from "lucide-react";
import API_BASE from "@/lib/api";
import { toast } from "sonner";

const AdminSettings = () => {
  // Config States
  const [theme, setTheme] = useState("light");
  const [institutionName, setInstitutionName] = useState("PMS");
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [twoFactorAuth, setTwoFactorAuth] = useState(false);
  const [sessionTimeout, setSessionTimeout] = useState(30);
  const [passwordPolicy, setPasswordPolicy] = useState("strong");
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);
  const [autoBackup, setAutoBackup] = useState(true);
  const [smtpHost, setSmtpHost] = useState("smtp.gmail.com");
  const [smtpPort, setSmtpPort] = useState("587");
  const [smtpEncryption, setSmtpEncryption] = useState("tls");
  const [smtpSender, setSmtpSender] = useState("noreply@banasthali.ac.in");

  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [verifyingEmail, setVerifyingEmail] = useState(false);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/admin/config`);
        if (res.ok) {
          const { config } = await res.json();
          if (config) {
            const savedTheme = config.theme || "light";
            setTheme(savedTheme);
            setInstitutionName(config.institutionName || "PMS");
            setMaintenanceMode(!!config.maintenanceMode);
            setTwoFactorAuth(!!config.twoFactorAuth);
            setSessionTimeout(config.sessionTimeout || 30);
            setPasswordPolicy(config.passwordPolicy || "strong");
            setEmailNotifications(config.emailNotifications !== false);
            setPushNotifications(config.pushNotifications !== false);
            setAutoBackup(config.autoBackup !== false);
            setSmtpHost(config.smtpHost || "smtp.gmail.com");
            setSmtpPort(config.smtpPort || "587");
            setSmtpEncryption(config.smtpEncryption || "tls");
            setSmtpSender(config.smtpSender || "noreply@banasthali.ac.in");
            if (config.logoData) {
              setLogoPreview(`data:image/*;base64,${config.logoData}`);
            }
            localStorage.setItem('pms_theme', savedTheme);
            window.dispatchEvent(new Event('pms_config_updated'));
          }
        }
      } catch (e) {
        console.error("Failed to fetch config", e);
      }
    };
    fetchConfig();
  }, []);

  const handleSaveAll = async (updates: any) => {
    setSavingSettings(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/config`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (res.ok) {
        toast.success("Settings saved and synced to database");
        if (updates.theme) {
          localStorage.setItem('pms_theme', updates.theme);
        }
        window.dispatchEvent(new Event('pms_config_updated'));
      } else {
        throw new Error("Failed to save");
      }
    } catch (e) {
      toast.error("Failed to save settings");
    } finally {
      setSavingSettings(false);
    }
  };

  const verifyEmailConnection = async () => {
    setVerifyingEmail(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/config/verify-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ smtpHost, smtpPort, smtpEncryption, smtpSender }),
      });
      if (res.ok) {
        toast.success("SMTP Relay connection established and verified");
      } else {
        toast.error("SMTP Verification failed");
      }
    } catch (e) {
      toast.error("Could not reach verification endpoint");
    } finally {
      setVerifyingEmail(false);
    }
  };

  const handleOptimize = async () => {
    setIsOptimizing(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/database/optimize`, { method: "POST" });
      if (res.ok) toast.success("Database indices optimized successfully");
    } catch (e) {
      toast.error("Optimization protocol failed");
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleSync = async () => {
    setIsSyncing(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/database/sync`, { method: "POST" });
      if (res.ok) toast.success("Backup synchronization complete");
    } catch (e) {
      toast.error("Sync protocol failed");
    } finally {
      setIsSyncing(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch(`${API_BASE}/api/admin/config/logo`, {
        method: "POST",
        body: formData,
      });
      if (res.ok) {
        const { config } = await res.json();
        setLogoPreview(`data:image/*;base64,${config.logoData}`);
        toast.success("Logo updated successfully");
        window.dispatchEvent(new Event('pms_config_updated'));
      }
    } catch (e) {
      toast.error("Logo upload failed");
    }
  };

  return (
    <AdminDashboardLayout title="System Settings">
      <div className="space-y-6">
        <Tabs defaultValue="appearance">
          <TabsList className="flex-wrap bg-muted/50 p-1 rounded-xl">
            <TabsTrigger value="general" className="rounded-lg">General</TabsTrigger>
            <TabsTrigger value="security" className="rounded-lg">Security</TabsTrigger>
            <TabsTrigger value="notifications" className="rounded-lg">Notifications</TabsTrigger>
            <TabsTrigger value="database" className="rounded-lg">Database</TabsTrigger>
            <TabsTrigger value="email" className="rounded-lg">Email</TabsTrigger>
            <TabsTrigger value="appearance" className="rounded-lg">Appearance</TabsTrigger>
          </TabsList>

          <TabsContent value="general" className="mt-6 space-y-6">
            <Card className="border-border/50 shadow-sm rounded-[2rem] overflow-hidden">
              <CardHeader className="p-8 pb-4">
                <CardTitle className="flex items-center gap-2 text-2xl font-black">
                  <Globe className="w-6 h-6 text-primary" />
                  General Settings
                </CardTitle>
                <CardDescription className="text-sm font-bold uppercase tracking-widest opacity-60">Configure basic system settings</CardDescription>
              </CardHeader>
              <CardContent className="p-8 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label className="text-xs font-black uppercase tracking-widest opacity-60">Institution Name</Label>
                    <Input value={institutionName} onChange={(e) => setInstitutionName(e.target.value)} className="h-12 rounded-xl" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs font-black uppercase tracking-widest opacity-60">Institution Code</Label>
                    <Input defaultValue="BVPH2024" className="h-12 rounded-xl" />
                  </div>
                </div>
                <div className="flex items-center justify-between p-6 bg-muted/30 rounded-[1.5rem] border border-border/50">
                  <div>
                    <p className="font-bold text-lg">Maintenance Mode</p>
                    <p className="text-sm text-muted-foreground font-medium opacity-60">Disable access for non-admin users</p>
                  </div>
                  <Switch checked={maintenanceMode} onCheckedChange={setMaintenanceMode} />
                </div>
                <Button
                  className="h-12 px-8 rounded-xl font-black uppercase tracking-widest"
                  onClick={() => handleSaveAll({ institutionName, maintenanceMode })}
                  disabled={savingSettings}
                >
                  <Save className="w-4 h-4 mr-2" />
                  {savingSettings ? "Saving..." : "Save General Changes"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="security" className="mt-6 space-y-6">
            <Card className="border-border/50 shadow-sm rounded-[2rem] overflow-hidden">
              <CardHeader className="p-8 pb-4">
                <CardTitle className="flex items-center gap-2 text-2xl font-black">
                  <Shield className="w-6 h-6 text-primary" />
                  Security Protocols
                </CardTitle>
                <CardDescription className="text-sm font-bold uppercase tracking-widest opacity-60">Manage system access and encryption</CardDescription>
              </CardHeader>
              <CardContent className="p-8 space-y-6">
                <div className="flex items-center justify-between p-6 bg-muted/30 rounded-[1.5rem] border border-border/50">
                  <div>
                    <p className="font-bold text-lg">Two-Factor Authentication</p>
                    <p className="text-sm text-muted-foreground font-medium opacity-60">Add an extra layer of security to admin accounts</p>
                  </div>
                  <Switch checked={twoFactorAuth} onCheckedChange={setTwoFactorAuth} />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label className="text-xs font-black uppercase tracking-widest opacity-60">Session Timeout (Minutes)</Label>
                    <Input value={sessionTimeout} onChange={(e) => setSessionTimeout(parseInt(e.target.value))} type="number" className="h-12 rounded-xl" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs font-black uppercase tracking-widest opacity-60">Password Policy</Label>
                    <Select value={passwordPolicy} onValueChange={setPasswordPolicy}>
                      <SelectTrigger className="h-12 rounded-xl">
                        <SelectValue placeholder="Select Policy" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="strong">High Encryption (Min 12 chars)</SelectItem>
                        <SelectItem value="medium">Standard Security (Min 8 chars)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <Button
                  className="h-12 px-8 rounded-xl font-black uppercase tracking-widest"
                  onClick={() => handleSaveAll({ twoFactorAuth, sessionTimeout, passwordPolicy })}
                  disabled={savingSettings}
                >
                  <Zap className="w-4 h-4 mr-2" />
                  {savingSettings ? "Updating..." : "Update Security Grid"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="notifications" className="mt-6 space-y-6">
            <Card className="border-border/50 shadow-sm rounded-[2rem] overflow-hidden">
              <CardHeader className="p-8 pb-4">
                <CardTitle className="flex items-center gap-2 text-2xl font-black">
                  <Bell className="w-6 h-6 text-primary" />
                  Communication Hub
                </CardTitle>
                <CardDescription className="text-sm font-bold uppercase tracking-widest opacity-60">Configure how the system reaches out</CardDescription>
              </CardHeader>
              <CardContent className="p-8 space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 hover:bg-muted/20 rounded-xl transition-colors">
                    <div>
                      <p className="font-bold">Email Alerts</p>
                      <p className="text-xs text-muted-foreground">Critical system events and audit logs</p>
                    </div>
                    <Switch checked={emailNotifications} onCheckedChange={setEmailNotifications} />
                  </div>
                  <div className="flex items-center justify-between p-4 hover:bg-muted/20 rounded-xl transition-colors">
                    <div>
                      <p className="font-bold">Push Notifications</p>
                      <p className="text-xs text-muted-foreground">Real-time operative status updates</p>
                    </div>
                    <Switch checked={pushNotifications} onCheckedChange={setPushNotifications} />
                  </div>
                </div>
                <Button
                  className="h-12 px-8 rounded-xl font-black uppercase tracking-widest"
                  onClick={() => handleSaveAll({ emailNotifications, pushNotifications })}
                  disabled={savingSettings}
                >
                  <Save className="w-4 h-4 mr-2" />
                  {savingSettings ? "Syncing..." : "Save Comms Preferences"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="database" className="mt-6 space-y-6">
            <Card className="border-border/50 shadow-sm rounded-[2rem] overflow-hidden">
              <CardHeader className="p-8 pb-4">
                <CardTitle className="flex items-center gap-2 text-2xl font-black">
                  <Database className="w-6 h-6 text-primary" />
                  Data Repository Control
                </CardTitle>
                <CardDescription className="text-sm font-bold uppercase tracking-widest opacity-60">Manage your institutional data assets</CardDescription>
              </CardHeader>
              <CardContent className="p-8 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card className="p-6 bg-muted/20 border-border/50 rounded-2xl">
                    <div className="flex items-center gap-4 mb-4">
                      <div className="p-3 bg-amber-500/10 rounded-xl text-amber-500">
                        <Server className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="font-black text-xs uppercase tracking-widest">Main Cluster</p>
                        <p className="text-sm font-bold text-emerald-500">Connected & Operational</p>
                      </div>
                    </div>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase mb-4">Storage: 4.2 GB / 10 GB</p>
                    <Button
                      variant="outline"
                      className="w-full h-10 rounded-xl text-[10px] font-black uppercase tracking-widest"
                      onClick={handleOptimize}
                      disabled={isOptimizing}
                    >
                      {isOptimizing ? "Optimizing..." : "Optimize Indices"}
                    </Button>
                  </Card>
                  <Card className="p-6 bg-muted/20 border-border/50 rounded-2xl">
                    <div className="flex items-center gap-4 mb-4">
                      <div className="p-3 bg-primary/10 rounded-xl text-primary">
                        <RefreshCw className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="font-black text-xs uppercase tracking-widest">Backup Sync</p>
                        <p className="text-sm font-bold opacity-60">Real-time status tracking</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between mb-4">
                      <p className="text-[10px] font-bold text-muted-foreground uppercase">Auto-Backups</p>
                      <Switch
                        checked={autoBackup}
                        onCheckedChange={(checked) => {
                          setAutoBackup(checked);
                          handleSaveAll({ autoBackup: checked });
                        }}
                      />
                    </div>
                    <Button
                      className="w-full h-10 rounded-xl text-[10px] font-black uppercase tracking-widest"
                      onClick={handleSync}
                      disabled={isSyncing}
                    >
                      {isSyncing ? "Syncing..." : "Sync Now"}
                    </Button>
                  </Card>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="email" className="mt-6 space-y-6">
            <Card className="border-border/50 shadow-sm rounded-[2rem] overflow-hidden">
              <CardHeader className="p-8 pb-4">
                <CardTitle className="flex items-center gap-2 text-2xl font-black">
                  <Mail className="w-6 h-6 text-primary" />
                  SMTP Relay Configuration
                </CardTitle>
                <CardDescription className="text-sm font-bold uppercase tracking-widest opacity-60">Configure outward system communications</CardDescription>
              </CardHeader>
              <CardContent className="p-8 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label className="text-xs font-black uppercase tracking-widest opacity-60">SMTP Host</Label>
                    <Input value={smtpHost} onChange={(e) => setSmtpHost(e.target.value)} className="h-12 rounded-xl" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs font-black uppercase tracking-widest opacity-60">SMTP Port</Label>
                    <Input value={smtpPort} onChange={(e) => setSmtpPort(e.target.value)} className="h-12 rounded-xl" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs font-black uppercase tracking-widest opacity-60">Encryption</Label>
                    <Select value={smtpEncryption} onValueChange={setSmtpEncryption}>
                      <SelectTrigger className="h-12 rounded-xl">
                        <SelectValue placeholder="Encryption" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="tls">TLS (Recommended)</SelectItem>
                        <SelectItem value="ssl">SSL</SelectItem>
                        <SelectItem value="none">None</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs font-black uppercase tracking-widest opacity-60">Sender Address</Label>
                    <Input value={smtpSender} onChange={(e) => setSmtpSender(e.target.value)} className="h-12 rounded-xl" />
                  </div>
                </div>
                <div className="flex gap-4">
                  <Button
                    variant="outline"
                    className="h-12 px-8 rounded-xl font-black uppercase tracking-widest"
                    onClick={verifyEmailConnection}
                    disabled={verifyingEmail}
                  >
                    {verifyingEmail ? "Verifying..." : "Verify Connection"}
                  </Button>
                  <Button
                    className="h-12 px-8 rounded-xl font-black uppercase tracking-widest"
                    onClick={() => handleSaveAll({ smtpHost, smtpPort, smtpEncryption, smtpSender })}
                    disabled={savingSettings}
                  >
                    {savingSettings ? "Saving..." : "Lock Email Settings"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="appearance" className="mt-6 space-y-6">
            <Card className="border-border/50 shadow-xl rounded-[2.5rem] overflow-hidden">
              <CardHeader className="p-10 pb-6 bg-gradient-to-br from-primary/5 via-transparent to-transparent">
                <div className="flex items-center justify-between">
                  <div className="space-y-2">
                    <CardTitle className="flex items-center gap-3 text-3xl font-black tracking-tight">
                      <div className="p-3 bg-primary/10 rounded-2xl text-primary">
                        <Palette className="w-8 h-8" />
                      </div>
                      Appearance Settings
                    </CardTitle>
                    <CardDescription className="text-sm font-bold uppercase tracking-[0.2em] opacity-50">Customize the visual identity of the PMS core</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-10 pt-0 space-y-10">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <div className="space-y-4">
                    <Label className="text-sm font-black uppercase tracking-widest opacity-40">System Theme</Label>
                    <div className="grid grid-cols-2 gap-4">
                      <button
                        onClick={() => setTheme("light")}
                        className={`p-6 rounded-[2rem] border-2 transition-all flex flex-col items-center gap-3 ${theme === 'light' ? 'border-primary bg-primary/5' : 'border-border/50 hover:border-border'}`}
                      >
                        <Sun className={`w-8 h-8 ${theme === 'light' ? 'text-primary' : 'text-muted-foreground'}`} />
                        <span className="font-black uppercase tracking-widest text-xs">Light Mode</span>
                      </button>
                      <button
                        onClick={() => setTheme("dark")}
                        className={`p-6 rounded-[2rem] border-2 transition-all flex flex-col items-center gap-3 ${theme === 'dark' ? 'border-primary bg-primary/5' : 'border-border/50 hover:border-border'}`}
                      >
                        <Moon className={`w-8 h-8 ${theme === 'dark' ? 'text-primary' : 'text-muted-foreground'}`} />
                        <span className="font-black uppercase tracking-widest text-xs">Dark Mode</span>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <Label className="text-sm font-black uppercase tracking-widest opacity-40">Dynamic Logo</Label>
                    <div className="flex flex-col items-center gap-6 p-8 bg-muted/20 rounded-[2.5rem] border border-dashed border-border/50 relative group">
                      <div className="w-24 h-24 bg-card rounded-[2rem] shadow-xl flex items-center justify-center overflow-hidden border border-border/20">
                        {logoPreview ? (
                          <img src={logoPreview} alt="Logo Preview" className="w-full h-full object-contain p-2" />
                        ) : (
                          <Settings className="w-10 h-10 text-muted-foreground/30" />
                        )}
                      </div>
                      <div className="flex flex-col items-center gap-2">
                        <Button
                          variant="outline"
                          className="rounded-full px-6 font-black uppercase tracking-widest text-[10px] h-10 border-primary/20 text-primary hover:bg-primary/10 transition-all"
                          onClick={() => document.getElementById("logo-upload")?.click()}
                        >
                          <Upload className="w-3 h-3 mr-2" />
                          Update Brand Identity
                        </Button>
                        <input id="logo-upload" type="file" className="hidden" accept="image/*" onChange={handleLogoUpload} />
                        <p className="text-[10px] font-bold text-muted-foreground/50 uppercase">PNG, SVG or JPG (Max 5MB)</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-8 border-t border-border/50 flex justify-end">
                  <Button
                    onClick={() => handleSaveAll({ theme, institutionName })}
                    disabled={savingSettings}
                    className="h-14 px-10 rounded-2xl font-black uppercase tracking-[0.2em] shadow-lg shadow-primary/20 hover:shadow-xl transition-all"
                  >
                    {savingSettings ? <RefreshCw className="w-5 h-5 animate-spin mr-3" /> : <Save className="w-5 h-5 mr-3" />}
                    Lock Aesthetic Preferences
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AdminDashboardLayout>
  );
};

export default AdminSettings;
