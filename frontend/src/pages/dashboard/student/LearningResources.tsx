import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useState, useEffect, useMemo } from "react";
import API_BASE from '@/lib/api';
import auth from "@/lib/auth";
import {
  FileText,
  Download,
  Link as LinkIcon,
  Info,
  Search,
} from "lucide-react";

const COURSES = ["B.Tech", "B.Sc", "BCA", "MCA", "M.Tech", "MBA"];

const StudentLearningResources = () => {
  const [resources, setResources] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [yearFilter, setYearFilter] = useState("all");

  // Get student's specific course if available
  const session = auth.getUser();
  const studentCourse = session?.user?.course || "B.Tech";
  const studentYear = session?.user?.year || "all";

  // Ensure the course matches one of our tabs
  const defaultTab = COURSES.find(c => c.trim().toLowerCase() === studentCourse.trim().toLowerCase()) || "B.Tech";

  useEffect(() => {
    if (studentYear !== "all") setYearFilter(studentYear);
  }, [studentYear]);

  useEffect(() => {
    fetchResources();
  }, []);

  async function fetchResources() {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/students/learning-resources`);
      const json = await res.json();
      setResources(json.resources || []);
    } catch (e) {
      console.error('Failed to fetch student resources', e);
    } finally {
      setLoading(false);
    }
  }

  // Optimized filtering
  const filteredAll = useMemo(() => {
    let filtered = resources;
    if (yearFilter !== "all") {
      filtered = filtered.filter(r => (r.year || '1') === yearFilter);
    }
    if (searchQuery) {
      const lowerQuery = searchQuery.toLowerCase();
      filtered = filtered.filter(r =>
        r.title.toLowerCase().includes(lowerQuery) ||
        (r.fileName || '').toLowerCase().includes(lowerQuery)
      );
    }
    return filtered.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
  }, [resources, searchQuery, yearFilter]);

  return (
    <DashboardLayout title="Lessons">
      <div className="space-y-6">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-primary/10 rounded-full">
              <Info className="text-primary" size={24} />
            </div>
            <div>
              <p className="text-lg font-bold">Categorized Lessons</p>
              <p className="text-sm text-muted-foreground">Access resources specific to your degree.</p>
            </div>
          </div>

          <div className="flex flex-col md:flex-row items-center gap-4 w-full md:w-auto">
            <select
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              className="h-12 w-full md:w-40 px-4 rounded-xl bg-white/50 border border-border/40 font-bold text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="all">All Years</option>
              <option value="1">1st Year</option>
              <option value="2">2nd Year</option>
              <option value="3">3rd Year</option>
              <option value="4">4th Year</option>
            </select>
            <div className="relative w-full md:max-w-xs group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" size={18} />
              <Input
                placeholder="Search lessons..."
                className="pl-10 h-12 rounded-xl border-border/40 bg-white/50 focus:bg-white transition-all shadow-sm"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </div>

        <Tabs defaultValue={defaultTab} className="w-full">
          <TabsList className="w-full justify-start overflow-x-auto h-auto p-1 bg-secondary/30">
            {COURSES.map(course => (
              <TabsTrigger key={course} value={course} className="flex-1 lg:flex-none">
                {course}
              </TabsTrigger>
            ))}
          </TabsList>

          {COURSES.map(course => {
            const courseResources = filteredAll.filter(r =>
              (r.course || '').trim().toLowerCase() === course.trim().toLowerCase()
            );

            return (
              <TabsContent key={course} value={course} className="mt-6">
                <Card className="border-border/60 overflow-hidden">
                  <CardContent className="p-0">
                    <div className="divide-y divide-border/40">
                      {courseResources.map((doc) => (
                        <div
                          key={doc._id}
                          className="flex items-center justify-between p-5 hover:bg-secondary/10 transition-all group"
                        >
                          <div className="flex items-center gap-5">
                            <div className="p-3 bg-card border border-border/60 rounded-xl shadow-sm group-hover:border-primary/40 transition-colors">
                              {doc.type === 'link' ? (
                                <LinkIcon className="text-primary" size={24} />
                              ) : (
                                <FileText className="text-primary" size={24} />
                              )}
                            </div>
                            <div>
                              <h4 className="font-black text-foreground text-xl group-hover:text-primary transition-colors">
                                {doc.title}
                              </h4>
                              <p className="text-sm text-muted-foreground flex items-center gap-2 mt-1">
                                <span className="inline-block w-2 h-2 rounded-full bg-primary/40 animate-pulse"></span>
                                {doc.type === 'link' ? 'Online Resource' : 'Document'}
                                <span className="mx-1">•</span>
                                <Badge variant="secondary" className="font-black text-[10px] uppercase">{doc.category || 'General'}</Badge>
                                <span className="mx-1">•</span>
                                <Badge variant="outline" className="font-black text-[10px] uppercase">{doc.year} Year</Badge>
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <Button
                              variant="outline"
                              size="sm"
                              className="gap-2 hidden sm:flex border-primary/20 hover:bg-primary/5 hover:text-primary transition-all"
                              onClick={() => {
                                if (doc.type === 'link') window.open(doc.url, '_blank');
                                else window.open(`${API_BASE}/api/learning-resources/${doc._id}/file`, '_blank');
                              }}
                            >
                              <Download size={14} />
                              {doc.type === 'link' ? 'Open Link' : 'Download PDF'}
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="sm:hidden text-primary"
                              onClick={() => {
                                if (doc.type === 'link') window.open(doc.url, '_blank');
                                else window.open(`${API_BASE}/api/learning-resources/${doc._id}/file`, '_blank');
                              }}
                            >
                              <Download size={18} />
                            </Button>
                          </div>
                        </div>
                      ))}
                      {courseResources.length === 0 && (
                        <div className="p-16 text-center">
                          <div className="w-20 h-20 bg-secondary/30 rounded-full flex items-center justify-center mx-auto mb-6">
                            <FileText size={40} className="text-muted-foreground/30" />
                          </div>
                          <h3 className="text-xl font-black text-foreground">Mission Objective Missing</h3>
                          <p className="text-muted-foreground max-w-sm mx-auto mt-2 text-base leading-relaxed">
                            No materials found in <span className="text-primary font-black uppercase">{course}</span> {yearFilter !== 'all' ? `for Year ${yearFilter}` : ''} {searchQuery ? 'matching your search' : 'available yet'}.
                          </p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            );
          })}
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default StudentLearningResources;
