import FacultyDashboardLayout from "@/components/FacultyDashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useState, useEffect, useMemo } from "react";
import API_BASE from '@/lib/api';
import {
  Upload,
  FileText,
  Link as LinkIcon,
  Download,
  Trash2,
  Plus,
  Search,
  BookOpen,
  ArrowUpRight,
  ExternalLink,
  ChevronRight,
  Loader2,
  CheckCircle,
} from "lucide-react";
import { toast } from "sonner";

const COURSES = ["B.Tech", "B.Sc", "BCA", "MCA", "M.Tech", "MBA", "M.Sc", "Diploma"];
const CATEGORIES = ["Notes", "Syllabus", "Lab Manual", "Question Paper", "Assignment", "Other"];

const LearningResources = () => {
  const [resources, setResources] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("B.Tech");
  const [addLinkOpen, setAddLinkOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [linkTitle, setLinkTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkCourse, setLinkCourse] = useState('B.Tech');
  const [linkYear, setLinkYear] = useState('1');
  const [linkCategory, setLinkCategory] = useState('Notes');

  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCourse, setUploadCourse] = useState('B.Tech');
  const [uploadYear, setUploadYear] = useState('1');
  const [uploadCategory, setUploadCategory] = useState('Notes');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadPreviewUrl, setUploadPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchResources();
  }, []);

  async function fetchResources() {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/faculty/learning-resources`);
      const json = await res.json();
      setResources(json.resources || []);
    } catch (e) {
      console.error('Failed to fetch resources', e);
      toast.error("Failed to load resources");
    } finally {
      setLoading(false);
    }
  }

  const filteredAll = useMemo(() => {
    let items = resources;
    if (searchQuery) {
      const lowerQuery = searchQuery.toLowerCase();
      items = items.filter(r =>
        (r.title || '').toLowerCase().includes(lowerQuery) ||
        (r.fileName || '').toLowerCase().includes(lowerQuery) ||
        (r.category || '').toLowerCase().includes(lowerQuery)
      );
    }
    return items.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
  }, [resources, searchQuery]);

  const deleteResource = async (id: string) => {
    try {
      const r = await fetch(`${API_BASE}/api/faculty/learning-resources/${id}`, {
        method: 'DELETE',
      });
      if (!r.ok) throw new Error('Delete failed');
      toast.success("Resource deleted successfully");
      fetchResources();
    } catch (e: any) {
      toast.error('Failed to delete resource');
    }
  };

  const handleLinkSave = async () => {
    if (!linkTitle || !linkUrl) {
      toast.error('Title and URL are required');
      return;
    }
    try {
      setUploading(true);
      const r = await fetch(`${API_BASE}/api/faculty/learning-resources`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: linkTitle, url: linkUrl, course: linkCourse, year: linkYear, category: linkCategory, uploadedBy: 'Faculty' }),
      });
      if (!r.ok) throw new Error('Upload failed');
      setAddLinkOpen(false);
      setLinkTitle('');
      setLinkUrl('');
      toast.success("Link resource added");
      fetchResources();
    } catch (e: any) {
      toast.error('Failed to add link');
    } finally {
      setUploading(false);
    }
  };

  const handleFileUpload = async () => {
    if (!uploadFile) {
      toast.error('Please select a file');
      return;
    }
    setUploading(true);
    const form = new FormData();
    form.append('title', uploadTitle || uploadFile.name);
    form.append('course', uploadCourse);
    form.append('year', uploadYear);
    form.append('category', uploadCategory);
    form.append('uploadedBy', 'Faculty');
    form.append('file', uploadFile);
    try {
      const r = await fetch(`${API_BASE}/api/faculty/learning-resources`, { method: 'POST', body: form });
      if (!r.ok) throw new Error('Upload failed');
      setUploadOpen(false);
      setUploadTitle('');
      setUploadFile(null);
      setUploadPreviewUrl(null);
      toast.success("Document uploaded successfully");
      fetchResources();
    } catch (e: any) {
      toast.error('Failed to upload document');
    } finally {
      setUploading(false);
    }
  };

  return (
    <FacultyDashboardLayout title="Learning Resources">
      <div className="space-y-8 animate-fade-in pb-12">
        {/* Hero Action Section */}
        <div className="premium-border rounded-[2.5rem] p-10 overflow-hidden relative group bg-secondary/30">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-transparent to-primary/5 group-hover:opacity-100 transition-opacity"></div>
          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-[10px] font-bold uppercase tracking-widest text-primary">
                <BookOpen size={12} /> Knowledge Center
              </div>
              <h2 className="text-4xl font-black text-foreground tracking-tight">Share Resources.</h2>
              <p className="text-muted-foreground font-medium max-w-lg leading-relaxed">
                Empower your students with curated learning materials. Upload documents or share external links directly to their dashboard.
              </p>
            </div>
            <div className="flex gap-4 flex-wrap justify-center">
              <Dialog open={addLinkOpen} onOpenChange={setAddLinkOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="h-14 px-6 rounded-2xl font-bold gap-2 border-white/50 bg-white/50 backdrop-blur-sm shadow-sm hover:shadow-md transition-all">
                    <LinkIcon size={18} /> Add Web Link
                  </Button>
                </DialogTrigger>
                <DialogContent className="rounded-[2rem] p-8 border-none shadow-2xl">
                  <DialogHeader>
                    <DialogTitle className="text-2xl font-black tracking-tight">New Learning Link</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-6 py-4">
                    <div className="space-y-2">
                      <Label className="text-xs font-bold uppercase tracking-widest opacity-60">Resource Title</Label>
                      <Input value={linkTitle} onChange={(e) => setLinkTitle(e.target.value)} placeholder="E.g. Full Stack Roadmap 2024" className="rounded-xl h-12 bg-secondary/20 border-none" />
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label className="text-xs font-bold uppercase tracking-widest opacity-60">Course</Label>
                        <Select value={linkCourse} onValueChange={setLinkCourse}>
                          <SelectTrigger className="rounded-xl h-12 bg-secondary/20 border-none">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="rounded-xl">
                            {COURSES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs font-bold uppercase tracking-widest opacity-60">Year</Label>
                        <Select value={linkYear} onValueChange={setLinkYear}>
                          <SelectTrigger className="rounded-xl h-12 bg-secondary/20 border-none">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="rounded-xl">
                            {['1', '2', '3', '4'].map(y => <SelectItem key={y} value={y}>{y}st Year</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs font-bold uppercase tracking-widest opacity-60">Category</Label>
                        <Select value={linkCategory} onValueChange={setLinkCategory}>
                          <SelectTrigger className="rounded-xl h-12 bg-secondary/20 border-none">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="rounded-xl">
                            {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs font-bold uppercase tracking-widest opacity-60">URL Address</Label>
                      <Input value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} placeholder="https://youtube.com/..." className="rounded-xl h-12 bg-secondary/20 border-none" />
                    </div>
                  </div>
                  <DialogFooter className="gap-2">
                    <Button variant="ghost" onClick={() => setAddLinkOpen(false)} className="rounded-xl">Cancel</Button>
                    <Button onClick={handleLinkSave} disabled={uploading} className="rounded-xl px-8 font-bold">
                      {uploading ? <Loader2 className="animate-spin mr-2" size={16} /> : <CheckCircle className="mr-2" size={16} />}
                      Save Resource
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
                <DialogTrigger asChild>
                  <Button className="h-14 px-8 rounded-2xl font-bold gap-2 shadow-xl border-none">
                    <Upload size={18} /> Upload Document
                  </Button>
                </DialogTrigger>
                <DialogContent className="rounded-[2rem] p-8 border-none shadow-2xl">
                  <DialogHeader>
                    <DialogTitle className="text-2xl font-black tracking-tight">Upload Material</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-6 py-4">
                    <div className="space-y-2">
                      <Label className="text-xs font-bold uppercase tracking-widest opacity-60">Title / Label</Label>
                      <Input value={uploadTitle} onChange={(e) => setUploadTitle(e.target.value)} placeholder="E.g. System Design Handbook" className="rounded-xl h-12 bg-secondary/20 border-none" />
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label className="text-xs font-bold uppercase tracking-widest opacity-60">Course</Label>
                        <Select value={uploadCourse} onValueChange={setUploadCourse}>
                          <SelectTrigger className="rounded-xl h-12 bg-secondary/20 border-none">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="rounded-xl">
                            {COURSES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs font-bold uppercase tracking-widest opacity-60">Year</Label>
                        <Select value={uploadYear} onValueChange={setUploadYear}>
                          <SelectTrigger className="rounded-xl h-12 bg-secondary/20 border-none">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="rounded-xl">
                            {['1', '2', '3', '4'].map(y => <SelectItem key={y} value={y}>{y}st Year</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs font-bold uppercase tracking-widest opacity-60">Category</Label>
                        <Select value={uploadCategory} onValueChange={setUploadCategory}>
                          <SelectTrigger className="rounded-xl h-12 bg-secondary/20 border-none">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="rounded-xl">
                            {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs font-bold uppercase tracking-widest opacity-60">Select File</Label>
                      <div className={`border-2 border-dashed border-border/60 rounded-[1.5rem] p-8 text-center bg-secondary/5 hover:bg-primary/5 transition-all cursor-pointer group ${uploadFile ? 'border-primary/50 bg-primary/5' : ''}`} onClick={() => document.getElementById('res-upload')?.click()}>
                        <input id="res-upload" type="file" className="hidden" accept=".pdf,.docx,.jpg,.png" onChange={(e) => setUploadFile(e.target.files?.[0] || null)} />
                        {uploadFile ? (
                          <div className="space-y-2 animate-in zoom-in-50 duration-300">
                            <div className="w-12 h-12 bg-primary/20 rounded-xl flex items-center justify-center text-primary mx-auto"><FileText size={24} /></div>
                            <p className="text-sm font-bold text-foreground">{uploadFile.name}</p>
                            <p className="text-[10px] text-muted-foreground uppercase font-black">{(uploadFile.size / 1024 / 1024).toFixed(2)} MB</p>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <div className="w-12 h-12 bg-secondary/50 rounded-xl flex items-center justify-center text-muted-foreground mx-auto group-hover:scale-110 transition-transform"><Upload size={24} /></div>
                            <p className="text-sm font-medium text-muted-foreground">Drop your document here or <span className="text-primary font-bold underline">browse</span></p>
                            <p className="text-[10px] text-muted-foreground/60 uppercase font-black">PDF, DOCX up to 10MB</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  <DialogFooter className="gap-2">
                    <Button variant="ghost" onClick={() => setUploadOpen(false)} className="rounded-xl">Cancel</Button>
                    <Button onClick={handleFileUpload} disabled={uploading || !uploadFile} className="rounded-xl px-8 font-bold">
                      {uploading ? <Loader2 className="animate-spin mr-2" size={16} /> : <CheckCircle className="mr-2" size={16} />}
                      {uploading ? "Uploading..." : "Save Material"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </div>

        {/* Content Section */}
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row gap-4 justify-between items-center">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <div className="flex flex-col md:flex-row gap-6 items-center justify-between mb-8">
                <TabsList className="bg-white/40 backdrop-blur-md p-1.5 rounded-[1.2rem] h-auto border border-white/40 shadow-sm">
                  {COURSES.slice(0, 4).map(course => (
                    <TabsTrigger key={course} value={course} className="rounded-xl px-6 py-2.5 font-bold text-xs uppercase tracking-widest data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-all shadow-none">
                      {course}
                    </TabsTrigger>
                  ))}
                  <Select value={COURSES.slice(0, 4).includes(activeTab) ? "" : activeTab} onValueChange={(v) => setActiveTab(v)}>
                    <SelectTrigger className="border-none bg-transparent hover:bg-secondary/50 rounded-xl w-32 h-10 px-4 font-bold text-xs uppercase tracking-widest outline-none ring-0">
                      <SelectValue placeholder="More" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl">
                      {COURSES.slice(4).map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </TabsList>

                <div className="relative w-full md:max-w-xs group">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" size={18} />
                  <Input
                    placeholder="Search materials..."
                    className="pl-12 h-12 rounded-[1.2rem] border-white/40 bg-white/40 backdrop-blur-md focus:bg-white transition-all shadow-sm"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>

              {COURSES.map(course => {
                const courseResources = filteredAll.filter(r => (r.course || '').trim().toLowerCase() === course.trim().toLowerCase());
                return (
                  <TabsContent key={course} value={course} className="mt-0 outline-none animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {courseResources.map((doc) => (
                        <Card
                          key={doc._id}
                          className="glass-card border-white/40 overflow-hidden group hover:shadow-2xl hover:-translate-y-2 transition-all duration-500 rounded-[2rem]"
                        >
                          <CardContent className="p-6 flex flex-col h-full">
                            <div className="flex justify-between items-start mb-6">
                              <div className={`p-3 rounded-2xl ${doc.type === 'link' ? 'bg-blue-500/10 text-blue-500' : 'bg-amber-500/10 text-amber-500'}`}>
                                {doc.type === 'link' ? <LinkIcon size={20} /> : <FileText size={20} />}
                              </div>
                              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground"
                                  onClick={() => {
                                    if (doc.type === 'link') window.open(doc.url, '_blank');
                                    else window.open(`${API_BASE}/api/learning-resources/${doc._id}/file`, '_blank');
                                  }}
                                >
                                  <ExternalLink size={16} />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 rounded-lg text-destructive/60 hover:text-destructive hover:bg-destructive/10"
                                  onClick={() => {
                                    if (confirm('Delete this resource?')) deleteResource(doc._id);
                                  }}
                                >
                                  <Trash2 size={16} />
                                </Button>
                              </div>
                            </div>

                            <div className="space-y-2 flex-1">
                              <h4 className="font-black text-foreground text-lg leading-tight line-clamp-2">{doc.title}</h4>
                              <div className="flex flex-wrap gap-2 mt-2">
                                <Badge variant="outline" className="border-border/50 text-[8px] h-5 py-0 px-2 rounded-full font-black uppercase tracking-wider">{doc.category || 'General'}</Badge>
                                <Badge variant="secondary" className="text-[8px] h-5 py-0 px-2 rounded-full font-black uppercase tracking-wider">{doc.year} Year</Badge>
                                <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">
                                  {doc.type === 'link' ? 'Web Link' : 'Document'}
                                </span>
                              </div>
                            </div>

                            <div className="pt-6 mt-6 border-t border-border/10 flex items-center justify-between">
                              <div className="flex flex-col">
                                <span className="text-[10px] uppercase font-black text-muted-foreground/40 tracking-tighter">Uploaded On</span>
                                <span className="text-[11px] font-bold text-muted-foreground">{new Date(doc.createdAt).toLocaleDateString()}</span>
                              </div>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 px-3 rounded-lg text-primary font-bold text-xs gap-1 group/btn"
                                onClick={() => {
                                  if (doc.type === 'link') window.open(doc.url, '_blank');
                                  else window.open(`${API_BASE}/api/learning-resources/${doc._id}/file`, '_blank');
                                }}
                              >
                                View <ChevronRight size={14} className="group-hover/btn:translate-x-1 transition-transform" />
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      ))}

                      {courseResources.length === 0 && (
                        <div className="col-span-full py-24 text-center space-y-4 bg-white/20 rounded-[3rem] border-2 border-dashed border-white/40">
                          <div className="w-16 h-16 bg-secondary/50 rounded-2xl flex items-center justify-center mx-auto opacity-50"><BookOpen size={32} /></div>
                          <div className="space-y-1">
                            <p className="text-sm font-bold text-foreground">No resources for {course}</p>
                            <p className="text-xs text-muted-foreground">Upload materials to help students in this batch.</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </TabsContent>
                );
              })}
            </Tabs>
          </div>
        </div>
      </div>
    </FacultyDashboardLayout>
  );
};

export default LearningResources;
