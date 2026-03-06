import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  User,
  FileText,
  Target,
  Bell,
  LogOut,
  Menu,
  X,
  ChevronRight,
  Sparkles,
  MessageSquare,
  CalendarDays,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import auth from "@/lib/auth";
import logo from "@/assets/banasthali-logo.jpg";
import API_BASE from "@/lib/api";

const menuItems = [
  { icon: LayoutDashboard, label: "Dashboard", path: "/dashboard/student" },
  { icon: User, label: "My Profile", path: "/dashboard/student/profile" },
  { icon: FileText, label: "Resume & Skills", path: "/dashboard/student/resume-skills" },
  { icon: Target, label: "Placement & Career", path: "/dashboard/student/placement-career" },
  { icon: CalendarDays, label: "Scheduled Drives", path: "/dashboard/student/scheduled-drives" },
  { icon: MessageSquare, label: "Faculty Feedback", path: "/dashboard/student/faculty-feedback" },
  { icon: Bell, label: "Notifications", path: "/dashboard/student/notifications" },
  { icon: FileText, label: "Lessons", path: "/dashboard/student/learning-resources" },
];

interface DashboardLayoutProps {
  children: React.ReactNode;
  title: string;
}

const DashboardLayout = ({ children, title }: DashboardLayoutProps) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  // reactive stored user (listen for updates)
  const [user, setUser] = useState<any>(() => auth.getUser()?.user);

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
    if (!u) return 'S';
    if (u.name && u.name.length) return u.name.charAt(0).toUpperCase();
    if (u.email && u.email.length) return u.email.charAt(0).toUpperCase();
    return 'S';
  };

  const [sysConfig, setSysConfig] = useState<any>(null);

  const fetchConfig = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/admin/config`);
      if (res.ok) {
        const { config } = await res.json();
        setSysConfig(config);
      }
    } catch (e) { }
  };

  // update user on storage change or our custom event
  useEffect(() => {
    fetchConfig();
    const onUpdate = () => setUser(auth.getUser()?.user);
    window.addEventListener('storage', onUpdate);
    window.addEventListener('pms_auth_updated', onUpdate);
    window.addEventListener('pms_config_updated', fetchConfig);
    return () => {
      window.removeEventListener('storage', onUpdate);
      window.removeEventListener('pms_auth_updated', onUpdate);
      window.removeEventListener('pms_config_updated', fetchConfig);
    };
  }, []);

  const handleLogout = async () => {
    try {
      const stored = auth.getUser();
      const email = stored?.user?.email;
      const role = stored?.role;
      if (email && role) {
        await fetch('/api/logout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, role }),
        });
      }
    } catch (e) {
      console.warn('Logout request failed:', e);
    }
    auth.clearUser();
    try { window.dispatchEvent(new Event('pms_auth_updated')); } catch (e) { }
    navigate('/');
  };

  const onLogoutClick = () => {
    setShowLogoutDialog(true);
  };

  return (
    <div className="min-h-screen bg-secondary/30 flex">
      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 glass-card !bg-card/70 border-r border-border/50 shadow-2xl transition-all duration-500 ease-in-out ${sidebarOpen ? "w-72" : "w-0 lg:w-24"
          } overflow-hidden`}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="p-4 border-b border-border flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center overflow-hidden border border-primary/20 shrink-0">
              {sysConfig?.logoData ? (
                <img src={`data:image/*;base64,${sysConfig.logoData}`} alt="Logo" className="w-full h-full object-contain p-1.5" />
              ) : (
                <img src={logo} alt="PMS" className="w-full h-full object-cover" />
              )}
            </div>
            {sidebarOpen && (
              <div className="overflow-hidden">
                <h2 className="font-black text-lg gradient-text truncate">{sysConfig?.institutionName || "PMS Portal"}</h2>
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Student Hub</p>
              </div>
            )}
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
            {menuItems.map((item) => {
              const isActive = location.pathname === item.path || (location.pathname.startsWith(item.path) && item.path !== "/dashboard/student");
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-4 px-4 py-3 rounded-2xl transition-all duration-300 group relative ${isActive
                    ? "bg-primary text-primary-foreground shadow-lg glow-shadow-primary scale-[1.02]"
                    : "text-muted-foreground hover:bg-primary/10 hover:text-primary hover:translate-x-1"
                    }`}
                >
                  <item.icon size={24} className={`shrink-0 transition-transform ${isActive ? "animate-pulse" : "group-hover:scale-110"}`} />
                  {sidebarOpen && (
                    <>
                      <span className="flex-1 text-base font-black tracking-tight">{item.label}</span>
                      {isActive && <div className="w-2 h-2 rounded-full bg-white animate-ping" />}
                      {!isActive && <ChevronRight size={18} className="opacity-0 group-hover:opacity-100 transition-opacity" />}
                    </>
                  )}
                  {isActive && !sidebarOpen && (
                    <div className="absolute left-full ml-2 p-2 bg-primary text-white rounded-md text-xs whitespace-nowrap z-50">
                      {item.label}
                    </div>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Logout */}
          <div className="p-4 border-t border-border">
            <button
              onClick={onLogoutClick}
              className="flex items-center gap-3 px-3 py-2.5 w-full rounded-lg text-destructive hover:bg-destructive/10 transition-colors"
            >
              <LogOut size={20} />
              {sidebarOpen && <span className="text-sm font-black">Log out</span>}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-40 bg-white/40 dark:bg-black/40 backdrop-blur-xl border-b border-white/20 px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:flex h-12 w-12"
            >
              {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
            </Button>
            <h1 className="text-2xl font-black text-foreground tracking-tight ml-2">{title}</h1>
          </div>
          <div className="flex items-center gap-3">
            <div
              className="flex items-center gap-2 pl-3 border-l border-border cursor-pointer"
              role="button"
              tabIndex={0}
              onClick={() => navigate('/dashboard/student/profile')}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { navigate('/dashboard/student/profile'); } }}
            >
              <Avatar className="w-9 h-9">
                {getProfileImageSrc(user) ? (
                  <AvatarImage src={getProfileImageSrc(user) as string} alt={user?.name || 'Avatar'} />
                ) : (
                  <AvatarFallback>{userInitial(user)}</AvatarFallback>
                )}
              </Avatar>
              <div className="hidden md:block">
                <p className="text-base font-black text-foreground leading-none">{user?.name || 'Student Name'}</p>
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest mt-1">{user?.course || 'B.Tech CSE'}</p>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-6 overflow-auto">{children}</main>
      </div>

      {/* Logout Confirmation Dialog */}
      <Dialog open={showLogoutDialog} onOpenChange={setShowLogoutDialog}>
        <DialogContent className="sm:max-w-[400px] p-0 rounded-2xl overflow-hidden border-0 shadow-2xl [&>button]:hidden" style={{ background: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)' }}>
          <div className="flex flex-col items-center px-8 pt-8 pb-6">
            {/* Icon Circle */}
            <div className="w-20 h-20 rounded-full bg-emerald-50 flex items-center justify-center mb-6 shadow-inner">
              <LogOut size={36} className="text-emerald-500" />
            </div>

            <DialogTitle className="text-xl font-bold text-gray-800 text-center mb-2">
              Are you sure you want to log out?
            </DialogTitle>
            <DialogDescription className="sr-only">Confirm logout action</DialogDescription>

            {/* Buttons */}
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

export default DashboardLayout;
