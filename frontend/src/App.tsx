import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import PageTransition from "./components/PageTransition";

import Index from "./pages/Index";
import Login from "./pages/Login";
import SignUp from "./pages/SignUp";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import VerifyEmail from "./pages/VerifyEmail";
import StudentDashboard from "./pages/dashboard/StudentDashboard";
import Profile from "./pages/dashboard/Profile";
import ResumeSkillAnalysis from "./pages/dashboard/ResumeSkillAnalysis";
import PlacementCareer from "./pages/dashboard/PlacementCareer";
import Notifications from "./pages/dashboard/Notifications";
import FacultyFeedback from "./pages/dashboard/student/FacultyFeedback";
import StudentLearningResources from "./pages/dashboard/student/LearningResources";
import ScheduledDrives from "./pages/dashboard/student/ScheduledDrives";
import FacultyDashboard from "./pages/dashboard/faculty/FacultyDashboard";
import FacultyProfile from "./pages/dashboard/faculty/FacultyProfile";
import StudentProgress from "./pages/dashboard/faculty/StudentProgress";
import SkillAnalytics from "./pages/dashboard/faculty/SkillAnalytics";
import LearningResources from "./pages/dashboard/faculty/LearningResources";
import FacultyReports from "./pages/dashboard/faculty/FacultyReports";
import StudentResumes from "./pages/dashboard/faculty/StudentResumes";
import TPODashboard from "./pages/dashboard/tpo/TPODashboard";
import TPOProfile from "./pages/dashboard/tpo/TPOProfile";
import DriveScheduling from "./pages/dashboard/tpo/DriveScheduling";
import TPOAllStudents from "./pages/dashboard/tpo/AllStudents";
import PlacementAnalytics from "./pages/dashboard/tpo/PlacementAnalytics";
import TPOReports from "./pages/dashboard/tpo/TPOReports";
import TPOCommunications from "./pages/dashboard/tpo/TPOCommunications";
import AdminDashboard from "./pages/dashboard/admin/AdminDashboard";
import AdminProfile from "./pages/dashboard/admin/AdminProfile";
import AdminCommunications from "./pages/dashboard/admin/AdminCommunications";
import UserManagement from "./pages/dashboard/admin/UserManagement";
import RolesManagement from "./pages/dashboard/admin/RolesManagement";
import SystemLogs from "./pages/dashboard/admin/SystemLogs";
import AdminSettings from "./pages/dashboard/admin/AdminSettings";
import TPOShortlistedStudents from "./pages/dashboard/tpo/ShortlistedStudents";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const AnimatedRoutes = () => {
  const location = useLocation();

  useEffect(() => {
    const applyTheme = () => {
      const theme = localStorage.getItem('pms_theme') || 'light';
      const isAdminPath = location.pathname.startsWith('/admin') || location.pathname.startsWith('/dashboard/admin');

      if (theme === 'dark' && isAdminPath) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    };

    applyTheme();
    window.addEventListener('pms_config_updated', applyTheme);
    return () => window.removeEventListener('pms_config_updated', applyTheme);
  }, [location.pathname]);

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<PageTransition><Index /></PageTransition>} />
        <Route path="/login/:role" element={<PageTransition><Login /></PageTransition>} />
        <Route path="/signup" element={<PageTransition><SignUp /></PageTransition>} />
        <Route path="/verify-email" element={<PageTransition><VerifyEmail /></PageTransition>} />
        <Route path="/forgot-password" element={<PageTransition><ForgotPassword /></PageTransition>} />
        <Route path="/reset-password/:token" element={<PageTransition><ResetPassword /></PageTransition>} />

        {/* Student Dashboard Routes */}
        <Route path="/dashboard/student" element={<PageTransition><StudentDashboard /></PageTransition>} />
        <Route path="/dashboard/student/profile" element={<PageTransition><Profile /></PageTransition>} />
        <Route path="/dashboard/student/resume-skills" element={<PageTransition><ResumeSkillAnalysis /></PageTransition>} />
        <Route path="/dashboard/student/placement-career" element={<PageTransition><PlacementCareer /></PageTransition>} />
        <Route path="/dashboard/student/notifications" element={<PageTransition><Notifications /></PageTransition>} />
        <Route path="/dashboard/student/faculty-feedback" element={<PageTransition><FacultyFeedback /></PageTransition>} />
        <Route path="/dashboard/student/learning-resources" element={<PageTransition><StudentLearningResources /></PageTransition>} />
        <Route path="/dashboard/student/scheduled-drives" element={<PageTransition><ScheduledDrives /></PageTransition>} />

        {/* Faculty Dashboard Routes */}
        <Route path="/dashboard/faculty" element={<PageTransition><FacultyDashboard /></PageTransition>} />
        <Route path="/dashboard/faculty/profile" element={<PageTransition><FacultyProfile /></PageTransition>} />
        <Route path="/dashboard/faculty/student-progress" element={<PageTransition><StudentProgress /></PageTransition>} />
        <Route path="/dashboard/faculty/resumes" element={<PageTransition><StudentResumes /></PageTransition>} />
        <Route path="/dashboard/faculty/skill-analytics" element={<PageTransition><SkillAnalytics /></PageTransition>} />
        <Route path="/dashboard/faculty/learning-resources" element={<PageTransition><LearningResources /></PageTransition>} />
        <Route path="/dashboard/faculty/reports" element={<PageTransition><FacultyReports /></PageTransition>} />

        {/* TPO Dashboard Routes */}
        <Route path="/dashboard/tpo" element={<PageTransition><TPODashboard /></PageTransition>} />
        <Route path="/dashboard/tpo/profile" element={<PageTransition><TPOProfile /></PageTransition>} />
        <Route path="/dashboard/tpo/students" element={<PageTransition><TPOAllStudents /></PageTransition>} />
        <Route path="/dashboard/tpo/drives" element={<PageTransition><DriveScheduling /></PageTransition>} />
        <Route path="/dashboard/tpo/analytics" element={<PageTransition><PlacementAnalytics /></PageTransition>} />
        <Route path="/dashboard/tpo/communications" element={<PageTransition><TPOCommunications /></PageTransition>} />
        <Route path="/dashboard/tpo/reports" element={<PageTransition><TPOReports /></PageTransition>} />
        <Route path="/dashboard/tpo/shortlisted" element={<PageTransition><TPOShortlistedStudents /></PageTransition>} />

        {/* Admin Dashboard Routes */}
        <Route path="/admin/dashboard" element={<PageTransition><AdminDashboard /></PageTransition>} />
        <Route path="/dashboard/admin" element={<PageTransition><AdminDashboard /></PageTransition>} />
        <Route path="/admin/profile" element={<PageTransition><AdminProfile /></PageTransition>} />
        <Route path="/admin/communications" element={<PageTransition><AdminCommunications /></PageTransition>} />
        <Route path="/admin/users" element={<PageTransition><UserManagement /></PageTransition>} />
        <Route path="/admin/roles" element={<PageTransition><RolesManagement /></PageTransition>} />
        <Route path="/admin/logs" element={<PageTransition><SystemLogs /></PageTransition>} />
        <Route path="/admin/settings" element={<PageTransition><AdminSettings /></PageTransition>} />

        <Route path="*" element={<PageTransition><NotFound /></PageTransition>} />
      </Routes>
    </AnimatePresence>
  );
};

import { useEffect } from "react";

const App = () => {
  useEffect(() => {
    // Initial fetch to sync localStorage with DB
    fetch('/api/admin/config')
      .then(res => res.json())
      .then(data => {
        if (data?.config?.theme) {
          localStorage.setItem('pms_theme', data.config.theme);
          window.dispatchEvent(new Event('pms_config_updated'));
        }
      })
      .catch(() => { });
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AnimatedRoutes />
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
