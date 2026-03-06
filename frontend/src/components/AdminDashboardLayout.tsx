import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Shield,
  FileText,
  Settings,
  LogOut,
  Menu,
  X,
  Bell,
  ChevronDown,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import auth from "@/lib/auth";
import API_BASE from "@/lib/api";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

interface AdminDashboardLayoutProps {
  children: React.ReactNode;
  title: string;
}

const AdminDashboardLayout = ({ children, title }: AdminDashboardLayoutProps) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const [user, setUser] = useState<any>(() => auth.getUser()?.user);
  const [sysConfig, setSysConfig] = useState<any>(null);

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/admin/config`);
        if (res.ok) {
          const { config } = await res.json();
          setSysConfig(config);
        }
      } catch (e) { }
    };
    fetchConfig();

    const onUpdate = () => {
      setUser(auth.getUser()?.user);
      fetchConfig();
    };
    window.addEventListener('storage', onUpdate);
    window.addEventListener('pms_auth_updated', onUpdate);
    window.addEventListener('pms_config_updated', fetchConfig);
    return () => {
      window.removeEventListener('storage', onUpdate);
      window.removeEventListener('pms_auth_updated', onUpdate);
      window.removeEventListener('pms_config_updated', fetchConfig);
    };
  }, []);

  const getProfileImageSrc = (u: any) => {
    if (!u) return null;
    if (u.profileData && u.profileFileName) {
      const fn = u.profileFileName.toLowerCase();
      const mime = fn.endsWith('.png') ? 'image/png' : fn.endsWith('.jpg') || fn.endsWith('.jpeg') ? 'image/jpeg' : 'image/*';
      return `data:${mime};base64,${u.profileData}`;
    }
    return null;
  };

  const userInitial = (u: any) => {
    if (!u) return 'A';
    if (u.name && u.name.length) return u.name.charAt(0).toUpperCase();
    if (u.email && u.email.length) return u.email.charAt(0).toUpperCase();
    return 'A';
  };

  const handleLogout = async () => {
    try {
      const email = user?.email;
      const role = auth.getUser()?.role;
      if (email && role) {
        await fetch(`${API_BASE}/api/logout`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, role }),
        });
      }
    } catch (e) {
      console.warn('Logout request failed:', e);
    }
    auth.clearUser();
    window.dispatchEvent(new Event('pms_auth_updated'));
    navigate('/');
  };

  const onLogoutClick = () => {
    setShowLogoutDialog(true);
  };

  const menuItems = [
    { icon: LayoutDashboard, label: "Dashboard", path: "/admin/dashboard" },
    { icon: User, label: "My Profile", path: "/admin/profile" },
    {
      icon: Users,
      label: "Add Members",
      path: "/admin/users",
      subItems: [
        { label: "Faculty Hub", role: "faculty" },
        { label: "TPO Force", role: "tpo" }
      ]
    },
    { icon: Shield, label: "Roles", path: "/admin/roles" },
    { icon: FileText, label: "Communications", path: "/admin/communications" },
    { icon: FileText, label: "Logs", path: "/admin/logs" },
    { icon: Settings, label: "Settings", path: "/admin/settings" },
  ];

  return (
    <div className="min-h-screen bg-background flex">
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex flex-col bg-card border-r border-border transition-all duration-300",
          sidebarOpen ? "w-64" : "w-0 -translate-x-full md:w-16 md:translate-x-0"
        )}
      >
        <div className="h-20 flex items-center justify-between px-4 border-b border-border bg-gradient-to-br from-primary/5 to-transparent">
          {sidebarOpen && (
            <Link to="/admin/dashboard" className="flex items-center gap-3">
              <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center overflow-hidden border border-primary/20">
                {sysConfig?.logoData ? (
                  <img src={`data:image/*;base64,${sysConfig.logoData}`} alt="Logo" className="w-full h-full object-contain p-1.5" />
                ) : (
                  <Shield className="w-6 h-6 text-primary" />
                )}
              </div>
              <div className="flex flex-col">
                <span className="font-black text-[10px] text-primary uppercase tracking-[0.2em] leading-none mb-1">PMS Intelligence</span>
                <span className="font-black text-sm text-foreground tracking-tighter truncate max-w-[120px]">
                  {sysConfig?.institutionName || "Admin Panel"}
                </span>
              </div>
            </Link>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="md:flex hidden text-muted-foreground hover:text-primary transition-colors font-black"
          >
            {sidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </Button>
        </div>

        <nav className="flex-1 py-6 space-y-1 overflow-y-auto px-2">
          {menuItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <div key={item.path} className="space-y-1">
                <Link
                  to={item.path}
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-500 group relative",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-lg shadow-primary/30 scale-[1.02]"
                      : "text-muted-foreground hover:bg-primary/5 hover:text-primary"
                  )}
                >
                  {(() => {
                    const Icon = item.icon;
                    return <Icon className={cn("w-5 h-5 flex-shrink-0 transition-transform duration-500", isActive ? "" : "group-hover:scale-110")} />;
                  })()}
                  {sidebarOpen && <span className="text-xs font-black uppercase tracking-widest">{item.label}</span>}
                </Link>
                {sidebarOpen && isActive && item.subItems && (
                  <div className="ml-10 space-y-1 py-1">
                    {item.subItems.map(sub => (
                      <Link
                        key={sub.label}
                        to={`${item.path}?role=${sub.role}`}
                        className="block py-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 hover:text-primary transition-all"
                      >
                        • {sub.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border">
          <Button
            variant="ghost"
            className={cn(
              "w-full h-12 rounded-xl justify-start text-muted-foreground hover:bg-destructive/5 hover:text-destructive font-black uppercase tracking-widest text-[10px] transition-all",
              !sidebarOpen && "justify-center"
            )}
            onClick={onLogoutClick}
          >
            <LogOut className="w-4 h-4" />
            {sidebarOpen && <span className="ml-3">Log out</span>}
          </Button>
        </div>
      </aside>

      <div className={cn("flex-1 transition-all duration-300", sidebarOpen ? "md:ml-64" : "md:ml-16")}>
        <header className="h-16 bg-background/50 backdrop-blur-xl border-b border-border flex items-center justify-between px-8 sticky top-0 z-40">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="md:hidden text-muted-foreground"
            >
              <Menu className="w-5 h-5" />
            </Button>
            <h1 className="text-xl font-black text-foreground tracking-tighter">{title}</h1>
          </div>

          <div className="flex items-center gap-6">
            <Button variant="ghost" size="icon" className="relative text-muted-foreground hover:text-primary transition-colors">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-destructive border-2 border-background rounded-full" />
            </Button>

            <div
              className="flex items-center gap-3 pl-4 border-l border-border hover:opacity-80 transition-opacity cursor-pointer group"
              onClick={() => navigate('/admin/profile')}
            >
              <Avatar className="w-9 h-9 border-2 border-primary/20 p-0.5 group-hover:border-primary transition-all rounded-full overflow-hidden">
                {getProfileImageSrc(user) ? (
                  <AvatarImage src={getProfileImageSrc(user) as string} className="object-cover rounded-full" />
                ) : (
                  <AvatarFallback className="bg-primary/10 text-primary font-black text-xs uppercase">{userInitial(user)}</AvatarFallback>
                )}
              </Avatar>
              <div className="flex flex-col hidden sm:flex">
                <span className="text-xs font-black text-foreground uppercase tracking-tight leading-none">{user?.name || 'Admin'}</span>
                <span className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest">{auth.getUser()?.role}</span>
              </div>
              <ChevronDown className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
            </div>
          </div>
        </header>

        <main className="p-8">
          {children}
        </main>
      </div>

      {/* Logout Confirmation Dialog */}
      <Dialog open={showLogoutDialog} onOpenChange={setShowLogoutDialog}>
        <DialogContent className="sm:max-w-[400px] p-0 rounded-2xl overflow-hidden border-0 shadow-2xl [&>button]:hidden" style={{ background: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)' }}>
          <div className="flex flex-col items-center px-8 pt-8 pb-6">
            <div className="w-20 h-20 rounded-full bg-emerald-50 flex items-center justify-center mb-6 shadow-inner">
              <LogOut size={36} className="text-emerald-500" />
            </div>

            <DialogTitle className="text-xl font-bold text-gray-800 text-center mb-2">
              Are you sure you want to log out?
            </DialogTitle>
            <DialogDescription className="sr-only">Confirm logout action</DialogDescription>

            <div className="flex items-center gap-4 mt-6 w-full">
              <button
                onClick={() => {
                  setShowLogoutDialog(false);
                  handleLogout();
                }}
                className="flex-1 h-12 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-base transition-all shadow-lg hover:shadow-xl active:scale-[0.97]"
              >
                Yes
              </button>
              <button
                onClick={() => setShowLogoutDialog(false)}
                className="flex-1 h-12 rounded-xl bg-white border-2 border-gray-200 hover:border-gray-300 text-gray-600 font-bold text-base transition-all hover:bg-gray-50 active:scale-[0.97]"
              >
                Cancel
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminDashboardLayout;