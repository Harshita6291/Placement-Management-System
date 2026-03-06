import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence, useScroll, useTransform } from "framer-motion";
import {
  ChevronRight,
  User,
  GraduationCap,
  Briefcase,
  ShieldCheck,
  Users,
  BarChart3,
  Zap,
  ArrowRight,
  ChevronDown,
  TrendingUp,
  CheckCircle,
} from "lucide-react";
import logo from "@/assets/banasthali-logo.jpg";
import heroBg from "@/assets/hero-bg.jpg";
import studentImg from "@/assets/student-role.jpg";
import tpoImg from "@/assets/tpo-role.jpg";
import facultyImg from "@/assets/faculty-role.jpg";
import adminImg from "@/assets/admin-role.jpg";

const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <motion.header
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled
        ? "bg-white/80 backdrop-blur-md border-b border-border py-2 shadow-sm"
        : "bg-transparent py-4"
        }`}
    >
      <div className="container mx-auto px-6 flex items-center justify-between">
        <div className="flex items-center gap-4 cursor-pointer" onClick={() => navigate("/")}>
          <motion.img
            whileHover={{ rotate: 10, scale: 1.1 }}
            src={logo}
            alt="Portal Logo"
            className="h-12 w-12 rounded-full border-2 border-primary/20 shadow-lg"
          />
          <div className="hidden md:block">
            <h1 className="text-xl font-black tracking-tight leading-none text-primary">
              PMS <span className="text-foreground">PORTAL</span>
            </h1>
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-0.5">
              AI-Powered Management
            </p>
          </div>
        </div>

        <nav className="hidden lg:flex items-center gap-8">
          <a href="#about" className="text-sm font-bold text-foreground/70 hover:text-primary transition-colors">About</a>
          <a href="#roles" className="text-sm font-bold text-foreground/70 hover:text-primary transition-colors">Portals</a>
          <a href="#features" className="text-sm font-bold text-foreground/70 hover:text-primary transition-colors">Features</a>
        </nav>

        <div className="flex items-center gap-3">
          <LoginDropdown />
          <Button variant="default" size="sm" className="hidden sm:flex rounded-full px-6 font-black uppercase tracking-wider text-[10px]" asChild>
            <Link to="/signup">Get Started</Link>
          </Button>
        </div>
      </div>
    </motion.header>
  );
};

function LoginDropdown() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!ref.current || !(e.target instanceof Node)) return;
      if (!ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('click', onDoc);
    return () => document.removeEventListener('click', onDoc);
  }, []);

  const roles = [
    { id: 'student', label: 'Student', icon: <GraduationCap size={16} />, color: 'text-blue-500' },
    { id: 'faculty', label: 'Faculty', icon: <Users size={16} />, color: 'text-orange-500' },
    { id: 'tpo', label: 'TPO', icon: <Briefcase size={16} />, color: 'text-emerald-500' },
    { id: 'admin', label: 'Admin', icon: <ShieldCheck size={16} />, color: 'text-purple-500' },
  ];

  return (
    <div ref={ref} className="relative">
      <Button
        variant="outline"
        onClick={() => setOpen(!open)}
        className={`rounded-full px-6 font-black uppercase tracking-wider text-[10px] flex items-center gap-2 transition-all ${open ? "bg-primary text-white border-primary" : ""
          }`}
      >
        Login <ChevronDown size={14} className={`transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
      </Button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10, x: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0, x: -20 }}
            exit={{ opacity: 0, scale: 0.95, y: 10, x: -20 }}
            className="absolute right-0 mt-3 w-56 bg-white/90 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/40 z-50 p-2 overflow-hidden"
          >
            <div className="text-[9px] font-black text-muted-foreground uppercase tracking-[0.2em] px-3 py-2 border-b border-border/50 mb-1">
              Select Portal
            </div>
            {roles.map((role) => (
              <motion.button
                key={role.id}
                whileHover={{ x: 5, backgroundColor: "rgba(var(--primary), 0.05)" }}
                onClick={() => {
                  setOpen(false);
                  navigate(`/login/${role.id}`);
                }}
                className="w-full flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-muted font-bold text-sm transition-all"
              >
                <div className={`p-2 rounded-lg bg-muted ${role.color}`}>{role.icon}</div>
                <span>{role.label}</span>
                <ChevronRight size={14} className="ml-auto opacity-30" />
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const HeroSection = () => {
  const [email, setEmail] = useState("");
  const navigate = useNavigate();
  const { scrollY } = useScroll();
  const y1 = useTransform(scrollY, [0, 500], [0, 200]);

  return (
    <section className="relative min-h-[100vh] flex items-center justify-center overflow-hidden pt-20">
      <motion.div
        style={{ y: y1 }}
        className="absolute inset-0 z-0"
      >
        <div
          className="absolute inset-0 bg-cover bg-center scale-110"
          style={{ backgroundImage: `url(${heroBg})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-navy/40 via-navy/60 to-background" />
      </motion.div>

      <div className="container relative z-10 px-6 mx-auto">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, type: "spring" }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 mb-8"
          >
            <span className="flex h-2 w-2 rounded-full bg-accent animate-pulse" />
            <span className="text-[10px] font-black tracking-[0.2em] text-white uppercase">
              Next-Gen AI Technology
            </span>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-5xl md:text-8xl font-black text-white mb-6 leading-[0.9] tracking-tighter"
          >
            EMPOWER YOUR <br />
            <span className="text-accent italic font-light font-display">CAREER JOURNEY</span>
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-lg md:text-2xl text-white/80 mb-10 max-w-2xl mx-auto font-medium"
          >
            The comprehensive placement ecosystem for professional excellence.
            AI-driven insights for student success.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="flex flex-col sm:flex-row gap-4 justify-center items-center max-w-xl mx-auto"
          >
            <div className="relative group w-full">
              <Input
                type="email"
                placeholder="Enter university email..."
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-16 text-lg bg-white/15 backdrop-blur-md border border-white/30 text-white placeholder:text-white/70 rounded-2xl px-6 focus:ring-accent focus:bg-white/20 focus:border-accent shadow-2xl transition-all"
              />
            </div>
            <Button
              variant="default"
              size="xl"
              onClick={() => navigate("/signup", { state: { email } })}
              className="h-16 rounded-2xl px-8 bg-accent hover:bg-accent/90 text-navy font-black uppercase tracking-widest text-xs group"
            >
              Get Started <ArrowRight className="ml-2 group-hover:translate-x-1 transition-transform" />
            </Button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1, duration: 1 }}
            className="mt-16 animate-bounce"
          >
            <a href="#about" className="text-white/40 hover:text-white transition-colors">
              <div className="flex flex-col items-center gap-2">
                <span className="text-[9px] font-black uppercase tracking-[0.3em]">Explore</span>
                <ChevronDown size={20} />
              </div>
            </a>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

const FeatureSection = () => {
  const features = [
    { title: "Placement Prediction", icon: <BarChart3 className="text-blue-500" />, desc: "AI-powered models to predict placement readiness and probability." },
    { title: "Resume Analysis", icon: <Zap className="text-yellow-500" />, desc: "Advanced ATS-ready analysis with real-time feedback and suggestions." },
    { title: "Skill Gap Detection", icon: <Zap className="text-purple-500" />, desc: "Identify missing skills and get targeted learning recommendations." },
  ];

  return (
    <section id="features" className="py-24 bg-muted/30">
      <div className="container mx-auto px-6">
        <div className="flex flex-col md:flex-row gap-12 items-center">
          <div className="flex-1">
            <h3 className="text-[10px] font-black text-primary uppercase tracking-[0.3em] mb-4">Core Technology</h3>
            <h2 className="text-4xl md:text-6xl font-black tracking-tighter mb-6 leading-none">
              BUILT ON <span className="text-primary italic">INTELLIGENCE</span>
            </h2>
            <p className="text-lg text-muted-foreground mb-8">
              We've integrated state-of-the-art machine learning algorithms to give students
              and faculty a data-driven edge in the placement process.
            </p>
            <div className="space-y-6">
              {features.map((f, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="flex gap-4 items-start p-4 rounded-3xl bg-white shadow-sm border border-border/50 hover:shadow-xl hover:shadow-primary/5 transition-all group"
                >
                  <div className="p-3 rounded-2xl bg-muted group-hover:bg-primary/10 transition-colors uppercase">
                    {f.icon}
                  </div>
                  <div>
                    <h4 className="font-black text-xs uppercase tracking-widest mb-1">{f.title}</h4>
                    <p className="text-sm text-muted-foreground">{f.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
          <div className="flex-1 relative">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, rotate: -5 }}
              whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
              viewport={{ once: true }}
              className="rounded-[40px] overflow-hidden shadow-2xl border-8 border-white group"
            >
              <img
                src={heroBg}
                alt="Technology"
                className="w-full object-cover aspect-square hover:scale-110 transition-transform duration-1000"
              />
              <div className="absolute inset-0 bg-primary/20 mix-blend-multiply group-hover:opacity-0 transition-opacity" />
            </motion.div>


          </div>
        </div>
      </div>
    </section>
  );
};

const RoleSection = () => {
  const navigate = useNavigate();
  const roles = [
    {
      id: "student",
      title: "Student",
      image: studentImg,
      icon: <GraduationCap size={32} />,
      color: "from-blue-500 to-indigo-600",
      description: "Explore jobs, track applications, and master your career path with AI insights.",
    },
    {
      id: "tpo",
      title: "TPO",
      image: tpoImg,
      icon: <Briefcase size={32} />,
      color: "from-emerald-400 to-teal-600",
      description: "Manage job postings, reviews, and placement reports with powerful tools.",
    },
    {
      id: "faculty",
      title: "Faculty",
      image: facultyImg,
      icon: <Users size={32} />,
      color: "from-orange-400 to-rose-600",
      description: "Monitor progress, analyze skill gaps, and guide students beyond academics.",
    },
    {
      id: "admin",
      title: "SuperUser",
      image: adminImg,
      icon: <ShieldCheck size={32} />,
      color: "from-purple-500 to-violet-700",
      description: "Handle system settings, user roles, and core configurations with ease.",
    },
  ];

  return (
    <section id="roles" className="py-24 bg-background relative overflow-hidden">
      <div className="container mx-auto px-6">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h3 className="text-[10px] font-black text-primary uppercase tracking-[0.3em] mb-4">Access Portals</h3>
          <h2 className="text-4xl md:text-6xl font-black tracking-tighter mb-4">
            CHOOSE YOUR <span className="text-primary italic">EXPERIENCE</span>
          </h2>
          <p className="text-muted-foreground font-medium">Select your role to enter the personalized dashboard environment</p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-7xl mx-auto">
          {roles.map((role, i) => (
            <motion.div
              key={role.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
              whileHover={{ y: -8 }}
              onClick={() => navigate(`/login/${role.id}`)}
              className="group relative bg-white rounded-[32px] overflow-hidden p-6 cursor-pointer shadow-xl shadow-muted/50 border border-border/50 transition-all"
            >
              <div className="relative mb-6 rounded-2xl overflow-hidden aspect-video">
                <img
                  src={role.image}
                  alt={role.title}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                />
                <div className={`absolute inset-0 bg-gradient-to-br ${role.color} opacity-40 group-hover:opacity-20 transition-opacity whitespace-pre`} />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="p-4 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white shadow-2xl transform scale-0 group-hover:scale-100 transition-transform duration-500">
                    <ChevronRight size={32} />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 mb-3">
                <div className={`p-2 rounded-xl bg-gradient-to-br ${role.color} text-white`}>
                  {role.icon}
                </div>
                <h3 className="text-xl font-black tracking-tight text-navy">{role.title}</h3>
              </div>
              <p className="text-muted-foreground text-sm leading-relaxed font-medium">
                {role.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

const AboutSection = () => (
  <section id="about" className="py-24 bg-card relative overflow-hidden">
    <div className="absolute top-0 right-0 w-1/3 h-full bg-primary/5 -skew-x-12 transform translate-x-1/2" />
    <div className="container mx-auto px-6 relative z-10">
      <div className="grid lg:grid-cols-2 gap-16 items-center">
        <div>
          <h3 className="text-[10px] font-black text-primary uppercase tracking-[0.3em] mb-4">The Platform</h3>
          <h2 className="text-4xl md:text-7xl font-black tracking-tighter mb-8 leading-[0.9]">
            REVOLUTIONIZING <br />
            <span className="text-primary italic underline decoration-accent/30 underline-offset-8">PLACEMENTS</span>
          </h2>
          <div className="space-y-6 text-lg text-muted-foreground font-medium leading-relaxed">
            <p>
              PMS is an advanced ecosystem specifically designed for high-performance institutions.
              We've combined administrative efficiency with AI-powered candidate optimization.
            </p>
            <p className="border-l-4 border-accent pl-6 bg-accent/5 py-4 rounded-r-2xl italic text-navy">
              "Our mission is to ensure every student doesn't just find a job, but launches their ideal career through data-driven preparation."
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <motion.div
            whileInView={{ y: [0, -20, 0] }}
            transition={{ duration: 5, repeat: Infinity }}
            className="p-8 rounded-[32px] bg-white shadow-2xl border border-border mt-12"
          >
            <div className="text-4xl font-black text-primary mb-2">10k+</div>
            <div className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Active Profiles</div>
          </motion.div>
          <motion.div
            whileInView={{ y: [0, -20, 0] }}
            transition={{ duration: 6, repeat: Infinity, delay: 1 }}
            className="p-8 rounded-[32px] bg-navy text-white shadow-2xl"
          >
            <div className="text-4xl font-black text-accent mb-2">500+</div>
            <div className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50">Hiring Partners</div>
          </motion.div>
          <motion.div
            whileInView={{ y: [0, -20, 0] }}
            transition={{ duration: 4, repeat: Infinity, delay: 0.5 }}
            className="p-8 rounded-[32px] bg-accent text-navy shadow-2xl"
          >
            <div className="text-4xl font-black mb-2">24/7</div>
            <div className="text-[10px] font-black uppercase tracking-[0.2em] text-navy/50">AI Support</div>
          </motion.div>
          <motion.div
            whileInView={{ y: [0, -20, 0] }}
            transition={{ duration: 5, repeat: Infinity, delay: 1.5 }}
            className="p-8 rounded-[32px] bg-white shadow-2xl border border-border mt-12"
          >
            <div className="text-4xl font-black text-primary mb-2">100%</div>
            <div className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Digital Workflow</div>
          </motion.div>
        </div>
      </div>
    </div>
  </section>
);

const Footer = () => (
  <footer className="bg-navy pt-20 pb-10 text-white overflow-hidden relative">
    <div className="absolute bottom-0 right-0 w-full h-1 bg-gradient-to-r from-accent via-primary to-blue-500" />
    <div className="container mx-auto px-6">
      <div className="grid lg:grid-cols-12 gap-12 mb-20">
        <div className="lg:col-span-5">
          <div className="flex items-center gap-4 mb-8">
            <img src={logo} alt="Portal Logo" className="h-16 w-16 rounded-full bg-white p-1 shadow-2xl shadow-primary/20" />
            <div>
              <h2 className="text-2xl font-black tracking-tighter">PMS PORTAL</h2>
              <p className="text-[10px] font-black text-accent uppercase tracking-widest">Excellence in Placements</p>
            </div>
          </div>
          <p className="text-white/60 text-lg max-w-md leading-relaxed">
            The pioneering AI-led placement management solution empowering the next generation of professional leaders.
          </p>
        </div>

        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-2 gap-8 text-center sm:text-left">
          <div>
            <h4 className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] mb-6 font-display">Staff Panel</h4>
            <ul className="space-y-4 text-sm font-bold opacity-80">
              <li className="hover:text-accent cursor-pointer transition-colors">TPO Dashboard</li>
              <li className="hover:text-accent cursor-pointer transition-colors">Faculty Analytics</li>
              <li className="hover:text-accent cursor-pointer transition-colors">Drive Management</li>
              <li className="hover:text-accent cursor-pointer transition-colors">Reporting</li>
            </ul>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <h4 className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] mb-6 font-display">Support</h4>
            <ul className="space-y-4 text-sm font-bold opacity-80">
              <li className="hover:text-accent cursor-pointer transition-colors">Help Center</li>
              <li className="hover:text-accent cursor-pointer transition-colors">Documentation</li>
              <li className="hover:text-accent cursor-pointer transition-colors">System Status</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="pt-10 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em]">
          © 2025 AI-Powered PMS. All rights reserved.
        </div>
        <div className="flex items-center gap-6">
          <User size={20} className="text-white/20 hover:text-white transition-colors cursor-pointer" />
          <Users size={20} className="text-white/20 hover:text-white transition-colors cursor-pointer" />
          <Zap size={20} className="text-white/20 hover:text-white transition-colors cursor-pointer" />
        </div>
      </div>
    </div>
  </footer>
);

const HowItWorks = () => {
  const steps = [
    {
      title: "DIGITAL IDENTITY",
      desc: "Register and upload your professional credentials to build your AI-ready profile.",
      icon: <User className="text-white" size={24} />,
      gradient: "from-blue-600 to-indigo-600"
    },
    {
      title: "AI OPTIMIZATION",
      desc: "Our neural engines analyze your resume, extracting core competencies and identifying gaps.",
      icon: <Zap className="text-white" size={24} />,
      gradient: "from-indigo-600 to-primary"
    },
    {
      title: "PREDICTIVE PATHS",
      desc: "Get real-time placement probability scores and tailored role recommendations.",
      icon: <TrendingUp className="text-white" size={24} />,
      gradient: "from-primary to-accent"
    },
    {
      title: "CAREER LAUNCH",
      desc: "Connect directly with top-tier hiring partners and manage your recruitment journey.",
      icon: <CheckCircle className="text-white" size={24} />,
      gradient: "from-accent to-emerald-400"
    }
  ];

  return (
    <section id="process" className="py-24 bg-navy text-white relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-w-1 bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
      <div className="container mx-auto px-6 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-20">
          <h3 className="text-[10px] font-black text-accent uppercase tracking-[0.3em] mb-4">The Methodology</h3>
          <h2 className="text-4xl md:text-7xl font-black tracking-tighter mb-6">
            ELEVATE YOUR <span className="text-accent italic">FUTURE</span>
          </h2>
          <p className="text-white/40 font-medium text-lg">A streamlined, data-driven approach to your professional evolution.</p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 relative">
          {/* Connector Line (Desktop) */}
          <div className="hidden lg:block absolute top-[60px] left-[5%] right-[5%] h-px bg-gradient-to-r from-blue-600/0 via-white/10 to-emerald-400/0" />

          {steps.map((step, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.1 }}
              viewport={{ once: true }}
              className="relative p-10 rounded-[40px] bg-white/5 border border-white/10 backdrop-blur-3xl hover:bg-white/10 transition-all group"
            >
              <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${step.gradient} flex items-center justify-center mb-8 shadow-2xl shadow-primary/20 group-hover:scale-110 transition-transform`}>
                {step.icon}
              </div>
              <div className="text-xs font-black text-white/40 mb-2 font-display">STEP 0{i + 1}</div>
              <h3 className="text-2xl font-black tracking-tighter mb-4 group-hover:text-accent transition-colors">{step.title}</h3>
              <p className="text-white/60 font-medium text-sm leading-relaxed">{step.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

const Index = () => {
  useEffect(() => {
    // Smoother scroll behavior for anchors
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
      anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const targetId = this.getAttribute('href');
        if (targetId) {
          const target = document.querySelector(targetId);
          if (target) {
            window.scrollTo({
              top: (target as HTMLElement).offsetTop - 80,
              behavior: 'smooth'
            });
          }
        }
      });
    });
  }, []);

  return (
    <div className="min-h-screen bg-background text-navy selection:bg-accent selection:text-navy overflow-x-hidden">
      <Navbar />
      <main>
        <HeroSection />
        <AboutSection />
        <HowItWorks />
        <FeatureSection />
        <RoleSection />
      </main>
      <Footer />
    </div>
  );
};

export default Index;
