import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Bell, Briefcase, FileText, Calendar, Check, Trash2, MessageSquare, ArrowUpRight } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import auth from "@/lib/auth";

import API_BASE from '@/lib/api';

const Notifications = () => {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [feedbackCount, setFeedbackCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const email = auth.getUser()?.user?.email;
      if (!email) return;
      const res = await fetch(`${API_BASE}/api/students/notifications?email=${encodeURIComponent(email)}`);
      if (!res.ok) return;
      const j = await res.json();

      // Only use the notifications array — feedback has its own dedicated page
      const items = (j.notifications || [])
        // Filter OUT "Resume Feedback" entries — those belong on Faculty Feedback page
        .filter((n: any) => {
          const title = (n.title || '').toLowerCase();
          return !title.includes('resume feedback') && !title.includes('faculty feedback');
        })
        .map((n: any, idx: number) => ({
          id: n._id || n.createdAt || `n-${idx}`,
          type: n.title && n.title.toLowerCase().includes('job') ? 'job'
            : n.title && n.title.toLowerCase().includes('drive') ? 'job'
              : n.title && n.title.toLowerCase().includes('broadcast') ? 'event'
                : n.title && n.title.toLowerCase().includes('resume') ? 'resume'
                  : 'event',
          title: n.title || 'Notification',
          description: n.message,
          from: n.from || null,
          time: n.createdAt ? new Date(n.createdAt).toLocaleString() : '',
          read: !!n.read,
          kind: 'notification',
        }));

      // Sort newest first
      items.sort((a: any, b: any) => {
        const ta = a.time ? new Date(a.time).getTime() : 0;
        const tb = b.time ? new Date(b.time).getTime() : 0;
        return tb - ta;
      });

      setNotifications(items);

      // Count feedback items for the banner
      const fbCount = (j.feedback || []).length;
      setFeedbackCount(fbCount);
    } catch (e) {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const onUpdate = () => fetchNotifications();
    window.addEventListener('pms_resume_feedback', onUpdate);
    window.addEventListener('pms_resume_updated', onUpdate);
    return () => {
      window.removeEventListener('pms_resume_feedback', onUpdate);
      window.removeEventListener('pms_resume_updated', onUpdate);
    };
  }, []);

  const handleDelete = async (id: any, kind: string) => {
    if (!confirm('Delete this notification?')) return;
    const prev = notifications;
    setNotifications(prev.filter((n) => String(n.id) !== String(id)));
    try {
      const email = auth.getUser()?.user?.email;
      if (!email) return;
      const res = await fetch(`${API_BASE}/api/students/delete-notification`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentEmail: email, id, kind }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        alert(j.message || 'Failed to delete');
        setNotifications(prev);
        return;
      }
      fetchNotifications();
    } catch (e) {
      setNotifications(prev);
      alert('Failed to delete notification');
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "job":
        return <Briefcase className="w-5 h-5 text-primary" />;
      case "resume":
        return <FileText className="w-5 h-5 text-accent" />;
      case "event":
        return <Calendar className="w-5 h-5 text-teal" />;
      default:
        return <Bell className="w-5 h-5 text-muted-foreground" />;
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <DashboardLayout title="Notifications">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Faculty Feedback Banner — directs users to the separate page */}
        {feedbackCount > 0 && (
          <Card className="bg-gradient-to-r from-violet-500/10 via-primary/5 to-blue-500/10 border-primary/20 rounded-2xl">
            <CardContent className="p-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-primary/10 rounded-xl text-primary">
                  <MessageSquare size={20} />
                </div>
                <div>
                  <p className="font-bold text-foreground">
                    You have {feedbackCount} faculty feedback{feedbackCount > 1 ? 's' : ''}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    View personalized guidance from your mentors
                  </p>
                </div>
              </div>
              <Button variant="outline" size="sm" className="gap-2 rounded-xl font-bold hover:bg-primary hover:text-white transition-all" asChild>
                <Link to="/dashboard/student/faculty-feedback">
                  View Feedback <ArrowUpRight size={14} />
                </Link>
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold">All Notifications</h2>
            <p className="text-sm text-muted-foreground">
              {unreadCount} unread notification{unreadCount !== 1 ? 's' : ''}
            </p>
          </div>
          <Button variant="outline" size="sm" className="gap-2" onClick={fetchNotifications}>
            <Check size={16} /> Refresh
          </Button>
        </div>

        {/* Notifications List */}
        <div className="space-y-3">
          {notifications.map((notification) => (
            <Card
              key={String(notification.id)}
              className={`transition-colors ${!notification.read ? "bg-primary/5 border-primary/20" : ""}`}
            >
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  <div className={`p-2 rounded-lg ${!notification.read ? "bg-primary/10" : "bg-secondary"}`}>
                    {getIcon(notification.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className={`font-medium ${!notification.read ? "text-foreground" : "text-muted-foreground"}`}>
                          {notification.title}
                        </h3>
                        {notification.from && (
                          <p className="text-xs text-muted-foreground mt-1">From: {notification.from}</p>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">{notification.time}</span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">{notification.description}</p>
                  </div>
                  <Button variant="ghost" size="icon" className="shrink-0" onClick={() => handleDelete(notification.id, notification.kind)}>
                    <Trash2 size={16} className="text-muted-foreground" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
          {!loading && notifications.length === 0 && (
            <Card className="rounded-2xl border-dashed border-2 border-border/50">
              <CardContent className="py-12 text-center">
                <Bell size={36} className="mx-auto text-muted-foreground/30 mb-3" />
                <p className="font-medium text-muted-foreground">No notifications yet</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Broadcasts, placement drive alerts, and other updates will appear here
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};
export default Notifications;
