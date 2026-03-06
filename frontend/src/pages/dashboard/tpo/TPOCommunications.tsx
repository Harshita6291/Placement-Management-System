import TPODashboardLayout from "@/components/TPODashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MessageSquare, Zap, Loader2, Users } from "lucide-react";
import { useEffect, useState } from "react";
import API_BASE from "@/lib/api";
import { toast } from "sonner";

function SuggestionBox() {
  const [list, setList] = useState<any[]>([]);
  const [message, setMessage] = useState('');
  const [fromEmail, setFromEmail] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const userJson = localStorage.getItem('user');
    if (userJson) {
      const user = JSON.parse(userJson);
      if (user.email) setFromEmail(user.email);
    }
  }, []);

  const fetchList = async () => {
    try {
      const tryUrl = `${API_BASE}/api/feedback?role=tpo`;
      const res = await fetch(tryUrl);
      if (!res.ok) throw new Error("Failed to fetch suggestions");
      const j = await res.json();
      setList(j.list || []);
    } catch (e) {
      console.warn('Failed to fetch suggestions', e);
    }
  };

  useEffect(() => { fetchList(); }, []);

  const send = async () => {
    if (!message.trim()) return;
    setLoading(true);
    try {
      const body = { fromRole: 'tpo', toRole: 'admin', fromEmail, message };
      const res = await fetch(`${API_BASE}/api/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      if (!res.ok) throw new Error("Failed to send feedback");
      setMessage('');
      toast.success("Feedback sent to Admin");
      fetchList();
    } catch (e) {
      console.warn('Send failed', e);
      toast.error("Could not send feedback");
    }
    setLoading(false);
  };

  const reply = async (id: string, replyMsg: string) => {
    if (!replyMsg.trim()) return;
    try {
      const res = await fetch(`${API_BASE}/api/feedback/${id}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fromRole: 'tpo', fromEmail, message: replyMsg })
      });
      if (!res.ok) throw new Error("Reply failed");
      toast.success("Reply posted");
      fetchList();
    } catch (e) {
      console.warn(e);
      toast.error("Could not post reply");
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Input placeholder="Your email (optional)" value={fromEmail} onChange={(e: any) => setFromEmail(e.target.value)} />
      </div>
      <Textarea placeholder="Share insights or coordination requests with Admin..." value={message} onChange={(e: any) => setMessage(e.target.value)} />
      <div className="flex gap-2">
        <Button onClick={send} disabled={loading}>{loading ? 'Sending...' : 'Send to Admin'}</Button>
        <Button variant="ghost" onClick={() => { setMessage(''); }}>Clear</Button>
      </div>

      <div className="space-y-3 mt-6">
        {list.length === 0 && <p className="text-center py-10 text-muted-foreground text-sm font-medium">No active liaison threads</p>}
        {list.map(item => (
          <div key={item._id} className="p-5 bg-white/40 border border-white/60 rounded-2xl shadow-sm">
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <p className="font-black text-foreground">From: {item.fromRole === 'tpo' ? 'You' : item.fromRole} {item.fromEmail ? `(${item.fromEmail})` : ''}</p>
                <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">{new Date(item.createdAt).toLocaleString()}</p>
              </div>
              <Badge variant="secondary" className="bg-primary/10 text-primary border-0 font-black">ACTIVE</Badge>
            </div>
            <div className="mt-3 p-4 bg-white/60 rounded-xl border border-white/40">
              <p className="text-sm font-medium leading-relaxed">{item.message}</p>
            </div>
            <div className="mt-4 pl-4 border-l-2 border-primary/20 space-y-3">
              {(item.replies || []).map((r: any, idx: number) => (
                <div key={idx} className="p-3 bg-primary/5 rounded-xl border border-primary/10">
                  <p className="text-[10px] font-black text-primary uppercase tracking-widest mb-1">{r.fromRole} • {new Date().toLocaleDateString()}</p>
                  <p className="text-sm font-medium">{r.message}</p>
                </div>
              ))}
              <ReplyInput onReply={(txt) => reply(item._id, txt)} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ReplyInput({ onReply }: { onReply: (txt: string) => void }) {
  const [t, setT] = useState('');
  return (
    <div className="flex gap-2 mt-2">
      <Input placeholder="Type response..." className="h-10 rounded-xl" value={t} onChange={(e: any) => setT(e.target.value)} />
      <Button size="sm" className="rounded-xl px-4 font-bold" onClick={() => { onReply(t); setT(''); }}>Post</Button>
    </div>
  );
}

const TPOCommunications = () => {
  const [target, setTarget] = useState("all");
  const [broadcastTitle, setBroadcastTitle] = useState("");
  const [broadcastMsg, setBroadcastMsg] = useState("");
  const [sending, setSending] = useState(false);

  const handleBroadcast = async () => {
    if (!broadcastTitle || !broadcastMsg) {
      toast.error("Please fill title and message");
      return;
    }
    setSending(true);
    try {
      const response = await fetch(`${API_BASE}/api/tpo/broadcast`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target, title: broadcastTitle, message: broadcastMsg })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      toast.success("Broadcast Intelligence Synchronized", {
        description: data.message
      });
      setBroadcastTitle("");
      setBroadcastMsg("");
    } catch (error: any) {
      toast.error(error.message || "Failed to send broadcast");
    } finally {
      setSending(false);
    }
  };

  const handleInitializeSupport = async () => {
    const userJson = localStorage.getItem('user');
    const user = userJson ? JSON.parse(userJson) : null;
    const realEmail = user?.email || 'tpo@institution.edu';

    try {
      const response = fetch(`${API_BASE}/api/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fromRole: 'tpo',
          toRole: 'admin',
          fromEmail: realEmail,
          message: "URGENT TECHNICAL SUPPORT: TPO Dashboard synchronization anomaly or corporate drive configuration error. Please initiate support session."
        })
      });

      toast.promise(response, {
        loading: 'Initializing Support Architecture...',
        success: 'Support Session Registered with Central Admin',
        error: 'Cross-Origin Signaling Failed'
      });

      await response;
      setTimeout(() => window.location.reload(), 1500);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <TPODashboardLayout title="Communications Center">
      <div className="space-y-8 animate-fade-in relative pb-12">
        <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none">
          <MessageSquare size={300} className="text-primary" />
        </div>

        {/* Broadcast Center */}
        <div className="premium-border rounded-[2rem] p-10 bg-gradient-to-br from-primary/5 via-accent/5 to-transparent relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-10 opacity-10 group-hover:scale-110 transition-transform">
            <Zap size={120} className="text-primary" />
          </div>
          <div className="relative z-10 flex flex-col xl:flex-row gap-10">
            <div className="xl:w-1/3 space-y-6">
              <div className="flex items-center gap-2">
                <Badge className="bg-primary/20 text-primary border-primary/20 font-black px-4 py-1.5 rounded-full">TPO BROADCAST HUB</Badge>
              </div>
              <h2 className="text-4xl font-black text-foreground tracking-tighter leading-tight">Instant Institutional Outreach</h2>
              <p className="text-muted-foreground font-medium text-lg leading-relaxed">
                Synchronize student batches with real-time news. Perfect for urgent interview updates, drive registrations, and career advisories.
              </p>
              <div className="flex items-center gap-4 p-4 bg-white/40 rounded-2xl border border-white/60">
                <div className="w-10 h-10 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-600">
                  <Zap size={20} />
                </div>
                <p className="text-xs font-bold text-emerald-800 uppercase tracking-widest">Network Speed: Ultra-Low Latency</p>
              </div>
            </div>
            <div className="flex-1 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] ml-2">Cohort Selection</label>
                  <Select value={target} onValueChange={setTarget}>
                    <SelectTrigger className="h-14 rounded-2xl border-white/40 bg-white/50 backdrop-blur-xl shadow-inner text-sm font-bold">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="rounded-2xl border-white/20">
                      <SelectItem value="all">Global (Entire Campus Pool)</SelectItem>
                      <SelectItem value="CSE">CSE / IT Clusters</SelectItem>
                      <SelectItem value="ECE">Electronics (ECE/EEE)</SelectItem>
                      <SelectItem value="Mechanical">Mechanical Batches</SelectItem>
                      <SelectItem value="MBA">Management (MBA) Cohort</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] ml-2">Broadcast Header</label>
                  <Input
                    placeholder="Subject lines that drive action..."
                    className="h-14 rounded-2xl border-white/40 bg-white/50 backdrop-blur-xl shadow-inner font-bold"
                    value={broadcastTitle}
                    onChange={(e) => setBroadcastTitle(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] ml-2">Broadcast Intelligence Payload</label>
                <Textarea
                  placeholder="Compose high-priority message for the selected cohort..."
                  className="min-h-[160px] rounded-[2rem] border-white/40 bg-white/50 backdrop-blur-xl shadow-inner p-6 text-lg font-medium"
                  value={broadcastMsg}
                  onChange={(e) => setBroadcastMsg(e.target.value)}
                />
              </div>
              <div className="flex justify-end">
                <Button
                  onClick={handleBroadcast}
                  disabled={sending}
                  className="rounded-2xl h-14 px-12 font-black tracking-widest text-sm shadow-2xl shadow-primary/30 gap-3 group"
                >
                  {sending ? <Loader2 size={20} className="animate-spin" /> : <Zap size={20} className="group-hover:rotate-12 transition-transform" />}
                  {sending ? "TRANSMITTING..." : "PUBLISH INTELLIGENCE"}
                </Button>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <Card className="glass-card border-white/40 shadow-2xl overflow-hidden rounded-[2.5rem]">
              <CardHeader className="bg-white/30 backdrop-blur-md border-b border-white/20 p-10">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="p-4 bg-primary/20 rounded-2xl text-primary shadow-xl">
                      <MessageSquare size={28} />
                    </div>
                    <div className="space-y-1">
                      <CardTitle className="font-black tracking-tighter text-3xl">Administrative Liaison</CardTitle>
                      <CardDescription className="text-xs font-bold uppercase tracking-[0.2em]">Operational Connect with Central Cell</CardDescription>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-10">
                <SuggestionBox />
              </CardContent>
            </Card>
          </div>

          <div className="space-y-8">
            <Card className="glass-card border-white/40 shadow-2xl overflow-hidden rounded-[2.5rem]">
              <CardHeader className="bg-white/30 backdrop-blur-md border-b border-white/20 p-8">
                <CardTitle className="font-black tracking-tight text-xl flex items-center gap-2">
                  <Users className="text-primary" size={24} />
                  Live Infrastructure
                </CardTitle>
              </CardHeader>
              <CardContent className="p-8 space-y-5">
                {[
                  { name: "System Admin", role: "Central Office", initial: "A", color: "indigo" },
                  { name: "Dept Coordinators", role: "All Faculties", initial: "F", color: "accent" }
                ].map((channel, i) => (
                  <div key={i} className="p-6 bg-white/40 backdrop-blur-xl hover:bg-white/60 rounded-[2rem] border border-white/60 flex items-center justify-between transition-all group cursor-default">
                    <div className="flex items-center gap-4">
                      <div className={`w-14 h-14 rounded-2xl bg-${channel.color === 'indigo' ? 'blue' : 'primary'}-500/20 flex items-center justify-center text-${channel.color === 'indigo' ? 'blue' : 'primary'}-600 font-black text-xl shadow-inner group-hover:scale-110 transition-transform`}>
                        {channel.initial}
                      </div>
                      <div>
                        <p className="font-black text-foreground">{channel.name}</p>
                        <p className="text-[10px] text-muted-foreground uppercase font-black tracking-widest">{channel.role}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 px-3 py-1 bg-emerald-500/10 text-emerald-600 rounded-full border border-emerald-500/20">
                      <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="text-[9px] font-black uppercase tracking-widest">Active</span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="premium-border bg-gradient-to-br from-primary to-accent text-white overflow-hidden rounded-[2.5rem] p-10 space-y-6 relative group cursor-pointer shadow-2xl hover:shadow-primary/20 transition-all">
              <div className="absolute -right-16 -bottom-16 w-64 h-64 bg-white/10 rounded-full blur-3xl group-hover:scale-125 transition-all duration-1000" />
              <div className="relative z-10 space-y-4">
                <h4 className="text-2xl font-black tracking-tighter leading-tight">Direct Support Architecture</h4>
                <p className="text-white/80 font-medium text-sm leading-relaxed">Access prioritized technical support for dashboard synchronization, student data anomalies, or corporate drive configuration errors.</p>
                <Button
                  onClick={handleInitializeSupport}
                  variant="outline"
                  className="w-full rounded-2xl h-14 border-white/40 bg-white/10 text-white font-black uppercase tracking-widest hover:bg-white hover:text-primary transition-all shadow-xl"
                >
                  Initialize Support Session
                </Button>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </TPODashboardLayout>
  );
};

export default TPOCommunications;
