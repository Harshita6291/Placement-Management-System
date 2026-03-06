import { useState, useEffect } from "react";
import { toast } from "sonner";
import AdminDashboardLayout from "@/components/AdminDashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Shield,
  Plus,
  Edit,
  Trash2,
  Users,
  Settings,
  FileText,
  Eye,
  Pencil
} from "lucide-react";

const INITIAL_ROLES = [
  {
    id: 1,
    name: "Admin",
    description: "Full system access with all permissions",
    color: "bg-red-500",
    permissions: [
      "users.view", "users.manage",
      "roles.view", "roles.manage",
      "datasets.view", "datasets.manage",
      "models.view", "models.manage",
      "companies.view", "companies.manage",
      "drives.view", "drives.manage",
      "students.view", "progress.manage",
      "analytics.view", "reports.generate",
      "resources.view", "resources.manage",
      "logs.view", "settings.manage"
    ]
  },
  {
    id: 2,
    name: "TPO",
    description: "Training & Placement Officer with company and drive management",
    color: "bg-blue-500",
    permissions: ["companies.view", "companies.manage", "drives.view", "drives.manage", "students.view", "analytics.view", "reports.generate", "resources.view"]
  },
  {
    id: 3,
    name: "Faculty",
    description: "Faculty members with student progress and resource management",
    color: "bg-purple-500",
    permissions: ["students.view", "progress.manage", "resources.view", "resources.manage", "analytics.view"]
  },
  {
    id: 4,
    name: "Student",
    description: "Students with access to their own data and resources",
    color: "bg-green-500",
    permissions: ["profile.manage", "resume.manage", "jobs.view", "resources.view", "drives.view"]
  },
];

const ALL_PERMISSIONS = [
  {
    category: "Users", permissions: [
      { id: "users.view", label: "View Users", icon: Eye },
      { id: "users.manage", label: "Manage Users", icon: Pencil },
    ]
  },
  {
    category: "Roles", permissions: [
      { id: "roles.view", label: "View Roles", icon: Eye },
      { id: "roles.manage", label: "Manage Roles", icon: Pencil },
    ]
  },
  {
    category: "Datasets", permissions: [
      { id: "datasets.view", label: "View Datasets", icon: Eye },
      { id: "datasets.manage", label: "Manage Datasets", icon: Pencil },
    ]
  },
  {
    category: "ML Models", permissions: [
      { id: "models.view", label: "View Models", icon: Eye },
      { id: "models.manage", label: "Manage Models", icon: Pencil },
    ]
  },
  {
    category: "Companies", permissions: [
      { id: "companies.view", label: "View Companies", icon: Eye },
      { id: "companies.manage", label: "Manage Companies", icon: Pencil },
    ]
  },
  {
    category: "Drives", permissions: [
      { id: "drives.view", label: "View Drives", icon: Eye },
      { id: "drives.manage", label: "Manage Drives", icon: Pencil },
    ]
  },
  {
    category: "Students", permissions: [
      { id: "students.view", label: "View Students", icon: Eye },
      { id: "progress.manage", label: "Manage Progress", icon: Pencil },
    ]
  },
  {
    category: "Analytics & Reports", permissions: [
      { id: "analytics.view", label: "View Analytics", icon: Eye },
      { id: "reports.generate", label: "Generate Reports", icon: FileText },
    ]
  },
  {
    category: "Resources", permissions: [
      { id: "resources.view", label: "View Resources", icon: Eye },
      { id: "resources.manage", label: "Manage Resources", icon: Pencil },
    ]
  },
  {
    category: "Profile", permissions: [
      { id: "profile.manage", label: "Manage Own Profile", icon: Pencil },
      { id: "resume.manage", label: "Manage Resume", icon: FileText },
    ]
  },
  {
    category: "Jobs", permissions: [
      { id: "jobs.view", label: "View Jobs", icon: Eye },
    ]
  },
  {
    category: "System", permissions: [
      { id: "logs.view", label: "View Logs", icon: Eye },
      { id: "settings.manage", label: "Manage Settings", icon: Settings },
    ]
  },
];

const RolesManagement = () => {
  const [counts, setCounts] = useState<{ [key: string]: number }>({
    admin: 0,
    tpo: 0,
    faculty: 0,
    student: 0
  });

  const [roles, setRoles] = useState(INITIAL_ROLES);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<any>(null);

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    permissions: [] as string[]
  });

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/admin/users');
      const data = await res.json();
      if (res.ok && data.users) {
        const newCounts = { admin: 0, tpo: 0, faculty: 0, student: 0 };
        data.users.forEach((u: any) => {
          const r = (u.role || '').toLowerCase();
          if (newCounts.hasOwnProperty(r)) (newCounts as any)[r]++;
        });
        setCounts(newCounts);
      }
    } catch (e) {
      console.warn('Failed to fetch user counts for roles', e);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleDeleteRole = async (roleName: string) => {
    if (roleName === "Admin" || roleName === "Student") {
      toast.error(`System Role [${roleName}] is protected and cannot be decommissioned.`);
      return;
    }

    if (confirm(`Are you sure you want to delete the ${roleName} role? This will not delete users but will disrupt their access permissions.`)) {
      setRoles(roles.filter(r => r.name !== roleName));
      toast.success(`${roleName} role successfully purged from system registry.`);
    }
  };

  const handleEditRole = (role: any) => {
    setEditingRole(role);
    setFormData({
      name: role.name,
      description: role.description,
      permissions: [...role.permissions]
    });
    setIsDialogOpen(true);
  };

  const handleCreateNew = () => {
    setEditingRole(null);
    setFormData({
      name: "",
      description: "",
      permissions: []
    });
    setIsDialogOpen(true);
  };

  const handlePermissionToggle = (permissionId: string) => {
    setFormData(prev => ({
      ...prev,
      permissions: prev.permissions.includes(permissionId)
        ? prev.permissions.filter(p => p !== permissionId)
        : [...prev.permissions, permissionId]
    }));
  };

  const handleSaveRole = () => {
    if (!formData.name) {
      toast.error("Role name is required");
      return;
    }

    if (editingRole) {
      // Update existing
      setRoles(roles.map(r => r.id === editingRole.id ? { ...r, ...formData } : r));
      toast.success(`Role ${formData.name} successfully updated.`);
    } else {
      // Create new
      const newRole = {
        id: Math.max(...roles.map(r => r.id), 0) + 1,
        ...formData,
        color: "bg-slate-500",
      };
      setRoles([...roles, newRole]);
      toast.success("New protocol created. Dynamic permissions are being synced...");
    }
    setIsDialogOpen(false);
  };

  return (
    <AdminDashboardLayout title="Roles Management">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">System Roles</h2>
            <p className="text-sm text-muted-foreground">Manage user roles and their permissions</p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={handleCreateNew}>
                <Plus className="w-4 h-4 mr-2" />
                Create Role
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingRole ? "Edit Role" : "Create New Role"}</DialogTitle>
              </DialogHeader>
              <div className="space-y-6 py-4">
                <div className="space-y-2">
                  <Label>Role Name</Label>
                  <Input
                    placeholder="Enter role name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Input
                    placeholder="Enter role description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>
                <div className="space-y-4">
                  <Label>Permissions</Label>
                  {ALL_PERMISSIONS.map((category) => (
                    <div key={category.category} className="space-y-2">
                      <h4 className="text-sm font-medium text-muted-foreground">{category.category}</h4>
                      <div className="grid grid-cols-2 gap-2">
                        {category.permissions.map((permission) => (
                          <div key={permission.id} className="flex items-center space-x-2">
                            <Checkbox
                              id={`perm-${permission.id}`}
                              checked={formData.permissions.includes(permission.id)}
                              onCheckedChange={() => handlePermissionToggle(permission.id)}
                            />
                            <Label htmlFor={`perm-${permission.id}`} className="text-sm font-normal">
                              {permission.label}
                            </Label>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <Button className="w-full" onClick={handleSaveRole}>
                  {editingRole ? "Save Changes" : "Create Role"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Roles Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {roles.map((role) => (
            <Card key={role.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 ${role.color} rounded-lg flex items-center justify-center`}>
                      <Shield className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">{role.name}</CardTitle>
                      <CardDescription>{role.description}</CardDescription>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="ghost" size="icon" onClick={() => handleEditRole(role)}>
                      <Edit className="w-4 h-4" />
                    </Button>
                    {role.name !== "Admin" && role.name !== "Student" && (
                      <Button variant="ghost" size="icon" className="text-destructive" onClick={() => handleDeleteRole(role.name)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Users className="w-4 h-4" />
                    <span>{counts[role.name.toLowerCase()] || 0} users assigned</span>
                  </div>
                  <div>
                    <p className="text-sm font-medium mb-2">Permissions:</p>
                    <div className="flex flex-wrap gap-2">
                      {role.permissions.slice(0, 4).map((permission) => (
                        <Badge key={permission} variant="secondary" className="text-xs">
                          {permission.split('.')[0]}
                        </Badge>
                      ))}
                      {role.permissions.length > 4 && (
                        <Badge variant="outline" className="text-xs">
                          +{role.permissions.length - 4} more
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Permissions Matrix */}
        <Card>
          <CardHeader>
            <CardTitle>Permissions Matrix</CardTitle>
            <CardDescription>Overview of all role permissions</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4">Permission</th>
                    {roles.map((role) => (
                      <th key={role.id} className="text-center py-3 px-4">{role.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ALL_PERMISSIONS.flatMap((category) =>
                    category.permissions.map((permission) => {
                      const Icon = (permission as any).icon;
                      return (
                        <tr key={permission.id} className="border-b">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              {Icon && <Icon className="w-4 h-4 text-muted-foreground" />}
                              {permission.label}
                            </div>
                          </td>
                          {roles.map((role) => (
                            <td key={role.id} className="text-center py-3 px-4">
                              {role.permissions.includes(permission.id) ? (
                                <Badge variant="default" className="bg-green-500">✓</Badge>
                              ) : (
                                <Badge variant="outline" className="text-muted-foreground">-</Badge>
                              )}
                            </td>
                          ))}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminDashboardLayout >
  );
};

export default RolesManagement;
