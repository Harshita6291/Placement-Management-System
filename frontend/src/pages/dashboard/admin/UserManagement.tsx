import { useState, useEffect } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import AdminDashboardLayout from "@/components/AdminDashboardLayout";
import TPODashboardLayout from "@/components/TPODashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import API_BASE from '@/lib/api';
import {
  Search,
  Plus,
  MoreVertical,
  Edit,
  Trash2,
  UserX,
  UserCheck,
  Users,
  UserPlus,
  UserMinus,
  Filter,
  ShieldCheck,
  GraduationCap,
  Briefcase,
  RefreshCw
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";

const AddUserDialog = ({ onUserAdded }: { onUserAdded: () => void }) => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    role: "student",
    department: "cse",
    password: "Password@123"
  });
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!formData.email || !formData.name) return toast.error("Name and email are required");
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/create-user`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Engine failure during extraction");
      toast.success("New operative successfully integrated");
      setOpen(false);
      onUserAdded();
      setFormData({ name: "", email: "", role: "student", department: "cse", password: "Password@123" });
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="rounded-xl font-black uppercase tracking-widest text-[10px] h-10 px-6 shadow-lg shadow-primary/20">
          <Plus className="w-4 h-4 mr-2" />
          Deploy New Access
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-[2rem] border-border/50 shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-black tracking-tighter">Initialize User Access</DialogTitle>
          <DialogDescription className="font-bold uppercase tracking-widest text-[10px] opacity-60">Deploy a new profile to the system ledger</DialogDescription>
        </DialogHeader>
        <div className="space-y-6 py-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest opacity-60 ml-1">Full Legal Name</Label>
              <Input placeholder="Enter full name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="h-12 rounded-xl" />
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest opacity-60 ml-1">Official Email</Label>
              <Input type="email" placeholder="Enter email address" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="h-12 rounded-xl" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest opacity-60 ml-1">System Privilege</Label>
              <Select value={formData.role} onValueChange={(v) => setFormData({ ...formData, role: v })}>
                <SelectTrigger className="h-12 rounded-xl">
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="student">Student Account</SelectItem>
                  <SelectItem value="faculty">Faculty Hub</SelectItem>
                  <SelectItem value="tpo">TPO Control</SelectItem>
                  <SelectItem value="admin">Admin Access</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest opacity-60 ml-1">Department Sector</Label>
              <Select value={formData.department} onValueChange={(v) => setFormData({ ...formData, department: v })}>
                <SelectTrigger className="h-12 rounded-xl">
                  <SelectValue placeholder="Select sector" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="cse">Computing Science</SelectItem>
                  <SelectItem value="it">Information Tech</SelectItem>
                  <SelectItem value="ece">Electronics Dev</SelectItem>
                  <SelectItem value="me">Mechanical Ops</SelectItem>
                  <SelectItem value="placement">Placement Core</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label className="text-[10px] font-black uppercase tracking-widest opacity-60 ml-1">Initialization Code (Password)</Label>
            <Input value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} className="h-12 rounded-xl" />
          </div>
          <Button className="w-full h-14 rounded-2xl font-black uppercase tracking-[0.2em] shadow-xl" onClick={handleSubmit} disabled={loading}>
            {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : "Authorize Deployment"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const UserManagement = () => {
  const location = useLocation();
  const isTPORoute = location.pathname.startsWith('/dashboard/tpo');
  const Layout = isTPORoute ? TPODashboardLayout : AdminDashboardLayout;
  const layoutTitle = isTPORoute ? "Add Members" : "Operative Management";

  const [searchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState(searchParams.get("role") || "all");
  const [courseFilter, setCourseFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const role = searchParams.get("role");
    if (role) setRoleFilter(role);
  }, [searchParams]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/users`);
      const data = await res.json();
      if (res.ok && data && Array.isArray(data.users)) {
        setUsers(data.users.map((u: any) => ({
          ...u,
          course: u.course || 'N/A',
          roleDisplay: (u.role || '').charAt(0).toUpperCase() + (u.role || '').slice(1),
          status: (u.status || '').toLowerCase() === 'inactive' ? 'inactive' : 'active',
          lastHubAccess: u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
          }) : '—',
          createdAtRaw: u.createdAt
        })));
      } else {
        setUsers([]);
      }
    } catch (e) {
      console.error('Failed to load system operators', e);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const stats = [
    { label: "Network Capacity", value: users.length.toString(), subtext: "Total Operators", icon: Users, color: "text-blue-600", bg: "bg-blue-50" },
    { label: "Operational", value: users.filter(u => u.status === 'active').length.toString(), subtext: "Active Status", icon: ShieldCheck, color: "text-emerald-600", bg: "bg-emerald-50" },
    { label: "Knowledge Assets", value: users.filter(u => u.role === 'faculty').length.toString(), subtext: "Faculty Members", icon: GraduationCap, color: "text-amber-600", bg: "bg-amber-50" },
    { label: "Corporate Force", value: users.filter(u => u.role === 'tpo').length.toString(), subtext: "TPO Officers", icon: Briefcase, color: "text-indigo-600", bg: "bg-indigo-50" },
  ];

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.name.toLowerCase().startsWith(searchQuery.toLowerCase());
    const matchesRole = roleFilter === "all" || user.role.toLowerCase() === roleFilter.toLowerCase();
    const matchesCourse = courseFilter === 'all' || (user.course || '').toLowerCase() === courseFilter;
    const matchesStatus = statusFilter === "all" || user.status === statusFilter;
    return matchesSearch && matchesRole && matchesStatus && matchesCourse;
  }).sort((a, b) => a.name.localeCompare(b.name));

  const courses = Array.from(new Set(users.map(u => (u.course || '').trim()).filter(c => c && c !== 'N/A')));

  const deleteUser = async (email: string, role: string) => {
    if (!confirm(`Permanently decommission operator ${email}? This action is irreversible.`)) return;
    try {
      const res = await fetch(`${API_BASE}/api/admin/delete-user`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, role: role.toLowerCase() }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "Decommission protocol failed");
      }

      setUsers(prev => prev.filter(u => u.email !== email));
      toast.success("Operator decommissioning complete");
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  return (
    <Layout title={layoutTitle}>
      <div className="space-y-8 pb-10">
        {/* Real-time Infrastructure Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: idx * 0.1 }}
              >
                <Card className="border-border/50 shadow-xl rounded-[2rem] overflow-hidden group hover:shadow-2xl transition-all duration-500">
                  <CardContent className="p-8">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">{stat.label}</p>
                        <p className="text-3xl font-black text-foreground tracking-tighter">{stat.value}</p>
                        <p className="text-[10px] font-bold text-muted-foreground/60">{stat.subtext}</p>
                      </div>
                      <div className={`w-14 h-14 ${stat.bg} ${stat.color} rounded-2xl flex items-center justify-center group-hover:rotate-12 transition-transform duration-500 shadow-inner`}>
                        <Icon className="w-7 h-7" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>

        {/* Global Registry */}
        <Card className="border-border/50 shadow-2xl rounded-[2.5rem] overflow-hidden">
          <CardHeader className="p-10 pb-6">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-8">
              <div className="space-y-2">
                <CardTitle className="text-3xl font-black tracking-tighter">Central Operative Registry</CardTitle>
                <CardDescription className="text-xs font-bold uppercase tracking-widest opacity-50">Manage system privileges and sector assignments</CardDescription>
              </div>
              <div className="flex flex-wrap gap-4 items-center">
                <div className="relative group">
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4 group-focus-within:text-primary transition-colors" />
                  <Input
                    placeholder="Search operatives..."
                    className="pl-12 w-[300px] h-12 rounded-xl bg-muted/30 border-border/50 focus:ring-primary/20 transition-all font-bold"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                <div className="flex items-center gap-2">
                  <Select value={roleFilter} onValueChange={setRoleFilter}>
                    <SelectTrigger className="h-12 w-[140px] rounded-xl border-border/50 font-black uppercase tracking-widest text-[10px]">
                      <SelectValue placeholder="Access Level" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl">
                      <SelectItem value="all">Global Scope</SelectItem>
                      <SelectItem value="student">Students</SelectItem>
                      <SelectItem value="faculty">Faculty Hub</SelectItem>
                      <SelectItem value="tpo">TPO Control</SelectItem>
                      <SelectItem value="admin">Admins</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="h-12 w-[140px] rounded-xl border-border/50 font-black uppercase tracking-widest text-[10px]">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl">
                      <SelectItem value="all">Any Status</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Lockdown</SelectItem>
                    </SelectContent>
                  </Select>

                  <AddUserDialog onUserAdded={fetchUsers} />
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/30">
                  <TableRow className="border-b border-border/50 hover:bg-transparent">
                    <TableHead className="py-6 px-10 text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 w-[20%]">Operative Name</TableHead>
                    <TableHead className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 w-[25%]">Email Identity</TableHead>
                    <TableHead className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">Privilege</TableHead>
                    <TableHead className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">Sector</TableHead>
                    <TableHead className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">Registry Date</TableHead>
                    <TableHead className="text-right px-10 text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">Control</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <AnimatePresence mode="popLayout">
                    {filteredUsers.length > 0 ? (
                      filteredUsers.map((user, idx) => (
                        <motion.tr
                          layout
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, x: -20 }}
                          transition={{ delay: idx * 0.05 }}
                          key={user.email}
                          className="group border-b border-border/40 hover:bg-muted/20 transition-all duration-300"
                        >
                          <TableCell className="py-6 px-10">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-primary/5 border border-primary/20 flex items-center justify-center font-black text-xs text-primary group-hover:scale-110 transition-transform">
                                {user.name.charAt(0)}
                              </div>
                              <span className="font-black text-sm tracking-tight">{user.name}</span>
                            </div>
                          </TableCell>
                          <TableCell className="font-bold text-xs text-muted-foreground">{user.email}</TableCell>
                          <TableCell>
                            <Badge variant={
                              user.role === "admin" ? "destructive" :
                                user.role === "tpo" ? "default" :
                                  user.role === "faculty" ? "secondary" : "outline"
                            } className="rounded-lg font-black uppercase tracking-tighter text-[10px] px-3 py-1">
                              {user.roleDisplay}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <span className="text-[10px] font-black uppercase tracking-widest opacity-60 bg-muted/50 px-3 py-1.5 rounded-full border border-border/50">
                              {user.department || 'N/A'}
                            </span>
                          </TableCell>
                          <TableCell className="text-[10px] font-bold text-muted-foreground/60">{user.lastHubAccess}</TableCell>
                          <TableCell className="text-right px-10">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="rounded-xl hover:bg-primary/5 hover:text-primary transition-all">
                                  <MoreVertical className="w-4 h-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="rounded-2xl border-border/50 shadow-2xl p-2 w-48">
                                <DropdownMenuItem className="rounded-lg h-10 text-xs font-bold gap-3">
                                  <Edit className="w-4 h-4 text-primary" /> Edit Profile
                                </DropdownMenuItem>
                                <DropdownMenuItem className="rounded-lg h-10 text-xs font-bold gap-3">
                                  {user.status === "active" ? (
                                    <>
                                      <UserX className="w-4 h-4 text-amber-500" />
                                      Initiate Lockdown
                                    </>
                                  ) : (
                                    <>
                                      <UserCheck className="w-4 h-4 text-emerald-500" />
                                      Authorize Access
                                    </>
                                  )}
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  className="rounded-lg h-10 text-xs font-bold gap-3 text-destructive focus:bg-destructive/5 focus:text-destructive"
                                  onClick={() => deleteUser(user.email, user.role)}
                                >
                                  <Trash2 className="w-4 h-4" /> Decommission
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </motion.tr>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={6} className="h-64 text-center">
                          <div className="flex flex-col items-center justify-center space-y-4">
                            <div className="p-6 bg-muted rounded-[2rem]">
                              <Search className="w-12 h-12 text-muted-foreground/30" />
                            </div>
                            <p className="font-black text-muted-foreground uppercase tracking-widest text-xs">No matching operatives found</p>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </AnimatePresence>
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default UserManagement;
