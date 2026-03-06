import { useState, useEffect } from "react";
import AdminDashboardLayout from "@/components/AdminDashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Search,
  Download,
  RefreshCw,
  AlertTriangle,
  Info,
  CheckCircle,
  User,
  Clock
} from "lucide-react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import API_BASE from "@/lib/api";

const SystemLogs = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [logLevel, setLogLevel] = useState("all");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/api/admin/system-logs`);
      if (!response.ok) throw new Error("Failed to fetch logs");
      const json = await response.json();
      setData(json);
    } catch (error) {
      console.error("Fetch logs error:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const filteredLogs = (data?.logs || []).filter((log: any) => {
    const matchesSearch =
      log.user?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.action?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.ip?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.device?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesLevel = logLevel === "all" || log.status === logLevel;

    return matchesSearch && matchesLevel;
  }).map((l: any) => ({
    ...l,
    timestamp: new Date(l.timestamp).toLocaleString()
  }));

  const exportLogs = () => {
    try {
      const logData = JSON.stringify(filteredLogs, null, 2);
      const blob = new Blob([logData], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `pms_system_logs_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Log export sequence initiated successfully");
    } catch (e) {
      toast.error("Log extraction failed");
    }
  };

  const stats = [
    { label: "Total Logins Today", value: data?.stats?.totalLoginsToday?.toString() || "0", icon: User, color: "text-blue-500" },
    { label: "Failed Attempts", value: data?.stats?.failedAttempts?.toString() || "0", icon: AlertTriangle, color: "text-yellow-500" },
  ];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "success":
        return <Badge className="bg-green-500">Success</Badge>;
      case "error":
        return <Badge variant="destructive">Failed</Badge>;
      case "warning":
        return <Badge variant="secondary" className="bg-yellow-500/20 text-yellow-700">Warning</Badge>;
      case "info":
        return <Badge variant="outline" className="bg-blue-500/20 text-blue-700 border-blue-200">Info</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <AdminDashboardLayout title="System Logs">
      <div className="space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <Card key={stat.label} className="glass-card overflow-hidden relative group">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="relative z-10">
                      <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">{stat.label}</p>
                      <p className="text-3xl font-black text-foreground mt-1 tracking-tighter">{stat.value}</p>
                    </div>
                    <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-500 group-hover:scale-110 group-hover:rotate-6", "bg-muted/10 border border-border/50", stat.color)}>
                      <Icon className="w-7 h-7" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Filters */}
        <Card className="glass-card">
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  placeholder="Filter logs by operator, action, IP..."
                  className="pl-10 h-11 rounded-xl"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <Select value={logLevel} onValueChange={setLogLevel}>
                <SelectTrigger className="w-full sm:w-48 h-11 rounded-xl">
                  <SelectValue placeholder="Log Level" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Interaction Levels</SelectItem>
                  <SelectItem value="error">Critical Errors</SelectItem>
                  <SelectItem value="warning">System Warnings</SelectItem>
                  <SelectItem value="info">System Information</SelectItem>
                  <SelectItem value="success">Successful Events</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" onClick={fetchLogs} disabled={loading} className="h-11 px-6 rounded-xl font-black uppercase tracking-widest text-[10px]">
                <RefreshCw className={cn("w-4 h-4 mr-2", loading && "animate-spin")} />
                Refresh Flux
              </Button>
              <Button variant="outline" onClick={exportLogs} className="h-11 px-6 rounded-xl font-black uppercase tracking-widest text-[10px]">
                <Download className="w-4 h-4 mr-2" />
                Export Data
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Login Logs */}
        <Card className="glass-card overflow-hidden">
          <CardHeader className="border-b border-border/50 bg-muted/5">
            <CardTitle className="flex items-center gap-2 text-sm font-black uppercase tracking-widest">
              <User className="w-4 h-4 text-primary" />
              Network Interaction Logs
            </CardTitle>
          </CardHeader>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent border-border/50">
                  <TableHead className="text-[10px] font-black uppercase tracking-widest">Operative</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest">Action Protocol</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest">IP Address</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest">Device Hash</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest">Timestamp</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <AnimatePresence>
                  {filteredLogs.map((log, idx) => (
                    <TableRow
                      key={log._id || idx}
                      className="border-border/50 hover:bg-muted/10 transition-colors"
                    >
                      <TableCell className="font-bold text-sm">{log.user}</TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="font-bold text-[10px] uppercase tracking-wider bg-muted/20">
                          {log.action}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-[10px] opacity-60">{log.ip}</TableCell>
                      <TableCell className="text-xs">{log.device}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{log.timestamp}</TableCell>
                      <TableCell>{getStatusBadge(log.status)}</TableCell>
                    </TableRow>
                  ))}
                  {filteredLogs.length === 0 && !loading && (
                    <TableRow>
                      <TableCell colSpan={6} className="h-32 text-center text-muted-foreground font-black uppercase tracking-widest opacity-20">
                        No logs match current filter parameters
                      </TableCell>
                    </TableRow>
                  )}
                </AnimatePresence>
              </TableBody>
            </Table>
          </div>
        </Card>
      </div>
    </AdminDashboardLayout>
  );
};

export default SystemLogs;
