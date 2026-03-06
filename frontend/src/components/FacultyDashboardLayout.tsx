import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  FileText,
  BarChart3,
  BookOpen,
  FileBarChart,
  LogOut,
  Menu,
  X,
  ChevronRight,
  User,
  MessageSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import auth from "@/lib/auth";
import logo from "@/assets/banasthali-logo.jpg";
import API_BASE from "@/lib/api";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

const menuItems = [
  { icon: LayoutDashboard, label: "Dashboard", path: "/dashboard/faculty" },
  { icon: User, label: "My Profile", path: "/dashboard/faculty/profile" },
  { icon: Users, label: "Student Progress", path: "/dashboard/faculty/student-progress" },
  { icon: FileText, label: "Student Resumes", path: "/dashboard/faculty/resumes" },
  { icon: BarChart3, label: "Skill Analytics", path: "/dashboard/faculty/skill-analytics" },
  { icon: BookOpen, label: "Learning Resources", path: "/dashboard/faculty/learning-resources" },
  { icon: FileBarChart, label: "Reports", path: "/dashboard/faculty/reports" },
];

interface FacultyDashboardLayoutProps {
  children: React.ReactNode;
  title: string;
}

const FacultyDashboardLayout = ({ children, title }: FacultyDashboardLayoutProps) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const [user, setUser] = useState<any>(() => auth.getUser()?.user);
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
    if (!u) return 'F';
    if (u.name && u.name.length) return u.name.charAt(0).toUpperCase();
    if (u.email && u.email.length) return u.email.charAt(0).toUpperCase();
    return 'F';
  };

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
    <div className="min-h-screen mesh-gradient-light flex">
      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 glass-card border-r border-white/20 transition-all duration-300 ${sidebarOpen ? "w-64" : "w-0 lg:w-20"
          } overflow-hidden`}
      >
        <div className="flex flex-col h-full bg-white/40">
          {/* Logo */}
          <div className="p-4 border-b border-border/50 flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center shadow-lg transform hover:scale-105 transition-transform overflow-hidden font-black">
              {sysConfig?.logoData ? (
                <img src={`data:image/*;base64,${sysConfig.logoData}`} alt="Logo" className="w-full h-full object-contain p-1" />
              ) : (
                <img src={logo} alt="PMS" className="w-full h-full object-cover" />
              )}
            </div>
            {sidebarOpen && (
              <div className="overflow-hidden">
                <h2 className="font-bold text-sm gradient-text truncate">{sysConfig?.institutionName || "PMS Portal"}</h2>
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Faculty Dashboard</p>
              </div>
            )}
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
            {menuItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-300 group relative ${isActive
                    ? "bg-primary text-primary-foreground shadow-lg scale-105"
                    : "text-muted-foreground hover:bg-white/60 hover:text-foreground hover:translate-x-1"
                    }`}
                >
                  <item.icon size={20} className={`shrink-0 ${isActive ? "animate-pulse" : "group-hover:text-primary transition-colors"}`} />
                  {sidebarOpen && (
                    <>
                      <span className="flex-1 text-sm font-semibold">{item.label}</span>
                      {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />}
                      {!isActive && <ChevronRight size={16} className="opacity-0 group-hover:opacity-100 transition-opacity" />}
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
          <div className="p-4 border-t border-border/50 backdrop-blur-md">
            <button
              onClick={onLogoutClick}
              className="flex items-center gap-3 px-3 py-3 w-full rounded-xl text-destructive hover:bg-destructive/10 transition-all duration-300 hover:scale-105"
            >
              <LogOut size={20} />
              {sidebarOpen && <span className="text-sm font-bold uppercase tracking-wider text-destructive/80">Log out</span>}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 glass-card rounded-none border-0 m-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-40 bg-white/20 backdrop-blur-xl border-b border-white/30 px-6 py-4 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="hover:bg-primary/10 hover:text-primary transition-colors font-black"
            >
              {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </Button>
            <div className="space-y-0.5">
              <h1 className="text-2xl font-black text-foreground tracking-tight">{title}</h1>
              <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-[0.2em]">{new Date().toDateString()}</p>
            </div>
          </div>
          <Link to="/dashboard/faculty/profile" className="flex items-center gap-6 group/profile hover:opacity-80 transition-opacity">
            <div className="hidden md:flex flex-col items-end">
              <p className="text-sm font-bold text-foreground group-hover/profile:text-primary transition-colors">{user?.name || 'Faculty Member'}</p>
              <p className="text-[10px] text-primary font-black uppercase tracking-widest">{user?.department || 'Academic Dept'}</p>
            </div>
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-primary to-accent rounded-full blur opacity-25 group-hover:opacity-100 transition duration-1000 group-hover:duration-200"></div>
              <Avatar className="w-11 h-11 border-2 border-white shadow-xl relative group-hover/profile:scale-110 transition-transform duration-500">
                {getProfileImageSrc(user) ? (
                  <AvatarImage src={getProfileImageSrc(user) as string} alt={user?.name || 'Avatar'} />
                ) : (
                  <AvatarFallback className="bg-primary text-white font-bold">{userInitial(user)}</AvatarFallback>
                )}
              </Avatar>
            </div>
          </Link>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-8 overflow-auto animate-fade-in relative">
          <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
            <LayoutDashboard size={400} />
          </div>
          <div className="relative z-10">{children}</div>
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

export default FacultyDashboardLayout;