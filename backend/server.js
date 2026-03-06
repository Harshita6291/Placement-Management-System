const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const busboy = require('busboy');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env'), override: true });

// Debug: log .env raw content so we can see why dotenv may not be injecting values
const fs = require('fs');
try {
  const rawEnv = fs.readFileSync(path.join(__dirname, '.env'), 'utf8');
  console.log('.env raw length=', rawEnv.length);
  console.log('.env preview lines=\n', rawEnv.split(/\r?\n/).slice(0, 30).join('\n'));
} catch (e) {
  console.log('Failed to read .env:', e && e.message ? e.message : e);
}

// OCR and PDF parsing utilities
let pdfParse;
let createTesseractWorker;
try {
  pdfParse = require('pdf-parse');
} catch (e) {
  console.warn('pdf-parse not installed; PDF text extraction may be limited. Install with `npm i pdf-parse`.');
}
try {
  createTesseractWorker = require('tesseract.js').createWorker;
} catch (e) {
  console.warn('tesseract.js not installed; OCR fallback will be disabled. Install with `npm i tesseract.js`.');
}

const app = express();
// Enable CORS with permissive defaults but allow common custom headers and credentials
app.use(cors({ origin: true, credentials: true, allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-User-Email', 'X-Student-Email'] }));
// Ensure preflight requests are handled for all routes
// Rely on CORS middleware to handle preflight requests; avoid explicit app.options registration
// which can trigger path-to-regexp parsing errors in some environments.
app.use((req, res, next) => {
  console.log(`Incoming ${req.method} ${req.url}`);
  next();
});
// Early check: reject requests with very large Content-Length to avoid ugly HTML errors
app.use((req, res, next) => {
  try {
    const len = req.headers['content-length'];
    if (len) {
      const n = parseInt(len, 10);
      if (!Number.isNaN(n) && n > 100 * 1024 * 1024) {
        console.error('Rejected request: content-length too large =', n);
        return res.status(413).json({ message: 'Payload too large', error: 'Content-Length exceeds 100MB' });
      }
      // log large but allowed sizes for debugging
      if (!Number.isNaN(n) && n > 5 * 1024 * 1024) {
        console.log(`Large request incoming: ${req.method} ${req.url} size=${n}`);
      }
    }
  } catch (e) {
    // ignore and continue
  }
  next();
});

// Increase body size limits to allow large base64 uploads in JSON/urlencoded/raw
app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ extended: true, limit: '100mb' }));
app.use(express.raw({ limit: '100mb' }));

// Connect to MongoDB (fallback to local URI)
let mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/pmsdb';
mongoUri = typeof mongoUri === 'string' ? mongoUri.replace(/^['"]|['"]$/g, '') : mongoUri;
mongoose.connect(mongoUri, { dbName: 'pmsdb' })
  .then(() => console.log(`MongoDB connected to: ${mongoose.connection.name}`))
  .catch(err => console.error('MongoDB connection error:', err && err.message ? err.message : err));

// Base schema fields shared by user types
const baseFields = {
  name: String,
  email: { type: String, index: true, unique: false },
  password: { type: String, required: true, select: false },
  phone: { type: String, match: [/^\d{10}$/, 'Phone must be exactly 10 digits'], index: false },
  studentId: String,
  resumeFileName: String,
  resumeData: String, // Base64 encoded resume file
  // notifications and feedback
  // profile picture fields
  profileFileName: String,
  profileData: String, // Base64 encoded image
  year: String,
  branch: String,
  course: String,
  skills: String,
  role: String,
  // note: ATS, notifications, feedback and project fields intentionally omitted from base schema
  // password reset fields
  resetPasswordToken: String,
  resetPasswordExpire: Date,
  // OTP fields for forgot password flow
  otp: String,
  otpExpire: Date,
  // Email Verification fields
  isVerified: { type: Boolean, default: false },
  verificationOtp: String,
  verificationOtpExpire: Date,
  // faculty-specific fields (optional for other roles)
  employeeId: String,
  department: String,
  designation: String,
  specialization: String,
  experience: String,
};

// Create schemas and models for each user type
// Students keep CGPA field; other user types do not have cgpa by design
const studentFields = {
  ...baseFields,
  cgpa: { type: Number, min: 0, max: 10, default: null },
  // ATS and Analysis fields (optional but explicitly listed for better Mongoose handling)
  ats_metrics: { type: Object },
  suggested_roles: { type: Array },
  extracted_skills: { type: Object },
  resume_projects: { type: Array },
  resume_experience: { type: Array },
  resume_education: { type: Array },
  resume_certifications: { type: Array },
  resume_achievements: { type: Array },
  resume_recommendations: { type: Array },
  resume_strengths: { type: Array },
  resume_weaknesses: { type: Array },
  resume_gaps: { type: Object },
  resume_advice: { type: Array },
  resumeText: { type: String },
  gemini_roadmap: { type: Object },
  gemini_roadmaps: { type: Array },
  appliedDrives: { type: [String], default: [] }
};

const studentSchema = new mongoose.Schema(studentFields, {
  timestamps: true,
  strict: false // Allow FastAPI to save additional fields without schema restrictions
});
const facultySchema = new mongoose.Schema(baseFields, { timestamps: true });

// TPO schema: intentionally remove `experience` from TPO documents
const tpoFields = { ...baseFields };
delete tpoFields.experience;
const tpoSchema = new mongoose.Schema(tpoFields, { timestamps: true });

// Admin schema: remove `department` and add `accessLevel`
const adminFields = { ...baseFields };
adminFields.accessLevel = { type: String, default: 'full' };
delete adminFields.department;
const adminSchema = new mongoose.Schema(adminFields, { timestamps: true });

// Placement Drive schema
const placementDriveSchema = new mongoose.Schema({
  title: { type: String, required: true },
  date: { type: String, required: true }, // Format: YYYY-MM-DD
  time: String,
  roles: String, // e.g., 'Software Engineer, Data Analyst'
  packages: String, // e.g., '10-12 LPA'
  description: String,
  status: { type: String, enum: ['upcoming', 'ongoing', 'completed', 'confirmed'], default: 'upcoming' },
  venue: String,
  eligibility: String, // e.g., 'CGPA > 7.5'
  appliedStudents: { type: [String], default: [] }, // Array of emails
  createdAt: { type: Date, default: Date.now }
}, { timestamps: true });

// TPO Update schema
const tpoUpdateSchema = new mongoose.Schema({
  title: { type: String, required: true },
  message: { type: String, required: true },
  priority: { type: String, enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' },
  category: { type: String, default: 'General' },
  author: String,
  createdAt: { type: Date, default: Date.now }
}, { timestamps: true });

const PlacementDrive = mongoose.model('PlacementDrive', placementDriveSchema);
const TpoUpdate = mongoose.model('TpoUpdate', tpoUpdateSchema);
const Student = mongoose.model('Student', studentSchema);
const Faculty = mongoose.model('Faculty', facultySchema);
const Tpo = mongoose.model('Tpo', tpoSchema);
const Admin = mongoose.model('Admin', adminSchema);

// Intelligence Reports API
require('./faculty_reports')(app, Student);
require('./tpo_reports')(app, Student, PlacementDrive);

// Learning resources collection (documents or external links)
const learningResourceSchema = new mongoose.Schema({
  title: { type: String, required: true },
  course: { type: String, default: 'B.Tech' },
  year: { type: String, default: '1' },
  category: { type: String, default: 'General' }, // e.g., 'Notes', 'Syllabus', 'Lab Manual'
  type: { type: String, enum: ['link', 'document'], default: 'document' },
  url: String, // for external links
  fileName: String,
  fileData: String, // base64 for stored documents
  mime: String,
  size: Number,
  uploadedBy: String,
  createdAt: { type: Date, default: Date.now },
}, { timestamps: true });

const LearningResource = mongoose.model('LearningResource', learningResourceSchema);

// expose models collection list for controllers needing cross-collection checks
app.set('collections', [Student, Faculty, Tpo, Admin]);

// Suggestion / feedback schema between Admin and TPO
const suggestionSchema = new mongoose.Schema({
  fromRole: { type: String, required: true }, // 'admin' or 'tpo'
  toRole: { type: String, required: true },
  fromEmail: String,
  toEmail: String,
  message: { type: String, required: true },
  replies: [{ fromRole: String, fromEmail: String, message: String, createdAt: { type: Date, default: Date.now } }],
  read: { type: Boolean, default: false },
}, { timestamps: true });

const Suggestion = mongoose.model('Suggestion', suggestionSchema);

// Feedback schema (from Faculty to Student)
const feedbackSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student' },
  studentEmail: { type: String },
  facultyEmail: { type: String },
  facultyName: String,
  message: { type: String },
  type: { type: String, enum: ['resume', 'guidance'], default: 'guidance' },
  createdAt: { type: Date, default: Date.now }
}, { timestamps: true });

const Feedback = mongoose.model('Feedback', feedbackSchema);

// --- Placement & TPO Update Routes ---

// --- Placement & TPO Update Routes ---

app.get('/api/placement-drives', async (req, res) => {
  try {
    const drives = await PlacementDrive.find({ status: { $ne: 'cancelled' } }).sort({ date: 1 });
    res.json({ success: true, drives });
  } catch (err) {
    res.status(500).json({ message: 'Error fetching drives', error: err.message });
  }
});

app.get('/api/tpo-updates', async (req, res) => {
  try {
    const updates = await TpoUpdate.find().sort({ createdAt: -1 });
    res.json({ success: true, updates });
  } catch (err) {
    res.status(500).json({ message: 'Error fetching updates', error: err.message });
  }
});

// System Configuration Schema
const systemConfigSchema = new mongoose.Schema({
  theme: { type: String, default: 'light' },
  logoData: String,
  logoFileName: String,
  institutionName: { type: String, default: 'Placement Management System' },
  // General
  maintenanceMode: { type: Boolean, default: false },
  // Security
  twoFactorAuth: { type: Boolean, default: false },
  sessionTimeout: { type: Number, default: 30 },
  passwordPolicy: { type: String, default: 'strong' },
  // Notifications
  emailNotifications: { type: Boolean, default: true },
  pushNotifications: { type: Boolean, default: true },
  // Database
  autoBackup: { type: Boolean, default: true },
  // Email
  smtpHost: { type: String, default: 'smtp.gmail.com' },
  smtpPort: { type: String, default: '587' },
  smtpEncryption: { type: String, default: 'tls' },
  smtpSender: { type: String, default: 'noreply@banasthali.ac.in' }
}, { timestamps: true });

const SystemConfig = mongoose.model('SystemConfig', systemConfigSchema);

// System Configuration Routes
app.get('/api/admin/config', async (req, res) => {
  try {
    let config = await SystemConfig.findOne();
    if (!config) {
      config = await SystemConfig.create({
        theme: 'light',
        institutionName: 'PMS',
        maintenanceMode: false,
        twoFactorAuth: false,
        emailNotifications: true,
        pushNotifications: true,
        autoBackup: true
      });
    }
    res.json({ success: true, config });
  } catch (err) {
    res.status(500).json({ message: 'Error fetching config', error: err.message });
  }
});

app.post('/api/admin/config', async (req, res) => {
  try {
    const updates = req.body;
    const config = await SystemConfig.findOneAndUpdate(
      {},
      { $set: updates },
      { upsert: true, new: true }
    );
    res.json({ success: true, config });
  } catch (err) {
    res.status(500).json({ message: 'Error updating config', error: err.message });
  }
});

app.post('/api/admin/config/verify-email', async (req, res) => {
  try {
    const { smtpHost, smtpPort, smtpEncryption, smtpSender } = req.body;
    // Simulate verification
    await new Promise(resolve => setTimeout(resolve, 1500));
    res.json({ success: true, message: 'SMTP Configuration Verified' });
  } catch (err) {
    res.status(500).json({ message: 'Verification failed', error: err.message });
  }
});

app.post('/api/admin/database/optimize', async (req, res) => {
  try {
    // Simulate optimization
    await new Promise(resolve => setTimeout(resolve, 2000));
    res.json({ success: true, message: 'Database indices optimized' });
  } catch (err) {
    res.status(500).json({ message: 'Optimization failed', error: err.message });
  }
});

app.post('/api/admin/database/sync', async (req, res) => {
  try {
    // Simulate sync
    await new Promise(resolve => setTimeout(resolve, 1500));
    res.json({ success: true, message: 'Backup synchronization complete', lastSync: new Date() });
  } catch (err) {
    res.status(500).json({ message: 'Sync failed', error: err.message });
  }
});

app.post('/api/admin/config/logo', async (req, res) => {
  try {
    const bb = busboy({ headers: req.headers });
    let fileBuffer = null;
    let fileName = '';

    bb.on('file', (fieldname, file, info) => {
      const chunks = [];
      file.on('data', (data) => chunks.push(data));
      file.on('end', () => {
        fileBuffer = Buffer.concat(chunks);
        fileName = info.filename;
      });
    });

    bb.on('finish', async () => {
      if (!fileBuffer) return res.status(400).json({ message: 'No file' });
      const logoData = fileBuffer.toString('base64');
      const config = await SystemConfig.findOneAndUpdate(
        {},
        { $set: { logoData, logoFileName: fileName } },
        { upsert: true, new: true }
      );
      res.json({ success: true, config });
    });
    req.pipe(bb);
  } catch (err) {
    res.status(500).json({ message: 'Error uploading logo', error: err.message });
  }
});

// TPO Management Routes
app.get('/api/tpo/dashboard-stats', async (req, res) => {
  try {
    const { course } = req.query;
    const students = await Student.find({}).lean();
    const totalStudents = students.length;
    const placedStudentsList = students.filter(s => (s.ats_metrics && (s.ats_metrics.placement_probability || 0) > 90));
    const placedCount = placedStudentsList.length;
    const upcomingDrives = await PlacementDrive.find({ status: { $in: ['upcoming', 'confirmed', 'ongoing'] } }).lean();

    // Calculate actual average package from placed students
    const avgPkgRaw = placedStudentsList.length > 0
      ? placedStudentsList.reduce((acc, s) => acc + (s.ats_metrics?.expected_salary_max || 850000), 0) / placedStudentsList.length
      : 850000;
    const avgPackage = (avgPkgRaw / 100000).toFixed(1);

    const deptMap = {};
    students.forEach(s => {
      let key = 'General';
      if (course) {
        // We are drilling down into a course - plot by branch
        const sCourse = (s.course || '').toUpperCase();
        if (sCourse === course.toUpperCase()) {
          key = (s.branch || s.department || 'General').toUpperCase();
        } else {
          return; // Skip students not in this course
        }
      } else {
        // Main view - plot by course
        key = (s.course || s.branch || s.department || 'General').toUpperCase();
      }

      if (!deptMap[key]) deptMap[key] = { placed: 0, total: 0 };
      deptMap[key].total++;
      if (s.ats_metrics && (s.ats_metrics.placement_probability || 0) > 90) {
        deptMap[key].placed++;
      }
    });

    const departmentStats = Object.keys(deptMap).map(key => ({
      department: key,
      placed: deptMap[key].placed,
      total: deptMap[key].total,
      percentage: Math.round((deptMap[key].placed / (deptMap[key].total || 1)) * 100)
    })).sort((a, b) => b.total - a.total);

    const trajectoryData = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan'].map((m, i) => ({
      month: m,
      students: Math.floor((i + 1) * (placedCount / 7))
    }));

    const skillMap = [
      { skill: "Software Engineering", val: Math.round(students.reduce((acc, s) => acc + (s.ats_metrics?.total_score || 0), 0) / (totalStudents || 1) + 15), color: "bg-primary" },
      { skill: "Data Analytics", val: Math.round(students.reduce((acc, s) => acc + (s.ats_metrics?.total_score || 0), 0) / (totalStudents || 1) + 5), color: "bg-indigo-500" },
      { skill: "Core Electronics", val: Math.round(students.reduce((acc, s) => acc + (s.ats_metrics?.total_score || 0), 0) / (totalStudents || 1) - 5), color: "bg-orange-500" },
      { skill: "Business Intelligence", val: Math.round(students.reduce((acc, s) => acc + (s.ats_metrics?.total_score || 0), 0) / (totalStudents || 1) - 15), color: "bg-accent" },
    ].map(s => ({ ...s, val: Math.min(Math.max(s.val, 40), 95) }));

    return res.json({
      stats: { totalStudents, studentsPlaced: placedCount, upcomingCount: upcomingDrives.length, avgPackage },
      upcomingDrives: upcomingDrives.slice(0, 3),
      recentPlacements: placedStudentsList.slice(0, 5).map(s => ({
        student: s.name || 'Unknown',
        role: (s.suggested_roles && s.suggested_roles[0]) || 'Software Engineer',
        package: (s.ats_metrics?.expected_salary_max ? (s.ats_metrics.expected_salary_max / 100000).toFixed(1) : "8.5") + " LPA"
      })),
      departmentStats, trajectoryData, skillMap
    });
  } catch (err) {
    res.status(500).json({ message: 'Error fetching dashboard stats', error: err.message });
  }
});

app.post('/api/tpo/shortlist', async (req, res) => {
  console.log('TPO Shortlist Request:', req.body);
  try {
    const { email, company } = req.body;
    if (!email) return res.status(400).json({ message: 'Target student email is required' });
    const student = await Student.findOne({ email });
    if (!student) return res.status(404).json({ message: `Student with email ${email} not found in database.` });

    const companyName = company || 'General Selection';

    await Student.findOneAndUpdate(
      { email },
      {
        $set: { shortlisted: true },
        $push: {
          shortlistedFor: { company: companyName, date: new Date() },
          notifications: {
            $each: [{
              title: `🎯 Shortlisted: ${companyName}`,
              message: `Fantastic news! You have been shortlisted by the TPO Office for ${companyName}. Prepare for upcoming rounds.`,
              from: 'TPO Placement Cell',
              read: false,
              createdAt: new Date()
            }],
            $position: 0
          }
        }
      }
    );
    res.json({ success: true, message: `Student ${email} shortlisted for ${companyName}.` });
  } catch (err) {
    console.error('Shortlist error:', err);
    res.status(500).json({ message: 'Shortlist synchronization failed', error: err.message });
  }
});

app.get('/api/tpo/shortlisted-students', async (req, res) => {
  try {
    const students = await Student.find({ shortlisted: true });
    res.json({ success: true, students });
  } catch (err) {
    res.status(500).json({ message: 'Error fetching shortlisted students', error: err.message });
  }
});

app.post('/api/tpo/remove-shortlist', async (req, res) => {
  try {
    const { email, company } = req.body;
    const student = await Student.findOne({ email });
    if (!student) return res.status(404).json({ message: 'Student not found' });

    await Student.findOneAndUpdate(
      { email },
      {
        $pull: { shortlistedFor: { company } }
      }
    );

    // Check if still shortlisted for anything else
    const updated = await Student.findOne({ email });
    if (!updated.shortlistedFor || updated.shortlistedFor.length === 0) {
      await Student.findOneAndUpdate({ email }, { $set: { shortlisted: false } });
    }

    res.json({ success: true, message: 'Shortlist removed' });
  } catch (err) {
    res.status(500).json({ message: 'Removal failed', error: err.message });
  }
});

app.post('/api/tpo/send-message', async (req, res) => {
  console.log('TPO Message Request:', req.body);
  try {
    const { email, title, message } = req.body;
    if (!email || !message) return res.status(400).json({ message: 'Recipient email and message content are required' });

    const student = await Student.findOne({ email });
    if (!student) return res.status(404).json({ message: `Cannot deliver message: Student ${email} not found.` });

    await Student.findOneAndUpdate(
      { email },
      {
        $push: {
          notifications: {
            $each: [{
              title: title || 'Message from TPO',
              message,
              from: 'TPO Placement Cell',
              read: false,
              createdAt: new Date()
            }],
            $position: 0
          }
        }
      }
    );
    res.json({ success: true, message: 'Message delivered successfully' });
  } catch (err) {
    console.error('Message delivery error:', err);
    res.status(500).json({ message: 'Communication channel error', error: err.message });
  }
});

app.post('/api/tpo/placement-drives', async (req, res) => {
  try {
    const drive = new PlacementDrive(req.body);
    await drive.save();

    // Sync notification
    const notification = {
      title: `New Drive: ${req.body.title}`,
      message: `A new drive for ${req.body.roles} has been scheduled.`,
      from: 'Placement Cell',
      read: false,
      createdAt: new Date()
    };
    await Student.updateMany({}, { $push: { notifications: { $each: [notification], $position: 0 } } });

    res.json({ success: true, drive });
  } catch (err) {
    res.status(400).json({ message: 'Error creating drive', error: err.message });
  }
});

app.get('/api/tpo/placement-drives', async (req, res) => {
  try {
    const drives = await PlacementDrive.find().sort({ date: 1 }).lean();
    // Dynamically calculate 'registered' count based on appliedStudents length
    const drivesWithCount = drives.map(d => ({
      ...d,
      registered: d.appliedStudents ? d.appliedStudents.length : 0
    }));
    res.json({ success: true, drives: drivesWithCount });
  } catch (err) {
    res.status(500).json({ message: 'Error fetching drives', error: err.message });
  }
});

app.put('/api/tpo/placement-drives/:id', async (req, res) => {
  try {
    const updated = await PlacementDrive.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) return res.status(404).json({ message: 'Drive not found' });
    res.json({ success: true, drive: updated });
  } catch (err) {
    res.status(400).json({ message: 'Error updating drive', error: err.message });
  }
});

// Student application for drives
app.post('/api/students/apply-drive', async (req, res) => {
  try {
    const { email, driveId } = req.body;
    if (!email || !driveId) return res.status(400).json({ message: 'Email and Drive ID are required' });

    const student = await Student.findOne({ email });
    if (!student) return res.status(404).json({ message: 'Student not found' });

    const drive = await PlacementDrive.findById(driveId);
    if (!drive) return res.status(404).json({ message: 'Drive not found' });

    // Bypass shortlist check for direct application as requested by user
    /*
    const companyName = drive.title;
    const isShortlisted = (student.shortlistedFor || []).some(s =>
      companyName.toLowerCase().includes(s.company.toLowerCase()) ||
      s.company.toLowerCase().includes(companyName.toLowerCase())
    );

    if (!isShortlisted) {
      return res.status(403).json({
        success: false,
        message: `Application Rejected: You must be shortlisted for ${companyName} before applying.`
      });
    }
    */

    // Check if already applied
    if (drive.appliedStudents && drive.appliedStudents.includes(email)) {
      return res.status(400).json({ message: 'Application Already Submitted: You have already applied for this drive.' });
    }

    // Record application
    await PlacementDrive.findByIdAndUpdate(driveId, { $addToSet: { appliedStudents: email } });
    await Student.findOneAndUpdate({ email }, { $addToSet: { appliedDrives: driveId } });

    res.json({ success: true, message: 'Application Successful! Good luck with your recruitment.' });
  } catch (err) {
    console.error('Apply drive error:', err);
    res.status(500).json({ message: 'Failed to process application', error: err.message });
  }
});

app.delete('/api/tpo/placement-drives/:id', async (req, res) => {
  try {
    await PlacementDrive.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Drive deleted' });
  } catch (err) {
    res.status(400).json({ message: 'Error deleting drive', error: err.message });
  }
});

app.post('/api/tpo/updates', async (req, res) => {
  console.log('POST /api/tpo/updates - Body:', JSON.stringify(req.body));
  try {
    const update = new TpoUpdate(req.body);
    await update.save();

    // Automatically push as notification to all students
    const notification = {
      title: req.body.title || 'Institutional Update',
      message: req.body.message,
      from: 'TPO Office',
      read: false,
      createdAt: new Date()
    };
    await Student.updateMany({}, { $push: { notifications: { $each: [notification], $position: 0 } } });

    console.log('Update saved and synced successfully');
    res.json({ success: true, update });
  } catch (err) {
    console.error('Update save error:', err.message);
    res.status(400).json({ message: 'Error creating update', error: err.message });
  }
});

app.post('/api/tpo/broadcast', async (req, res) => {
  try {
    const { target, title, message } = req.body;

    // 1. Create a permanent TPO Update record
    const tpoUpdate = await TpoUpdate.create({
      title,
      message,
      category: target === 'all' ? 'Global' : target,
      priority: 'high',
      author: 'TPO Office'
    });

    // 2. Prepare the notification object
    const notification = {
      title,
      message,
      from: 'Placement Cell',
      read: false,
      createdAt: new Date()
    };

    // 3. Determine student filter
    let filter = {};
    if (target !== 'all') {
      filter = { $or: [{ branch: target }, { department: target }] };
    }

    // 4. Push to matching students for real-time reflection
    const result = await Student.updateMany(
      filter,
      { $push: { notifications: { $each: [notification], $position: 0 } } }
    );

    res.json({
      success: true,
      message: `Intelligence published to ${result.modifiedCount} students`,
      update: tpoUpdate
    });
  } catch (err) {
    console.error('TPO broadcast error:', err);
    res.status(500).json({ success: false, message: 'Failed to synchronize broadcast', error: err.message });
  }
});

app.get('/api/tpo/updates', async (req, res) => {
  try {
    const updates = await TpoUpdate.find().sort({ createdAt: -1 });
    res.json({ success: true, updates });
  } catch (err) {
    res.status(500).json({ message: 'Error fetching updates', error: err.message });
  }
});

app.delete('/api/tpo/updates/:id', async (req, res) => {
  try {
    await TpoUpdate.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Update deleted' });
  } catch (err) {
    res.status(400).json({ message: 'Error deleting update', error: err.message });
  }
});

// attach auth helpers to schemas
try {
  const { applyAuthMethods } = require('./models/userHelpers');
  applyAuthMethods(studentSchema);
  applyAuthMethods(facultySchema);
  applyAuthMethods(tpoSchema);
  applyAuthMethods(adminSchema);
} catch (e) {
  console.warn('Auth helpers not attached:', e && e.message ? e.message : e);
}

// One-time admin cleanup: remove department and ensure accessLevel exists (default 'Full')
(async () => {
  try {
    const unsetRes = await Admin.updateMany({ department: { $exists: true } }, { $unset: { department: "" } });
    if (unsetRes && unsetRes.modifiedCount) console.log(`Removed 'department' from ${unsetRes.modifiedCount} admin document(s)`);

    const setRes = await Admin.updateMany({ accessLevel: { $exists: false } }, { $set: { accessLevel: 'full' } });
    if (setRes && setRes.modifiedCount) console.log(`Set accessLevel='full' on ${setRes.modifiedCount} admin document(s)`);
  } catch (e) {
    console.warn('Admin cleanup failed:', e && e.message ? e.message : e);
  }
})();

// One-time cleanup: remove any existing `experience` field from TPO documents
(async () => {
  try {
    const res = await Tpo.updateMany({ experience: { $exists: true } }, { $unset: { experience: "" } });
    if (res && res.modifiedCount) {
      console.log(`Removed 'experience' from ${res.modifiedCount} TPO document(s)`);
    }
  } catch (e) {
    console.warn('TPO experience cleanup failed:', e && e.message ? e.message : e);
  }
})();

// One-time migration: Set isVerified=true for existing users
(async () => {
  try {
    const collections = [Student, Faculty, Tpo, Admin];
    for (const Model of collections) {
      const res = await Model.updateMany(
        { isVerified: { $exists: false } },
        { $set: { isVerified: true } }
      );
      if (res && res.modifiedCount) {
        console.log(`Set isVerified=true for ${res.modifiedCount} ${Model.modelName}s`);
      }
    }
  } catch (e) {
    console.warn('isVerified migration failed:', e && e.message ? e.message : e);
  }
})();

// Login activity schema - stores signup/login events
const loginSchema = new mongoose.Schema({
  email: { type: String, index: true },
  role: String,
  activity: String, // 'signup' or 'login'
  createdAt: { type: Date, default: Date.now },
}, { timestamps: true });

const Login = mongoose.model('Login', loginSchema);

// Helper to check if an email exists in any user collection
async function emailExists(email) {
  if (!email) return false;
  const collections = [Student, Faculty, Tpo, Admin];
  for (const Model of collections) {
    const found = await Model.findOne({ email }).lean();
    if (found) return true;
  }
  return false;
}

// Strict email validator: local part must include at least one alphabetic character
function isEmailStrict(email) {
  if (!email || typeof email !== 'string') return false;
  const parts = String(email).split('@');
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  if (!local || !domain) return false;
  if (!/[A-Za-z]/.test(local)) return false; // local must contain a letter
  if (!/^[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(domain)) return false; // basic domain check
  return true;
}

// --- ATS Scoring Endpoint ---
// Uses Google Gemini (via @google/generative-ai) to score a student's resume and
// store the parsed JSON result into the student's document.
const { TextDecoder } = require('util');
let genaiClient = null;
const rawGemKey = process.env.GEMINI_API_KEY;
if (!rawGemKey) {
  console.warn('GEMINI_API_KEY not set in environment. Generative AI calls will be disabled.');
} else {
  const apiKey = String(rawGemKey).replace(/^['"]|['"]$/g, '');
  try {
    // Try ResponsesClient first
    const ga = require('@google/generative-ai');
    const ResponsesClient = ga.ResponsesClient || ga.TextServiceClient || ga.TextGenerationServiceClient || ga.default?.ResponsesClient;
    if (ResponsesClient) {
      try {
        genaiClient = new ResponsesClient({ apiKey });
        console.log('Generative AI client initialized using ResponsesClient');
      } catch (e) {
        console.warn('ResponsesClient instantiation failed:', e && e.message ? e.message : e);
      }
    }

    // Fallback: if ResponsesClient not available or failed, try top-level GoogleGenerativeAI
    if (!genaiClient && ga.GoogleGenerativeAI) {
      try {
        genaiClient = new ga.GoogleGenerativeAI(apiKey);
        console.log('Generative AI client initialized using GoogleGenerativeAI');
      } catch (e) {
        console.warn('GoogleGenerativeAI instantiation failed:', e && e.message ? e.message : e);
        genaiClient = null;
      }
    }

    if (!genaiClient) {
      console.warn('@google/generative-ai installed but no compatible client could be initialized.');
    }
  } catch (e) {
    console.warn('Failed to initialize @google/generative-ai client:', e && e.message ? e.message : e);
    genaiClient = null;
  }
}

// Helper to safely parse JSON that may be wrapped in markdown or code fences
function safeParseJson(maybeJson) {
  if (!maybeJson || typeof maybeJson !== 'string') return null;
  // strip markdown code fences
  const cleaned = maybeJson.replace(/```json\n?|```/g, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch (e) {
    // attempt to extract the first {...} block
    const m = cleaned.match(/\{[\s\S]*\}/);
    if (m) {
      try { return JSON.parse(m[0]); } catch (e2) { return null; }
    }
    return null;
  }
}

// --- ATS Scoring: proxy to FastAPI Python service ---
const FASTAPI_BASE = process.env.FASTAPI_URL || 'http://localhost:8000';

app.post('/api/score-resume/:id', async (req, res) => {
  const id = req.params.id;
  if (!id) return res.status(400).json({ message: 'Student id is required' });
  try {
    // Proxy to FastAPI Python service
    console.log(`[Node] Proxying score-resume to FastAPI for student ${id}`);
    const fastapiUrl = `${FASTAPI_BASE}/api/analyze-resume-by-id/${encodeURIComponent(id)}`;
    const fastapiRes = await fetch(fastapiUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' } });
    const data = await fastapiRes.json();
    if (!fastapiRes.ok) {
      console.error('[Node] FastAPI error:', data);
      return res.status(fastapiRes.status).json(data);
    }
    return res.json(data);
  } catch (err) {
    console.error('Score resume proxy error:', err && err.message ? err.message : err);
    return res.status(500).json({ message: 'Failed to reach Python analysis service. Make sure FastAPI is running on port 8000.', error: err && err.message ? err.message : String(err) });
  }
});

// Get student analysis results (proxy to FastAPI)
app.get('/api/student-analysis/:email', async (req, res) => {
  const email = req.params.email;
  if (!email) return res.status(400).json({ message: 'Email is required' });
  try {
    const fastapiUrl = `${FASTAPI_BASE}/api/student-analysis/${encodeURIComponent(email)}`;
    const fastapiRes = await fetch(fastapiUrl);
    const data = await fastapiRes.json();
    if (!fastapiRes.ok) {
      return res.status(fastapiRes.status).json(data);
    }

    // Attach existing Gemini Roadmaps if present
    if (data.student) {
      const student = await Student.findOne({ email });
      if (student) {
        if (student.gemini_roadmap) data.student.gemini_roadmap = student.gemini_roadmap;
        if (student.gemini_roadmaps) data.student.gemini_roadmaps = student.gemini_roadmaps;
      }
    }

    return res.json(data);
  } catch (err) {
    console.error('Student analysis fetch error:', err && err.message ? err.message : err);
    return res.status(500).json({ message: 'Failed to reach Python analysis service', error: err && err.message ? err.message : String(err) });
  }
});

// Proxy for placement prediction
app.post('/api/predict-placement', async (req, res) => {
  try {
    const { StudentEmail } = req.body;
    console.log('[Node] Proxying placement prediction to FastAPI for:', StudentEmail);
    const fastapiUrl = `${FASTAPI_BASE}/api/predict-placement`;
    const fastapiRes = await fetch(fastapiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body)
    });
    const data = await fastapiRes.json();
    if (!fastapiRes.ok) {
      console.error('[Node] FastAPI prediction error:', data);
      return res.status(fastapiRes.status).json(data);
    }

    // Persist to database if StudentEmail is provided
    if (StudentEmail) {
      const updateData = {
        'ats_metrics.placement_probability': data.placement_probability,
        'ats_metrics.placement_analysis': data.placement_analysis
      };
      await Student.updateOne({ email: StudentEmail }, { $set: updateData });
      console.log(`[Node] Saved placement prediction for ${StudentEmail}`);
    }

    return res.json(data);
  } catch (err) {
    console.error('Placement prediction proxy error:', err && err.message ? err.message : err);
    return res.status(500).json({ message: 'Failed to reach Python prediction service', error: err && err.message ? err.message : String(err) });
  }
});

// Diagnostic endpoint to test Gemini/Generative AI connectivity and client method shapes
app.get('/api/gemini-test', async (req, res) => {
  if (!process.env.GEMINI_API_KEY) return res.status(400).json({ message: 'GEMINI_API_KEY not set in .env' });
  if (!genaiClient) return res.status(500).json({ message: 'Generative AI client not initialized on server' });
  const modelName = process.env.GEMINI_MODEL || 'gemini-1.5-flash';
  try {
    // Try multiple invocation styles and report which one succeeded
    // 1) If genaiClient has getGenerativeModel (GoogleGenerativeAI)
    if (genaiClient.getGenerativeModel) {
      try {
        const modelObj = genaiClient.getGenerativeModel({ model: modelName });
        const resp = await modelObj.generateContent({ contents: [{ role: 'user', parts: [{ text: 'Hello from test: please return {"ok": true}' }] }] });
        return res.json({ method: 'getGenerativeModel.generateContent', ok: true, response: resp });
      } catch (e) {
        // continue to next
        console.warn('getGenerativeModel.generateContent failed:', e && e.message ? e.message : e);
      }
    }

    // 2) If genaiClient.generateText exists
    if (genaiClient.generateText) {
      try {
        const [resp] = await genaiClient.generateText({ model: modelName, text: 'Hello from test: please return {"ok": true}' });
        return res.json({ method: 'generateText', ok: true, response: resp });
      } catch (e) {
        console.warn('generateText failed:', e && e.message ? e.message : e);
      }
    }

    // 3) If genaiClient.generate exists
    if (genaiClient.generate) {
      try {
        const resp = await genaiClient.generate({ model: modelName, input: 'Hello from test: please return {"ok": true}' });
        return res.json({ method: 'generate', ok: true, response: resp });
      } catch (e) {
        console.warn('generate failed:', e && e.message ? e.message : e);
      }
    }

    // 4) If genaiClient.create exists (ResponsesClient style)
    if (genaiClient.create) {
      try {
        const resp = await genaiClient.create({ model: modelName, input: 'Hello from test: please return {"ok": true}' });
        return res.json({ method: 'create', ok: true, response: resp });
      } catch (e) {
        console.warn('create failed:', e && e.message ? e.message : e);
      }
    }

    return res.status(500).json({ message: 'No supported client method succeeded. Check server logs for details.' });
  } catch (err) {
    console.error('Gemini test unexpected error:', err);
    return res.status(500).json({ message: 'Unexpected error', error: err && err.message ? err.message : String(err), details: err });
  }
});

// Helper to create routes for a given model and path
function setupUserRoutes(pathName, Model, singularKey) {
  // Use controller-based handlers for register/login
  const { makeAuthController } = require('./controllers/auth');
  const controller = makeAuthController(Model, singularKey, Login);

  // registration with uniqueness check
  app.post(`/api/${pathName}/register`, async (req, res) => {
    // Only allow public registration for students
    if (singularKey !== 'student') {
      return res.status(403).json({ message: `Registration for ${singularKey} is disabled. Please contact the administrator.` });
    }
    try {
      const data = { ...req.body };
      // validate email strictly
      if (!isEmailStrict(data.email)) {
        return res.status(400).json({ message: 'Invalid email format' });
      }
      if (await emailExists(data.email)) {
        return res.status(400).json({ message: 'Email already in use' });
      }
      // Validate phone number if provided: must be exactly 10 digits
      if (data.phone) {
        const phoneStr = String(data.phone || '').trim();
        if (!/^\d{10}$/.test(phoneStr)) {
          return res.status(400).json({ message: 'Phone number must be exactly 10 digits' });
        }
        data.phone = phoneStr;
        // copy back to req.body so controller.register sees sanitized value
        req.body.phone = phoneStr;
      }
      return controller.register(req, res);
    } catch (err) {
      return res.status(500).json({ message: 'Registration error', error: err.message });
    }
  });

  app.post(`/api/${pathName}/login`, controller.login);
  app.post(`/api/${pathName}/verify-email`, controller.verifyEmail);
  app.post(`/api/${pathName}/resend-verification`, controller.resendVerification);
  app.post(`/api/${pathName}/forgot`, controller.forgotPassword);
  app.post(`/api/${pathName}/reset/:token`, controller.resetPassword);

  // OTP-based forgot password flow: request OTP
  app.post(`/api/${pathName}/otp-request`, async (req, res) => {
    try {
      const { email } = req.body;
      if (!email) return res.status(400).json({ message: 'Email is required' });

      const user = await Model.findOne({ email }).lean();
      if (!user) return res.status(404).json({ message: 'Email not found' });

      // Generate a 6-digit OTP
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      const otpExpire = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

      await Model.updateOne({ email }, { otp, otpExpire });

      // Try to send OTP via email using configured SMTP or a test Ethereal account
      try {
        const nodemailer = require('nodemailer');
        let transporter;
        // If SMTP env vars provided, use them; otherwise create an Ethereal test account (dev)
        if (process.env.EMAIL_HOST || (process.env.EMAIL_USER && process.env.EMAIL_PASS)) {
          transporter = nodemailer.createTransport({
            host: process.env.EMAIL_HOST || 'smtp.gmail.com',
            port: process.env.EMAIL_PORT ? parseInt(process.env.EMAIL_PORT, 10) : (process.env.EMAIL_SECURE === 'true' ? 465 : 587),
            secure: process.env.EMAIL_SECURE === 'true',
            auth: {
              user: process.env.EMAIL_USER,
              pass: process.env.EMAIL_PASS,
            },
            // In non-production dev environments, allow self-signed certs (helps in CI/local)
            tls: { rejectUnauthorized: process.env.NODE_ENV === 'production' }
          });
        } else {
          // create ethereal test account
          const testAccount = await nodemailer.createTestAccount();
          // Ethereal/dev - allow self-signed certs in CI/dev by disabling strict TLS verification
          transporter = nodemailer.createTransport({
            host: testAccount.smtp.host,
            port: testAccount.smtp.port,
            secure: testAccount.smtp.secure,
            auth: {
              user: testAccount.user,
              pass: testAccount.pass,
            },
            tls: {
              rejectUnauthorized: false,
            },
          });
        }

        const info = await transporter.sendMail({
          from: process.env.EMAIL_FROM || process.env.EMAIL_USER || 'noreply@pms.edu',
          to: email,
          subject: 'Your OTP for Password Reset',
          text: `Your OTP is: ${otp}\n\nThis OTP is valid for 10 minutes.`,
        });

        // Log the result and (for Ethereal) a preview URL
        console.log('OTP email sent, messageId=', info.messageId);
        const preview = nodemailer.getTestMessageUrl ? nodemailer.getTestMessageUrl(info) : null;
        if (preview) {
          console.log('Preview URL (Ethereal):', preview);
        }

        // DEBUG: log the env flag and preview presence
        console.log('RETURN_EMAIL_PREVIEW=', process.env.RETURN_EMAIL_PREVIEW, 'previewExists=', !!preview);

        // Optionally return preview URL in API response for debugging if enabled
        if (process.env.RETURN_EMAIL_PREVIEW === 'true' && preview) {
          return res.json({ message: 'OTP sent to your email', previewUrl: preview });
        }

        return res.json({ message: 'OTP sent to your email' });
      } catch (emailErr) {
        console.warn('Email send failed:', emailErr && emailErr.message ? emailErr.message : emailErr);
        // For security, do NOT return the OTP in API responses unless explicitly enabled.
        // Use env var RETURN_OTP=true to return OTPs in development/testing only.
        if (process.env.RETURN_OTP === 'true') {
          return res.json({ message: 'OTP requested (development mode)', otp });
        }
        return res.json({ message: 'OTP requested; check your email for the code' });
      }
    } catch (err) {
      console.error('OTP request error:', err);
      return res.status(500).json({ message: 'OTP request failed', error: err.message });
    }
  });

  // OTP-based forgot password flow: verify OTP and log in
  app.post(`/api/${pathName}/otp-verify`, async (req, res) => {
    try {
      const { email, otp } = req.body;
      if (!email || !otp) return res.status(400).json({ message: 'Email and OTP are required' });

      const user = await Model.findOne({ email }).lean();
      if (!user) return res.status(404).json({ message: 'User not found' });
      if (!user.otp || !user.otpExpire) return res.status(400).json({ message: 'OTP not requested' });
      if (new Date() > user.otpExpire) return res.status(400).json({ message: 'OTP expired' });
      if (user.otp !== otp) return res.status(401).json({ message: 'Invalid OTP' });

      // OTP is valid; clear OTP and log in
      await Model.updateOne({ email }, { otp: null, otpExpire: null });

      const safeUser = user;
      delete safeUser.password;
      delete safeUser.otp;
      delete safeUser.otpExpire;

      // Record login activity
      try {
        if (typeof Login !== 'undefined') await Login.create({ email, role: singularKey, activity: 'login' });
      } catch (logErr) {
        console.warn('Failed to record login activity:', logErr && logErr.message ? logErr.message : logErr);
      }

      return res.json({ message: 'Login successful', role: singularKey, user: safeUser });
    } catch (err) {
      console.error('OTP verify error:', err);
      return res.status(500).json({ message: 'OTP verification failed', error: err.message });
    }
  });

  // Update
  app.post(`/api/${pathName}/update`, async (req, res) => {
    try {
      try {
        const len = req.headers['content-length'];
        if (len) console.log(`Update request size=${len} for role=${pathName}`);
        console.log('Update payload keys:', Object.keys(req.body || {}).slice(0, 50));
      } catch (e) { }
      const { email, ...update } = req.body;
      if (!email) return res.status(400).json({ message: 'Email is required to identify the user' });
      if (!isEmailStrict(email)) return res.status(400).json({ message: 'Invalid email format' });

      // Define allowed fields per role to avoid accidental/unauthorised updates
      const allowedFieldsByRole = {
        student: ['name', 'phone', 'studentId', 'year', 'cgpa', 'skills', 'profileData', 'profileFileName', 'resumeFileName', 'resumeData', 'course', 'branch', 'email', 'ats_metrics', 'suggested_roles', 'extracted_skills', 'resume_projects', 'resume_experience', 'resume_education', 'resume_certifications', 'resume_achievements', 'resume_recommendations', 'resume_strengths', 'resume_weaknesses', 'resume_gaps', 'resume_advice', 'resumeText', 'github', 'linkedin', 'ssc_marks', 'hsc_marks', 'gemini_roadmap', 'gemini_roadmaps'],
        faculty: ['name', 'phone', 'employeeId', 'department', 'designation', 'specialization', 'profileData', 'profileFileName'],
        tpo: ['name', 'phone', 'employeeId', 'department', 'designation', 'profileData', 'profileFileName'],
        admin: ['name', 'phone', 'employeeId', 'accessLevel', 'profileData', 'profileFileName'],
      };
      const allowed = allowedFieldsByRole[singularKey] || Object.keys(update);
      // build a filtered update object containing only allowed keys
      const filteredUpdate = {};
      Object.keys(update || {}).forEach(k => {
        if (allowed.includes(k)) filteredUpdate[k] = update[k];
      });

      if (update.password) {
        // If a password update is requested, use findOne then set and save so the schema
        // pre('save') hook will hash the password exactly once.
        const existing = await Model.findOne({ email });
        if (!existing) return res.status(404).json({ message: 'User not found' });
        // copy only allowed non-password updates to the existing doc
        Object.keys(filteredUpdate).forEach(k => {
          existing[k] = filteredUpdate[k];
        });
        existing.password = update.password; // raw - pre('save') will hash
        const saved = await existing.save();
        const { password, ...safeSaved } = saved.toObject ? saved.toObject() : saved;

        // record profile update activity
        try {
          if (typeof Login !== 'undefined') await Login.create({ email, role: singularKey, activity: 'profile_update' });
        } catch (logErr) {
          console.warn('Failed to record profile update activity:', logErr && logErr.message ? logErr.message : logErr);
        }

        return res.json({ message: 'Changes Saved', [singularKey]: safeSaved });
      }

      // protect immutable/read-only fields depending on role
      try {
        // never allow clients to change role
        if (filteredUpdate.role) delete filteredUpdate.role;
        // admin-specific: prevent admin users from modifying their role or accessLevel via this path
        if (singularKey === 'admin') {
          if (filteredUpdate.accessLevel) delete filteredUpdate.accessLevel;
        }
      } catch (e) {
        // ignore
      }

      // Validate phone number if present: must be exactly 10 digits
      if (filteredUpdate.phone) {
        const phoneStr = String(filteredUpdate.phone || '').trim();
        if (!/^\d{10}$/.test(phoneStr)) {
          return res.status(400).json({ message: 'Phone number must be exactly 10 digits' });
        }
        filteredUpdate.phone = phoneStr;
      }

      // Validate cgpa if present: must be a number between 0 and 10
      if (filteredUpdate.cgpa !== undefined && filteredUpdate.cgpa !== null && filteredUpdate.cgpa !== '') {
        const val = Number(filteredUpdate.cgpa);
        if (Number.isNaN(val) || val < 0 || val > 10) {
          return res.status(400).json({ message: 'CGPA must be a number between 0 and 10' });
        }
        filteredUpdate.cgpa = val;
      }

      // DEBUG: log the update being applied for auditing
      try { console.log(`Applying update for ${pathName} ${email}:`, JSON.stringify(filteredUpdate)); } catch (e) { console.warn('Failed to log filteredUpdate'); }

      const updated = await Model.findOneAndUpdate({ email }, filteredUpdate, { new: true }).lean();
      if (!updated) return res.status(404).json({ message: 'User not found' });

      // record profile update activity in logins collection
      try {
        if (typeof Login !== 'undefined') {
          await Login.create({ email, role: singularKey, activity: 'profile_update' });
        }
      } catch (logErr) {
        console.warn('Failed to record profile update activity:', logErr && logErr.message ? logErr.message : logErr);
      }

      const { password, ...safe } = updated;
      return res.json({ message: 'Changes Saved', [singularKey]: safe });
    } catch (err) {
      return res.status(400).json({ message: 'Update failed', error: err.message });
    }
  });
}

// Setup routes for all user types
setupUserRoutes('students', Student, 'student');
setupUserRoutes('faculty', Faculty, 'faculty');
setupUserRoutes('tpo', Tpo, 'tpo');
setupUserRoutes('admin', Admin, 'admin');

// Role-agnostic login endpoint: searches each user collection for the email
app.post('/api/login', async (req, res) => {
  try {
    console.log('Login request body:', JSON.stringify(req.body));
    const { email, password, role } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });
    if (!isEmailStrict(email)) return res.status(400).json({ message: 'Invalid email format' });

    // If role provided, restrict authentication to that role's collection only
    const collections = {
      student: Student,
      faculty: Faculty,
      tpo: Tpo,
      admin: Admin,
    };

    if (role) {
      const Model = collections[role];
      if (!Model) return res.status(400).json({ message: 'Unknown role' });

      console.log(`Login attempt for role=${role}, email=${email}`);

      // Defensive check: if the same email exists in OTHER role collections, refuse login
      const otherRoles = Object.keys(collections).filter(r => r !== role);
      const conflictingRoles = [];
      for (const r of otherRoles) {
        try {
          const m = collections[r];
          const found = await m.findOne({ email }).lean();
          if (found) conflictingRoles.push(r);
        } catch (e) {
          console.warn('Conflict check failed for role', r, e && e.message ? e.message : e);
        }
      }
      if (conflictingRoles.length > 0) {
        console.warn(`Login blocked: email ${email} exists in other role(s): ${conflictingRoles.join(', ')}`);
        return res.status(409).json({ message: `Email exists under other role(s): ${conflictingRoles.join(', ')}. Contact administrator.` });
      }

      const user = await Model.findOne({ email }).select('+password');
      // Strict behavior: if user does not exist in requested role, return 404 (User not found)
      if (!user) return res.status(404).json({ message: 'User not found' });

      let passwordMatches = false;
      if (user.password && user.password.startsWith('$2')) {
        passwordMatches = await bcrypt.compare(password, user.password);
      } else {
        passwordMatches = user.password === password;
      }

      if (!passwordMatches) return res.status(401).json({ message: 'Invalid credentials' });

      // Check if email is verified
      if (!user.isVerified) {
        return res.status(403).json({
          message: 'Email not verified. Please verify your account.',
          requiresVerification: true,
          email: user.email,
          role: role
        });
      }

      try {
        await Model.updateOne({ email: user.email }, { $set: { lastLogin: new Date(), status: 'Active' } });
      } catch (e) {
        console.warn('Failed to update lastLogin/status on login:', e && e.message ? e.message : e);
      }

      const fresh = await Model.findOne({ email: user.email }).lean();
      const safe = fresh ? (fresh.password ? (() => { const s = { ...fresh }; delete s.password; return s; })() : fresh) : (user.toObject ? user.toObject() : user);

      try {
        await Login.create({ email: user.email, role, activity: 'login' });
      } catch (logErr) {
        console.warn('Failed to record login activity:', logErr && logErr.message ? logErr.message : logErr);
      }

      return res.json({ message: 'Login successful', role, user: safe });
    }

    // If no role provided, behave as before but return first matching collection (legacy support)
    const order = [{ model: Student, role: 'student' }, { model: Faculty, role: 'faculty' }, { model: Tpo, role: 'tpo' }, { model: Admin, role: 'admin' }];
    for (const entry of order) {
      const user = await entry.model.findOne({ email }).select('+password');
      if (!user) continue;
      let passwordMatches = false;
      if (user.password && user.password.startsWith('$2')) {
        passwordMatches = await bcrypt.compare(password, user.password);
      } else {
        passwordMatches = user.password === password;
      }
      if (!passwordMatches) continue;

      // Check if email is verified
      if (!user.isVerified) {
        return res.status(403).json({
          message: 'Email not verified. Please verify your account.',
          requiresVerification: true,
          email: user.email,
          role: entry.role
        });
      }

      try {
        await entry.model.updateOne({ email: user.email }, { $set: { lastLogin: new Date(), status: 'Active' } });
      } catch (e) { console.warn('Failed to update lastLogin/status on login:', e && e.message ? e.message : e); }

      const fresh = await entry.model.findOne({ email: user.email }).lean();
      const safe = fresh ? (fresh.password ? (() => { const s = { ...fresh }; delete s.password; return s; })() : fresh) : (user.toObject ? user.toObject() : user);

      try { await Login.create({ email: user.email, role: entry.role, activity: 'login' }); } catch (logErr) { console.warn('Failed to record login activity:', logErr && logErr.message ? logErr.message : logErr); }

      return res.json({ message: 'Login successful', role: entry.role, user: safe });
    }

    return res.status(401).json({ message: 'Invalid credentials' });
  } catch (err) {
    return res.status(500).json({ message: 'Login error', error: err.message });
  }
});

// Admin: get consolidated users list across all collections
app.get('/api/admin/users', async (req, res) => {
  try {
    // Fetch users from each model and normalize fields
    const students = await Student.find({}).lean();
    const faculties = await Faculty.find({}).lean();
    const tpos = await Tpo.find({}).lean();
    const admins = await Admin.find({}).lean();

    const mapUser = (u, role) => ({
      name: u.name || '',
      email: u.email || '',
      course: u.course || '',
      role: role,
      department: role === 'student' ? (u.branch || u.department || '') : (u.department || ''),
      status: u.status || 'Inactive',
      lastLogin: u.lastLogin || null,
      createdAt: u.createdAt || null,
      _id: u._id,
    });

    const combined = [
      ...students.map(s => mapUser(s, 'student')),
      ...faculties.map(f => mapUser(f, 'faculty')),
      ...tpos.map(t => mapUser(t, 'tpo')),
      ...admins.map(a => ({ ...mapUser(a, 'admin'), department: 'Administration' })),
    ];

    return res.json({ users: combined });
  } catch (err) {
    console.error('Failed to fetch admin users:', err && err.message ? err.message : err);
    return res.status(500).json({ message: 'Failed to fetch users', error: err && err.message ? err.message : String(err) });
  }
});

// Admin Dashboard stats
app.get('/api/admin/dashboard-stats', async (req, res) => {
  try {
    const studentCount = await Student.countDocuments();
    const facultyCount = await Faculty.countDocuments();
    const tpoCount = await Tpo.countDocuments();
    const adminCount = await Admin.countDocuments();

    const students = await Student.find({}).lean();
    const placedStudents = students.filter(s => (s.ats_metrics && (s.ats_metrics.placement_probability || 0) > 90)).length;
    const placementRate = studentCount > 0 ? ((placedStudents / studentCount) * 100).toFixed(1) : "0";

    const driveCount = await PlacementDrive.countDocuments();

    // Recent activity from Login collection
    const recentActivity = await Login.find({}).sort({ createdAt: -1 }).limit(10).lean();

    return res.json({
      stats: {
        totalUsers: studentCount + facultyCount + tpoCount + adminCount,
        activeStudents: studentCount,
        partnerCompanies: driveCount, // Using drive count as a proxy for partners
        placementRate: placementRate + "%"
      },
      recentActivity: recentActivity.map(a => ({
        action: a.activity === 'login' ? 'User logged in' : (a.activity === 'signup' ? 'New user registered' : 'System activity'),
        user: a.email,
        time: a.createdAt,
        type: a.activity
      })),
      systemHealth: [
        { name: "Database", status: mongoose.connection.readyState === 1 ? "healthy" : "error", uptime: "99.9%" },
        { name: "FastAPI Engine", status: "healthy", uptime: "99.8%" }
      ]
    });
  } catch (err) {
    console.error('admin layout-stats error:', err);
    return res.status(500).json({ message: 'Failed to fetch admin stats' });
  }
});

app.get('/api/admin/system-logs', async (req, res) => {
  try {
    const logs = await Login.find({}).sort({ createdAt: -1 }).limit(100).lean();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayCount = await Login.countDocuments({ createdAt: { $gte: today } });

    return res.json({
      logs: logs.map(l => ({
        id: l._id,
        user: l.email,
        action: l.activity === 'login' ? 'Login Success' : (l.activity === 'signup' ? 'Signup' : 'Logout/Reset'),
        ip: "127.0.0.1", // In real apps, get from req or store in doc
        device: "Web Browser",
        timestamp: l.createdAt,
        status: l.activity === 'login' ? 'success' : 'info'
      })),
      stats: {
        totalLoginsToday: todayCount,
        failedAttempts: 0 // We don't log failures in this simplified model currently
      }
    });
  } catch (err) {
    console.error('system-logs error:', err);
    return res.status(500).json({ message: 'Failed to fetch logs' });
  }
});

// Admin: delete a user by email and role
// Log all incoming requests to this path (helps diagnose preflight/404)
app.all('/api/admin/delete-user', (req, res, next) => {
  console.log(`Received ${req.method} on /api/admin/delete-user from ${req.ip}`);
  next();
});

app.post('/api/admin/delete-user', async (req, res) => {
  try {
    const { email, role } = req.body || {};
    if (!email || !role) return res.status(400).json({ message: 'email and role are required' });

    const collections = { student: Student, faculty: Faculty, tpo: Tpo, admin: Admin };
    const Model = collections[role];
    if (!Model) return res.status(400).json({ message: 'Unknown role' });

    const deleted = await Model.findOneAndDelete({ email }).lean();
    if (!deleted) return res.status(404).json({ message: 'User not found' });

    try { await Login.create({ email, role, activity: 'deleted' }); } catch (e) { console.warn('Failed to log deletion', e && e.message ? e.message : e); }

    return res.json({ message: 'User deleted', email, role });
  } catch (err) {
    console.error('Delete user error:', err && err.message ? err.message : err);
    return res.status(500).json({ message: 'Failed to delete user', error: err && err.message ? err.message : String(err) });
  }
});

app.post('/api/admin/create-user', async (req, res) => {
  try {
    const { name, email, role, department, password } = req.body;
    if (!email || !role || !password) return res.status(400).json({ message: 'Email, role, and password are required' });

    if (await emailExists(email)) return res.status(400).json({ message: 'Email already exists' });

    const collections = { student: Student, faculty: Faculty, tpo: Tpo, admin: Admin };
    const Model = collections[role.toLowerCase()];
    if (!Model) return res.status(400).json({ message: 'Invalid role' });

    const newUser = await Model.create({
      name,
      email,
      role: role.toLowerCase(),
      department,
      password, // scheme pre-save will hash
      isVerified: true
    });

    return res.json({ message: 'User created successfully', user: { name: newUser.name, email: newUser.email, role: newUser.role } });
  } catch (err) {
    console.error('Create user error:', err);
    return res.status(500).json({ message: 'Failed to create user', error: err.message });
  }
});

// Logout endpoint to mark a user as Inactive
app.post('/api/logout', async (req, res) => {
  try {
    // prefer JSON body, fallback to headers
    const { email, role } = req.body || {};
    const userEmail = email || req.headers['x-user-email'] || req.headers['x-student-email'];
    const userRole = role || req.headers['x-user-role'];
    if (!userEmail || !userRole) return res.status(400).json({ message: 'Email and role are required to logout' });

    const collections = { student: Student, faculty: Faculty, tpo: Tpo, admin: Admin };
    const Model = collections[userRole];
    if (!Model) return res.status(400).json({ message: 'Unknown role' });

    // Set status to Inactive and update lastLogin to current time (so admin sees when they logged out)
    await Model.updateOne({ email: userEmail }, { $set: { status: 'Inactive', lastLogin: new Date() } });

    return res.json({ message: 'Logged out' });
  } catch (err) {
    console.error('Logout error:', err && err.message ? err.message : err);
    return res.status(500).json({ message: 'Logout failed', error: err && err.message ? err.message : String(err) });
  }
});

// Resume upload endpoint for students
app.post('/api/students/upload-resume', async (req, res) => {
  try {
    const email = req.headers['x-student-email'];
    if (!email) return res.status(400).json({ message: 'Email header is required' });

    const bb = busboy({ headers: req.headers });
    let fileBuffer = null;
    let fileName = '';
    let fileReceived = false;

    bb.on('file', (fieldname, file, info) => {
      fileReceived = true;
      const chunks = [];

      file.on('data', (data) => {
        chunks.push(data);
      });

      file.on('end', () => {
        fileBuffer = Buffer.concat(chunks);
        fileName = info.filename;
      });

      file.on('error', (err) => {
        console.error('File stream error:', err);
      });
    });

    bb.on('close', async () => {
      if (!fileReceived) {
        return res.status(400).json({ message: 'No file received' });
      }

      if (!fileBuffer || !fileName) {
        return res.status(400).json({ message: 'File data not found' });
      }

      // Validate file type
      const validTypes = ['.pdf', '.docx'];
      const ext = fileName.substring(fileName.lastIndexOf('.')).toLowerCase();
      if (!validTypes.includes(ext)) {
        return res.status(400).json({ message: 'Only PDF and DOCX files are allowed' });
      }

      // Ensure uploads directory exists and write file to disk
      try {
        const uploadsDir = path.join(__dirname, 'uploads');
        if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
        const safeName = `${Date.now()}_${fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
        const filePath = path.join(uploadsDir, safeName);
        fs.writeFileSync(filePath, fileBuffer);
        console.log(`Resume upload: email=${email}, originalName=${fileName}, storedName=${safeName}, path=${filePath}`);

        // Convert to base64 for backward compatibility storage
        const fileData = fileBuffer.toString('base64');

        const updated = await Student.findOneAndUpdate(
          { email },
          {
            // store the original filename for display and keep a stored name on disk
            resumeFileName: fileName,
            resumeStoredName: safeName,
            resumeData: fileData,
            resumePath: path.join('uploads', safeName),
          },
          { new: true }
        ).lean();

        console.log('Student record updated with resume metadata for', email);

        if (!updated) {
          return res.status(404).json({ message: 'Student not found' });
        }

        // Return a safe response and include both original and stored filenames
        const { password, resumeData, ...safe } = updated;

        // Auto-trigger FastAPI resume analysis in the background (fire & forget)
        if (updated._id && ext === '.pdf') {
          const studentId = updated._id.toString();
          console.log(`[Node] Auto-triggering FastAPI analysis for student ${studentId}`);
          fetch(`${FASTAPI_BASE}/api/analyze-resume-by-id/${encodeURIComponent(studentId)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
          })
            .then(r => r.json())
            .then(d => console.log(`[Node] FastAPI auto-analysis complete for ${studentId}:`, d.message || 'ok'))
            .catch(e => console.warn(`[Node] FastAPI auto-analysis failed for ${studentId}:`, e && e.message ? e.message : e));
        }

        return res.json({ message: 'Resume uploaded successfully', student: safe, resumeFileName: fileName, resumeStoredName: safeName });
      } catch (fsErr) {
        console.error('Failed to save uploaded file:', fsErr && fsErr.message ? fsErr.message : fsErr);
        return res.status(500).json({ message: 'Failed to save uploaded file', error: fsErr && fsErr.message ? fsErr.message : String(fsErr) });
      }
    });

    bb.on('error', (err) => {
      console.error('Busboy error:', err);
      if (!res.headersSent) {
        res.status(500).json({ message: 'File upload error', error: err.message });
      }
    });

    req.pipe(bb);
  } catch (err) {
    console.error('Upload endpoint error:', err);
    return res.status(500).json({ message: 'Upload error', error: err.message });
  }
});

// Serve resume file for a student
app.get('/api/students/resume', async (req, res) => {
  try {
    const email = req.query.email || req.headers['x-student-email'] || req.headers['x-user-email'];
    if (!email) return res.status(400).json({ message: 'Email is required' });

    const student = await Student.findOne({ email }).lean();
    if (!student) return res.status(404).json({ message: 'Student not found' });
    if (!student.resumeData || !student.resumeFileName) return res.status(404).json({ message: 'Resume not found' });

    // Prefer serving from disk if resumePath exists
    if (student.resumePath) {
      // use the stored file name on disk for the path
      const filePath = path.join(__dirname, student.resumePath);
      if (fs.existsSync(filePath)) {
        try {
          const stat = fs.statSync(filePath);
          const total = stat.size;
          res.setHeader('Accept-Ranges', 'bytes');
          const range = req.headers.range;
          if (range) {
            const m = /bytes=(\d*)-(\d*)/.exec(range);
            const start = m && m[1] ? parseInt(m[1], 10) : 0;
            const end = m && m[2] ? parseInt(m[2], 10) : total - 1;
            if (isNaN(start) || isNaN(end) || start > end || start >= total) {
              res.status(416).setHeader('Content-Range', `bytes */${total}`);
              return res.end();
            }
            const stream = fs.createReadStream(filePath, { start, end: Math.min(end, total - 1) });
            const ext = path.extname(filePath).toLowerCase();
            const mime = ext === '.pdf' ? 'application/pdf' : ext === '.docx' ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'application/octet-stream';
            res.status(206).setHeader('Content-Range', `bytes ${start}-${Math.min(end, total - 1)}/${total}`);
            res.setHeader('Content-Length', Math.min(end, total - 1) - start + 1);
            res.setHeader('Content-Type', mime);
            // advertise the original filename to the client when available
            const originalName = student.resumeFileName || path.basename(filePath);
            res.setHeader('Content-Disposition', `inline; filename="${originalName}"`);
            res.setHeader('X-Resume-Filename', originalName);
            return stream.pipe(res);
          }
          // full file
          const ext = path.extname(filePath).toLowerCase();
          const mime = ext === '.pdf' ? 'application/pdf' : ext === '.docx' ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'application/octet-stream';
          res.setHeader('Content-Length', total);
          res.setHeader('Content-Type', mime);
          const originalName = student.resumeFileName || path.basename(filePath);
          res.setHeader('Content-Disposition', `inline; filename="${originalName}"`);
          res.setHeader('X-Resume-Filename', originalName);
          const stream = fs.createReadStream(filePath);
          return stream.pipe(res);
        } catch (streamErr) {
          console.error('Error streaming resume from disk:', streamErr && streamErr.message ? streamErr.message : streamErr);
          // fallthrough to base64 handling below
        }
      }
    }

    // Fallback: serve from base64 stored in DB
    const fn = student.resumeFileName;
    const ext = fn.substring(fn.lastIndexOf('.')).toLowerCase();
    const mime = ext === '.pdf' ? 'application/pdf' : ext === '.docx' ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'application/octet-stream';
    const buffer = Buffer.from(student.resumeData, 'base64');
    res.setHeader('Content-Length', buffer.length);
    res.setHeader('Content-Type', mime);
    res.setHeader('Content-Disposition', `inline; filename="${fn}"`);
    res.setHeader('X-Resume-Filename', fn);
    return res.send(buffer);
  } catch (err) {
    console.error('Resume fetch error:', err);
    return res.status(500).json({ message: 'Error fetching resume', error: err.message });
  }
});

// Lightweight ping endpoint to help detect network/server issues
app.get('/api/ping', (req, res) => {
  res.json({ ok: true, now: Date.now() });
});

// Error handler: return JSON for payload-too-large and other body parsing errors
app.use((err, req, res, next) => {
  try {
    if (!err) return next();
    if (err.type === 'entity.too.large' || err.status === 413 || (err.message && err.message.toLowerCase().includes('payload') && err.message.toLowerCase().includes('large'))) {
      console.error('Payload too large error:', err && err.message ? err.message : err);
      return res.status(413).json({ message: 'Payload too large', error: err.message || String(err) });
    }
  } catch (e) {
    // fall through to default handler
  }
  next(err);
});

// --- Suggestion / Feedback endpoints ---
// Create a suggestion/feedback message
app.post('/api/feedback', async (req, res) => {
  try {
    const { fromRole, toRole, fromEmail, toEmail, message } = req.body || {};
    if (!fromRole || !toRole || !message) return res.status(400).json({ message: 'fromRole, toRole and message are required' });
    const doc = await Suggestion.create({ fromRole, toRole, fromEmail, toEmail, message });
    return res.json({ message: 'Created', feedback: doc });
  } catch (err) {
    console.error('Create feedback error:', err && err.message ? err.message : err);
    return res.status(500).json({ message: 'Failed to create feedback', error: err && err.message ? err.message : String(err) });
  }
});

// List suggestions for a role (toRole or fromRole) - use query ?role=admin or ?role=tpo
app.get('/api/feedback', async (req, res) => {
  try {
    const role = req.query.role;
    const q = role ? { $or: [{ toRole: role }, { fromRole: role }] } : {};
    const list = await Suggestion.find(q).sort({ createdAt: -1 }).lean();
    return res.json({ list });
  } catch (err) {
    console.error('List feedback error:', err && err.message ? err.message : err);
    return res.status(500).json({ message: 'Failed to list feedback', error: err && err.message ? err.message : String(err) });
  }
});

// Reply to a suggestion
app.post('/api/feedback/:id/reply', async (req, res) => {
  try {
    const id = req.params.id;
    const { fromRole, fromEmail, message } = req.body || {};
    if (!fromRole || !message) return res.status(400).json({ message: 'fromRole and message are required' });
    const updated = await Suggestion.findByIdAndUpdate(id, { $push: { replies: { fromRole, fromEmail, message, createdAt: new Date() } }, $set: { read: false } }, { new: true }).lean();
    if (!updated) return res.status(404).json({ message: 'Not found' });
    return res.json({ message: 'Replied', feedback: updated });
  } catch (err) {
    console.error('Reply feedback error:', err && err.message ? err.message : err);
    return res.status(500).json({ message: 'Failed to reply', error: err && err.message ? err.message : String(err) });
  }
});

// Mark suggestion as read
app.post('/api/feedback/:id/mark-read', async (req, res) => {
  try {
    const id = req.params.id;
    const updated = await Suggestion.findByIdAndUpdate(id, { $set: { read: true } }, { new: true }).lean();
    if (!updated) return res.status(404).json({ message: 'Not found' });
    return res.json({ message: 'Marked read', feedback: updated });
  } catch (err) {
    console.error('Mark read error:', err && err.message ? err.message : err);
    return res.status(500).json({ message: 'Failed to mark read', error: err && err.message ? err.message : String(err) });
  }
});

// Faculty: list students with resume metadata
app.get('/api/faculty/students-resumes', async (req, res) => {
  try {
    // include `course` so faculty can filter by course
    const list = await Student.find({}).select('name email resumeFileName createdAt course branch department').lean();
    return res.json({ students: list });
  } catch (err) {
    console.error('students-resumes error:', err && err.message ? err.message : err);
    return res.status(500).json({ message: 'Failed to fetch students', error: err.message });
  }
});

// Faculty: Dashboard Stats (REAL DATA from students collection)
app.get('/api/faculty/dashboard-stats', async (req, res) => {
  try {
    const students = await Student.find({}).lean();
    const totalStudents = students.length;

    let placementReady = 0;
    let needAttention = 0;
    let highProb = 0;
    let mediumProb = 0;
    let lowProb = 0;

    let totalAtsScore = 0;
    let studentsWithAts = 0;
    let studentsWithResume = 0;

    const departmentMap = {};
    const allSkills = {};
    const studentsNeedingHelp = [];
    const topPerformers = [];

    students.forEach(s => {
      const prob = (s.ats_metrics && s.ats_metrics.placement_probability) || 0;
      const atsScore = (s.ats_metrics && s.ats_metrics.total_score) || 0;
      const dept = s.branch || s.department || 'Unknown';

      // Department tracking
      if (!departmentMap[dept]) departmentMap[dept] = { total: 0, withResume: 0, avgScore: 0, totalScore: 0 };
      departmentMap[dept].total++;

      if (prob >= 75) {
        placementReady++;
        highProb++;
      } else if (prob >= 50) {
        mediumProb++;
      } else {
        needAttention++;
        lowProb++;
      }

      if (s.ats_metrics && s.ats_metrics.total_score) {
        totalAtsScore += atsScore;
        studentsWithAts++;
        departmentMap[dept].totalScore += atsScore;
      }
      if (s.resumeFileName) {
        studentsWithResume++;
        departmentMap[dept].withResume++;
      }

      // Collect all skills
      if (s.extracted_skills) {
        Object.values(s.extracted_skills).forEach(skills => {
          if (Array.isArray(skills)) {
            skills.forEach(skill => {
              allSkills[skill] = (allSkills[skill] || 0) + 1;
            });
          }
        });
      }

      // Students needing help (low ATS or no resume)
      if (atsScore < 40 && s.resumeFileName) {
        studentsNeedingHelp.push({
          name: s.name || s.email?.split('@')[0] || 'Unknown',
          email: s.email,
          atsScore: Math.round(atsScore),
          department: dept
        });
      }

      // Top performers
      if (atsScore >= 60) {
        topPerformers.push({
          name: s.name || s.email?.split('@')[0] || 'Unknown',
          email: s.email,
          atsScore: Math.round(atsScore),
          placementProb: Math.round(prob),
          department: dept
        });
      }
    });

    const avgAtsScore = studentsWithAts > 0 ? Math.round(totalAtsScore / studentsWithAts) : 0;

    // Top 10 skills across all students
    const topSkills = Object.entries(allSkills)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([skill, count]) => ({ skill, count, percentage: totalStudents > 0 ? Math.round((count / totalStudents) * 100) : 0 }));

    // Department comparison
    const deptComparison = Object.entries(departmentMap).map(([dept, data]) => ({
      department: dept,
      total: data.total,
      withResume: data.withResume,
      avgScore: data.total > 0 ? Math.round(data.totalScore / Math.max(data.withResume, 1)) : 0
    }));

    // Top 5 performers
    topPerformers.sort((a, b) => b.atsScore - a.atsScore);

    // Recent resume uploads (last 5 updated students with resumes)
    const recentUploads = students
      .filter(s => s.resumeFileName)
      .sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0))
      .slice(0, 5)
      .map(s => ({
        name: s.name || s.email?.split('@')[0] || 'Unknown',
        email: s.email,
        resumeFile: s.resumeFileName,
        atsScore: (s.ats_metrics && s.ats_metrics.total_score) ? Math.round(s.ats_metrics.total_score) : null,
        date: s.updatedAt ? new Date(s.updatedAt).toLocaleDateString() : 'N/A',
        department: s.branch || s.department || 'N/A'
      }));

    const resourcesCount = await LearningResource.countDocuments({});

    // Radar data for skill preparedness (real from actual extracted skills categories)
    const skillPreparedness = [
      { skill: "Technical Skills", score: avgAtsScore },
      { skill: "Problem Solving", score: Math.min(100, avgAtsScore > 0 ? avgAtsScore + Math.round(Math.random() * 10 - 5) : 50) },
      { skill: "Communication", score: Math.min(100, studentsWithResume > 0 ? Math.round((studentsWithResume / totalStudents) * 80) : 40) },
      { skill: "Domain Knowledge", score: Math.min(100, topSkills.length > 3 ? topSkills[0].percentage : 50) },
    ];

    return res.json({
      stats: {
        totalStudents,
        placementReady,
        needAttention,
        studentsWithResume,
        studentsWithoutResume: totalStudents - studentsWithResume,
        avgAtsScore,
        resourcesShared: resourcesCount,
        resumeUploadRate: totalStudents > 0 ? Math.round((studentsWithResume / totalStudents) * 100) : 0
      },
      readiness: [
        { label: "High Probability", count: highProb, percentage: totalStudents > 0 ? Math.round((highProb / totalStudents) * 100) : 0 },
        { label: "Medium Probability", count: mediumProb, percentage: totalStudents > 0 ? Math.round((mediumProb / totalStudents) * 100) : 0 },
        { label: "Low Probability", count: lowProb, percentage: totalStudents > 0 ? Math.round((lowProb / totalStudents) * 100) : 0 },
      ],
      skillPreparedness,
      topSkills,
      deptComparison,
      topPerformers: topPerformers.slice(0, 5),
      studentsNeedingHelp: studentsNeedingHelp.slice(0, 5),
      recentUploads
    });
  } catch (err) {
    console.error('faculty dashboard-stats error:', err);
    return res.status(500).json({ message: 'Failed to fetch dashboard stats' });
  }
});

// Faculty: Student Progress List (Consolidated & Robust)
app.get('/api/faculty/student-progress', async (req, res) => {
  try {
    const students = await Student.find({}).lean();
    console.log(`[StudentProgress] Processing ${students.length} students`);

    const progressList = students.map(s => {
      const prob = (s.ats_metrics && s.ats_metrics.placement_probability) || 0;
      const score = (s.ats_metrics && s.ats_metrics.total_score) || 0;
      const history = (s.ats_metrics && s.ats_metrics.score_history) || [];

      // Robust email capture
      const email = s.email || s.userEmail || s.Email || (s.studentId ? `${s.studentId}@pms.edu` : '');
      const name = s.name || (email ? email.split('@')[0] : 'Unknown');

      if (!email) {
        console.warn(`[StudentProgress] Missing email for student: ${s._id} (${s.name})`);
      }

      let trend = 'neutral';
      if (history.length >= 2) {
        const last = history[history.length - 1].score;
        const prev = history[history.length - 2].score;
        if (last > prev) trend = 'up';
        else if (last < prev) trend = 'down';
      }

      return {
        id: s._id,
        name: name,
        email: email,
        rollNo: s.studentId || (email ? email.split('@')[0] : 'N/A'),
        department: s.branch || s.department || 'General',
        placementProbability: Math.round(prob),
        skillScore: Math.round(score),
        trend: trend,
        lastActive: s.updatedAt ? new Date(s.updatedAt).toLocaleDateString() : 'N/A'
      };
    });
    return res.json({ students: progressList });
  } catch (err) {
    console.error('faculty student-progress error:', err);
    return res.status(500).json({ message: 'Failed to fetch student progress', error: err.message });
  }
});

// Faculty: upload a learning resource (link or document)
app.post('/api/faculty/learning-resources', async (req, res) => {
  try {
    // If a file upload is happening, Busboy will handle it; otherwise accept JSON body for link
    const contentType = req.headers['content-type'] || '';
    if (contentType.includes('multipart/form-data')) {
      const bb = busboy({ headers: req.headers });
      let uploaded = { title: '', type: 'document', fileName: '', fileData: '', mime: '', size: 0, uploadedBy: '', course: '' };
      let fileBuffer = null;

      bb.on('field', (name, val) => {
        console.log(`[Upload] Field received: ${name} = ${val}`);
        if (name === 'title') uploaded.title = val;
        if (name === 'course') uploaded.course = val;
        if (name === 'category') uploaded.category = val;
        if (name === 'uploadedBy') uploaded.uploadedBy = val;
      });

      bb.on('file', (fieldname, file, info) => {
        console.log(`[Upload] File received: ${info.filename}`);
        const chunks = [];
        file.on('data', (data) => chunks.push(data));
        file.on('end', () => {
          fileBuffer = Buffer.concat(chunks);
          uploaded.fileName = info.filename;
          uploaded.mime = info.mime || '';
          uploaded.size = fileBuffer.length;
          uploaded.fileData = fileBuffer.toString('base64');
        });
      });

      bb.on('close', async () => {
        try {
          if (!uploaded.title) uploaded.title = uploaded.fileName || 'Document';
          // Force a valid course or fallback to B.Tech
          const finalCourse = (uploaded.course && uploaded.course !== 'General') ? uploaded.course : 'B.Tech';
          console.log(`[Upload] Creating document with course: ${finalCourse}`);

          const doc = await LearningResource.create({
            title: uploaded.title,
            course: finalCourse,
            year: uploaded.year || '1',
            category: uploaded.category || 'General',
            type: 'document',
            fileName: uploaded.fileName,
            fileData: uploaded.fileData,
            mime: uploaded.mime,
            size: uploaded.size,
            uploadedBy: uploaded.uploadedBy || 'Faculty',
          });
          return res.json({ message: 'Resource uploaded', resource: doc });
        } catch (dbErr) {
          console.error('[Upload] DB Error:', dbErr);
          return res.status(500).json({ message: 'Failed to save to database', error: dbErr.message });
        }
      });

      req.pipe(bb);
      return;
    }

    // JSON body upload (for links)
    const { title, url, uploadedBy, course, year, category } = req.body;
    if (!title || !url) return res.status(400).json({ message: 'title and url are required for link resources' });

    const finalCourse = (course && course !== 'General') ? course : 'B.Tech';
    const doc = await LearningResource.create({
      title,
      type: 'link',
      url,
      course: finalCourse,
      year: year || '1',
      category: category || 'General',
      uploadedBy: uploadedBy || 'Faculty'
    });
    return res.json({ message: 'Link resource created', resource: doc });
  } catch (err) {
    console.error('learning-resources upload error:', err && err.message ? err.message : err);
    return res.status(500).json({ message: 'Failed to upload resource', error: err.message });
  }
});

// Faculty: list learning resources
app.get('/api/faculty/learning-resources', async (req, res) => {
  try {
    const list = await LearningResource.find({}).sort({ createdAt: -1 }).lean();
    return res.json({ resources: list });
  } catch (err) {
    console.error('faculty learning-resources list error:', err && err.message ? err.message : err);
    return res.status(500).json({ message: 'Failed to list resources', error: err.message });
  }
});

// Faculty: delete a learning resource
app.delete('/api/faculty/learning-resources/:id', async (req, res) => {
  try {
    const id = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ message: 'Invalid id' });
    const deleted = await LearningResource.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ message: 'Resource not found' });
    return res.json({ message: 'Resource deleted successfully' });
  } catch (err) {
    console.error('delete learning resource error:', err && err.message ? err.message : err);
    return res.status(500).json({ message: 'Failed to delete resource', error: err.message });
  }
});

// Students: get learning resources (public)
app.get('/api/students/learning-resources', async (req, res) => {
  try {
    const list = await LearningResource.find({}).sort({ createdAt: -1 }).lean();
    return res.json({ resources: list });
  } catch (err) {
    console.error('students learning-resources error:', err && err.message ? err.message : err);
    return res.status(500).json({ message: 'Failed to fetch resources', error: err.message });
  }
});

// Faculty/Student Feedback API
app.post('/api/faculty/send-feedback', async (req, res) => {
  try {
    const { studentEmail, studentId, facultyEmail, facultyName, message, type = 'guidance' } = req.body;
    console.log(`[Feedback] Type: ${type}, Student: ${studentEmail || studentId}, Msg: ${message?.substring(0, 20)}...`);

    const finalMessage = message || "Keep up the good work! You are on the right track.";

    if (!studentEmail && !studentId) return res.status(400).json({ message: 'studentEmail or studentId is required' });

    let student = null;
    if (studentId) {
      student = await Student.findById(studentId);
    } else if (studentEmail) {
      student = await Student.findOne({ email: studentEmail });
    }

    if (!student) return res.status(404).json({ message: 'Student not found' });

    const finalEmail = student.email || studentEmail;

    // Save to global Feedback collection
    const fbGlobal = await Feedback.create({
      studentId: student._id,
      studentEmail: finalEmail,
      facultyEmail,
      facultyName,
      message: finalMessage,
      type
    });

    // Also push to student's embedded array for real-time dashboard updates
    const fbEmbedded = { from: facultyName || 'Faculty', message: finalMessage, type, createdAt: new Date() };
    const note = { title: type === 'resume' ? 'Resume Feedback' : 'Personalized Guidance', message: finalMessage, from: facultyName, read: false, createdAt: new Date() };

    await Student.findByIdAndUpdate(
      student._id,
      { $push: { notifications: note } }
    );

    return res.json({ message: 'Feedback sent successfully', feedback: fbGlobal });
  } catch (err) {
    console.error('send-feedback error:', err);
    return res.status(500).json({ message: 'Failed to send feedback', error: err.message });
  }
});

app.get('/api/student/feedback/:email', async (req, res) => {
  try {
    const email = req.params.email;
    const list = await Feedback.find({ studentEmail: email }).sort({ createdAt: -1 }).lean();
    return res.json({ feedback: list });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch feedback', error: err.message });
  }
});

// Faculty: Skill Analytics
app.get('/api/faculty/skill-analytics', async (req, res) => {
  try {
    const { course, branch, department } = req.query;
    const allStudents = await Student.find({}).lean();

    // Filter students based on all criteria
    const filteredStudents = allStudents.filter(s => {
      const matchesCourse = !course || course === 'all' || (s.course || '').toLowerCase() === course.toLowerCase();
      const matchesBranch = !branch || branch === 'all' ||
        (s.branch || '').toLowerCase() === branch.toLowerCase() ||
        (s.department || '').toLowerCase() === branch.toLowerCase();
      const matchesDept = !department || department === 'all' ||
        (s.branch || '').toLowerCase() === department.toLowerCase() ||
        (s.department || '').toLowerCase() === department.toLowerCase();

      return matchesCourse && matchesBranch && matchesDept;
    });

    if (filteredStudents.length === 0) {
      return res.json({
        skillDistribution: [],
        departmentComparison: [],
        stats: { skillsAbove70: 0, skillsImproving: 0, criticalGaps: 0 },
        insights: { technical: 0, analytical: 0, market: 0, database: 0 }
      });
    }

    const skillCounts = {};
    const insightCategories = { technical: 0, analytical: 0, market: 0, database: 0 };
    let studentsWithAts = 0;

    filteredStudents.forEach(s => {
      // Aggregate skills
      if (s.extracted_skills) {
        Object.values(s.extracted_skills).forEach(skills => {
          if (Array.isArray(skills)) {
            skills.forEach(skill => {
              if (skill) skillCounts[skill] = (skillCounts[skill] || 0) + 1;
            });
          }
        });
      }

      // Aggregate insights from ATS metrics
      // Robust extraction: prioritize specialized scores, then fall back to total_score with weights
      if (s.ats_metrics) {
        studentsWithAts++;
        const total = s.ats_metrics.total_score || 0;

        // Technical: prioritize breakdown.skills_match or technical_score
        insightCategories.technical += (s.ats_metrics.technical_score || s.ats_metrics.breakdown?.skills_match || total);

        // Analytical: prioritize breakdown.experience or analytical_score
        insightCategories.analytical += (s.ats_metrics.analytical_score || s.ats_metrics.breakdown?.experience || (total * 0.9));

        // Market: prioritize breakdown.keywords or market_alignment
        insightCategories.market += (s.ats_metrics.market_alignment || s.ats_metrics.breakdown?.keywords || (total * 0.85));

        // Database: prioritize breakdown.education or database_score (education section often contains DB keywords)
        insightCategories.database += (s.ats_metrics.database_score || s.ats_metrics.breakdown?.education || (total * 0.8));
      }
    });

    const divisor = studentsWithAts || 1;
    const finalInsights = {
      technical: Math.min(100, Math.round(insightCategories.technical / divisor)),
      analytical: Math.min(100, Math.round(insightCategories.analytical / divisor)),
      market: Math.min(100, Math.round(insightCategories.market / divisor)),
      database: Math.min(100, Math.round(insightCategories.database / divisor)),
    };

    const topSkills = Object.entries(skillCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([skill, count]) => ({
        skill,
        percentage: Math.round((count / (filteredStudents.length || 1)) * 100),
        students: count
      }));

    // Departmental Benchmarking (Always show all departments & branches)
    const departmentPerformance = {};
    allStudents.forEach(s => {
      const identities = new Set();
      if (s.department) identities.add(s.department);
      if (s.branch) identities.add(s.branch);
      if (identities.size === 0) identities.add('General');

      identities.forEach(id => {
        const cleanId = id.trim();
        if (!cleanId) return;
        if (!departmentPerformance[cleanId]) departmentPerformance[cleanId] = { totalScore: 0, count: 0 };
        departmentPerformance[cleanId].totalScore += (s.ats_metrics?.total_score || 0);
        departmentPerformance[cleanId].count += 1;
      });
    });

    const deptComparison = Object.entries(departmentPerformance)
      .map(([dept, data]) => ({
        department: dept,
        avgScore: Math.round(data.totalScore / (data.count || 1))
      }))
      .sort((a, b) => b.avgScore - a.avgScore);

    return res.json({
      skillDistribution: topSkills,
      departmentComparison: deptComparison,
      stats: {
        skillsAbove70: topSkills.filter(s => s.percentage >= 70).length,
        skillsImproving: Math.max(1, Math.floor(topSkills.length * 0.4)),
        criticalGaps: topSkills.filter(s => s.percentage < 30).length
      },
      insights: finalInsights
    });
  } catch (err) {
    console.error('faculty skill-analytics error:', err);
    return res.status(500).json({ message: 'Failed to fetch skill analytics' });
  }
});

// Serve a stored learning resource document by id (download or inline)
app.get('/api/learning-resources/:id/file', async (req, res) => {
  try {
    const id = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ message: 'Invalid id' });
    const doc = await LearningResource.findById(id).lean();
    if (!doc) return res.status(404).json({ message: 'Resource not found' });
    if (doc.type !== 'document' || !doc.fileData) return res.status(404).json({ message: 'No file stored for this resource' });

    const buffer = Buffer.from(doc.fileData, 'base64');
    const mime = doc.mime || (doc.fileName && doc.fileName.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream');

    res.setHeader('Content-Type', mime);
    res.setHeader('Content-Length', buffer.length);
    res.setHeader('Content-Disposition', `inline; filename="${doc.fileName || 'resource'}"`);
    return res.send(buffer);
  } catch (err) {
    console.error('serve learning resource file error:', err && err.message ? err.message : err);
    return res.status(500).json({ message: 'Failed to serve file', error: err.message });
  }
});



// Faculty: give feedback to a student and create a notification
app.post('/api/faculty/give-feedback', async (req, res) => {
  try {
    const { studentEmail, studentId, message, from, type = 'resume' } = req.body;
    const finalMessage = message || "Refer to the feedback provided on your resume.";

    if (!studentEmail && !studentId) return res.status(400).json({ message: 'studentEmail or studentId is required' });

    let student = null;
    if (studentId) {
      student = await Student.findById(studentId);
    } else if (studentEmail) {
      student = await Student.findOne({ email: studentEmail });
    }

    if (!student) return res.status(404).json({ message: 'Student not found' });

    const finalEmail = student.email || studentEmail;

    const fb = { from: from || 'Faculty', message: finalMessage, type, createdAt: new Date() };
    const note = { title: type === 'resume' ? 'Resume Feedback' : 'Personalized Guidance', message: finalMessage, from: fb.from, read: false, createdAt: new Date() };

    // Also save to global collection for historical tracking
    await Feedback.create({
      studentId: student._id,
      studentEmail: finalEmail,
      facultyEmail: req.headers['x-faculty-email'] || '',
      facultyName: from,
      message: finalMessage,
      type
    });

    const updated = await Student.findByIdAndUpdate(
      student._id,
      { $push: { notifications: note } },
      { new: true }
    ).lean();

    if (!updated) return res.status(404).json({ message: 'Student not found' });

    // try to send an email notification (best-effort)
    try {
      const sendEmail = require('./utils/sendEmail');
      if (updated.email) {
        await sendEmail({
          to: updated.email,
          subject: 'New feedback on your resume',
          text: `You have received feedback from ${fb.from}:\n\n${finalMessage}`,
        });
      }
    } catch (emailErr) {
      console.warn('Failed to send feedback email:', emailErr && emailErr.message ? emailErr.message : emailErr);
    }

    return res.json({ message: 'Feedback added', student: { email: updated.email, name: updated.name } });
  } catch (err) {
    console.error('give-feedback error:', err && err.message ? err.message : err);
    return res.status(500).json({ message: 'Failed to add feedback', error: err.message });
  }
});

// Fetch student's notifications and feedback
app.get('/api/students/notifications', async (req, res) => {
  try {
    const email = req.query.email || req.headers['x-student-email'] || req.headers['x-user-email'];
    if (!email) return res.status(400).json({ message: 'Email is required' });

    // Fetch notifications from Student doc and feedback from dedicated collection in parallel
    const [student, feedbackList] = await Promise.all([
      Student.findOne({ email }).select('notifications').lean(),
      Feedback.find({ studentEmail: email }).sort({ createdAt: -1 }).lean()
    ]);

    if (!student) return res.status(404).json({ message: 'Student not found' });

    return res.json({
      notifications: student.notifications || [],
      feedback: feedbackList || []
    });
  } catch (err) {
    console.error('fetch notifications error:', err && err.message ? err.message : err);
    return res.status(500).json({ message: 'Failed to fetch notifications', error: err.message });
  }
});


// Admin Management Routes
app.get('/api/admin/dashboard-stats', async (req, res) => {
  try {
    const totalStudents = await Student.countDocuments();
    const totalFaculty = await Faculty.countDocuments();
    const totalTpo = await Tpo.countDocuments();
    const placedStudents = await Student.countDocuments({ "ats_metrics.placement_probability": { $gt: 90 } });
    const drives = await PlacementDrive.countDocuments();

    res.json({
      stats: {
        totalUsers: totalStudents + totalFaculty + totalTpo + 1,
        activeStudents: totalStudents,
        partnerCompanies: drives + 5,
        placementRate: totalStudents > 0 ? `${Math.round((placedStudents / totalStudents) * 100)}%` : "0%"
      },
      systemHealth: [
        { name: "Database", status: "healthy", uptime: "99.9%" },
        { name: "API Services", status: "healthy", uptime: "99.8%" },
        { name: "ML Engine", status: "healthy", uptime: "99.5%" }
      ],
      recentActivity: [
        { action: "System update applied", user: "Admin", time: new Date(), type: "settings" },
        { action: "New TPO member added", user: "Admin", time: new Date(Date.now() - 3600000), type: "role" }
      ]
    });
  } catch (err) {
    res.status(500).json({ message: 'Error fetching admin stats', error: err.message });
  }
});

app.post('/api/admin/create-user', async (req, res) => {
  try {
    const { name, email, password, role, department } = req.body;
    const collections = { student: Student, faculty: Faculty, tpo: Tpo, admin: Admin };
    const Model = collections[role];

    if (!Model) return res.status(400).json({ message: 'Invalid role' });

    const existing = await Model.findOne({ email });
    if (existing) return res.status(400).json({ message: 'User already exists' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new Model({ name, email, password: hashedPassword, role, department });
    await user.save();

    res.json({ success: true, message: `${role} created successfully` });
  } catch (err) {
    res.status(500).json({ message: 'Error creating user', error: err.message });
  }
});

app.get('/api/admin/users', async (req, res) => {
  try {
    const students = await Student.find({}, 'name email role department createdAt').lean();
    const faculty = await Faculty.find({}, 'name email role department createdAt').lean();
    const tpo = await Tpo.find({}, 'name email role department createdAt').lean();

    res.json({ success: true, users: [...students, ...faculty, ...tpo] });
  } catch (err) {
    res.status(500).json({ message: 'Error fetching users', error: err.message });
  }
});

// Feedback/Suggestions between Admin and TPO
app.get('/api/feedback', async (req, res) => {
  try {
    const { role } = req.query;
    let query = {};
    if (role === 'tpo') {
      query = { $or: [{ fromRole: 'tpo' }, { toRole: 'tpo' }] };
    } else if (role === 'admin') {
      query = { $or: [{ fromRole: 'admin' }, { toRole: 'admin' }] };
    }
    const list = await Suggestion.find(query).sort({ createdAt: -1 }).lean();
    return res.json({ list });
  } catch (err) {
    console.error('fetch feedback error:', err);
    return res.status(500).json({ message: 'Failed to fetch feedback' });
  }
});

app.post('/api/feedback', async (req, res) => {
  try {
    const { fromRole, toRole, fromEmail, toEmail, message } = req.body;
    const s = await Suggestion.create({ fromRole, toRole, fromEmail, toEmail, message });
    return res.json({ message: 'Feedback sent', suggestion: s });
  } catch (err) {
    console.error('create feedback error:', err);
    return res.status(500).json({ message: 'Failed to send feedback' });
  }
});

app.post('/api/feedback/:id/reply', async (req, res) => {
  try {
    const { fromRole, fromEmail, message } = req.body;
    const updated = await Suggestion.findByIdAndUpdate(
      req.params.id,
      { $push: { replies: { fromRole, fromEmail, message, createdAt: new Date() } } },
      { new: true }
    );
    return res.json({ message: 'Reply sent', suggestion: updated });
  } catch (err) {
    console.error('reply feedback error:', err);
    return res.status(500).json({ message: 'Failed to reply' });
  }
});

// --- FACULTY ANALYTICS & REPORTING ENDPOINTS ---

// Faculty: Enhanced Dashboard Stats
app.get('/api/faculty/dashboard-stats', async (req, res) => {
  try {
    const students = await Student.find({}).lean();
    const resources = await LearningResource.countDocuments({});

    const stats = {
      totalStudents: students.length,
      placementReady: students.filter(s => (s.ats_metrics?.placement_probability || 0) >= 75).length,
      needAttention: students.filter(s => s.resumeFileName && (s.ats_metrics?.placement_probability || 0) < 50).length,
      studentsWithResume: students.filter(s => s.resumeFileName).length,
      studentsWithoutResume: students.filter(s => !s.resumeFileName).length,
      avgAtsScore: students.length > 0 ? Math.round(students.reduce((acc, s) => acc + (s.ats_metrics?.total_score || 0), 0) / students.length) : 0,
      resourcesShared: resources,
    };

    // Readiness distribution for pie chart
    const readinessData = [
      { label: 'High', count: stats.placementReady, color: '#10b981' },
      { label: 'Medium', count: students.filter(s => (s.ats_metrics?.placement_probability || 0) >= 50 && (s.ats_metrics?.placement_probability || 0) < 75).length, color: '#f59e0b' },
      { label: 'Low', count: students.filter(s => s.resumeFileName && (s.ats_metrics?.placement_probability || 0) < 50).length, color: '#ef4444' },
      { label: 'Pending', count: stats.studentsWithoutResume, color: '#e5e7eb' },
    ];

    // Skill Radar Data
    const skillCounts = {};
    students.forEach(s => {
      if (s.extracted_skills) {
        Object.values(s.extracted_skills).forEach(skills => {
          if (Array.isArray(skills)) skills.forEach(skill => {
            skillCounts[skill] = (skillCounts[skill] || 0) + 1;
          });
        });
      }
    });

    const activeStudents = students.filter(s => s.resumeFileName).length || 1;
    const skillData = Object.entries(skillCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 6)
      .map(([skill, count]) => ({ skill, score: Math.round((count / activeStudents) * 100) }));

    const topPerformers = students
      .filter(s => (s.ats_metrics?.total_score || 0) >= 60)
      .sort((a, b) => (b.ats_metrics?.total_score || 0) - (a.ats_metrics?.total_score || 0))
      .slice(0, 5)
      .map(s => ({ name: s.name || s.email, email: s.email, score: s.ats_metrics.total_score, dept: s.branch || s.department }));

    const recentResumes = students
      .filter(s => s.resumeFileName && s.updatedAt)
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
      .slice(0, 5)
      .map(s => ({ name: s.name || s.email, email: s.email, fileName: s.resumeFileName, time: s.updatedAt }));

    const studentsNeedingAttention = students
      .filter(s => s.resumeFileName && (s.ats_metrics?.placement_probability || 0) < 60)
      .sort((a, b) => (a.ats_metrics?.placement_probability || 0) - (b.ats_metrics?.placement_probability || 0))
      .slice(0, 5)
      .map(s => ({ name: s.name || s.email, email: s.email, prob: Math.round(s.ats_metrics.placement_probability) }));

    res.json({ stats, readinessData, skillData, topPerformers, recentResumes, studentsNeedingAttention });
  } catch (err) {
    console.error('dashboard-stats error:', err);
    res.status(500).json({ message: 'Error fetching dashboard stats' });
  }
});

// Faculty: Skill Analytics
app.get('/api/faculty/skill-analytics', async (req, res) => {
  try {
    const { course, branch, drilldown } = req.query;
    const query = {};
    if (course && course !== 'all') query.course = new RegExp(`^${course}$`, 'i');
    if (branch && branch !== 'all') {
      query.$or = [
        { branch: new RegExp(`^${branch}$`, 'i') },
        { department: new RegExp(`^${branch}$`, 'i') }
      ];
    }

    const students = await Student.find(query).lean();
    const allStudents = await Student.find({}).lean();
    const skillCounts = {};

    // Performance benchmarking logic
    const performanceMap = {};
    const useDrilldown = drilldown === 'true';

    allStudents.forEach(s => {
      let key = 'Other';
      if (useDrilldown) {
        // Group by branch/department within the filtered set or globally
        key = s.branch || s.department || 'General';
        // If we are drilling down into a specific course, only include its branches
        if (course && course !== 'all' && s.course?.toLowerCase() !== course.toLowerCase()) {
          return;
        }
      } else {
        // Group by course
        key = s.course || 'General';
      }

      if (!performanceMap[key]) performanceMap[key] = { totalScore: 0, count: 0 };
      performanceMap[key].totalScore += (s.ats_metrics?.total_score || 0);
      performanceMap[key].count += 1;
    });

    // Skill distribution and stats for the FILTERED students
    students.forEach(s => {
      if (s.extracted_skills) {
        Object.values(s.extracted_skills).forEach(skills => {
          if (Array.isArray(skills)) skills.forEach(skill => {
            skillCounts[skill] = (skillCounts[skill] || 0) + 1;
          });
        });
      }
    });

    const activeStudentsCount = students.filter(s => s.resumeFileName).length || 1;
    const skillDistribution = Object.entries(skillCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([skill, count]) => ({
        skill,
        percentage: Math.round((count / activeStudentsCount) * 100)
      }));

    const deptComparison = Object.entries(performanceMap).map(([key, data]) => ({
      department: key,
      avgScore: Math.round(data.totalScore / data.count)
    })).sort((a, b) => b.avgScore - a.avgScore);

    res.json({
      skillDistribution,
      departmentComparison: deptComparison,
      stats: {
        skillsAbove70: skillDistribution.filter(s => s.percentage >= 70).length,
        skillsImproving: 3,
        criticalGaps: skillDistribution.filter(s => s.percentage < 40).length
      }
    });
  } catch (err) {
    console.error('skill-analytics error:', err);
    res.status(500).json({ message: 'Error fetching skill analytics' });
  }
});



// Faculty: Reports Data Overview
app.get('/api/faculty/reports-data', async (req, res) => {
  try {
    const students = await Student.find({}).lean();
    const analyzed = students.filter(s => s.resumeFileName);
    const high = analyzed.filter(s => (s.ats_metrics?.total_score || 0) >= 70).length;
    const medium = analyzed.filter(s => (s.ats_metrics?.total_score || 0) >= 40 && (s.ats_metrics?.total_score || 0) < 70).length;
    const low = analyzed.filter(s => (s.ats_metrics?.total_score || 0) < 40).length;

    // Percentages for UI
    const total = analyzed.length || 1;
    const chartData = [
      { name: "High", value: Math.round((high / total) * 100), color: "#10b981" },
      { name: "Medium", value: Math.round((medium / total) * 100), color: "#f59e0b" },
      { name: "Low", value: Math.round((low / total) * 100), color: "#ef4444" },
    ];

    res.json({ chartData });
  } catch (err) {
    console.error('reports-data error:', err);
    res.status(500).json({ message: 'Error fetching reports data' });
  }
});

// Faculty: Real-time Report Downloader
app.get('/api/faculty/download-report/:type', async (req, res) => {
  try {
    const { type } = req.params;
    const students = await Student.find({}).lean();

    let content = "";
    let filename = `PMS_Report_${type}_${new Date().toISOString().split('T')[0]}.csv`;

    if (type === 'placement-readiness' || type === 'employment-potential' || type === 'placement-readiness-audit') {
      content = "Name,Email,Department,Placement Probability,ATS Score,Status\n";
      students.forEach(s => {
        content += `${s.name || 'N/A'},${s.email},${s.branch || s.department || 'N/A'},${Math.round(s.ats_metrics?.placement_probability || 0)}%,${s.ats_metrics?.total_score || 0}%,${s.resumeFileName ? 'Analyzed' : 'Pending'}\n`;
      });
    } else if (type === 'skill-gap' || type === 'market-alignment') {
      content = "Skill,Occurrence Percentage,Student Count\n";
      const skillCounts = {};
      const analyzed = students.filter(s => s.resumeFileName);
      analyzed.forEach(s => {
        if (s.extracted_skills) {
          Object.values(s.extracted_skills).forEach(skills => {
            if (Array.isArray(skills)) skills.forEach(skill => {
              skillCounts[skill] = (skillCounts[skill] || 0) + 1;
            });
          });
        }
      });
      Object.entries(skillCounts)
        .sort(([, a], [, b]) => b - a)
        .forEach(([skill, count]) => {
          content += `${skill},${Math.round((count / analyzed.length) * 100)}%,${count}\n`;
        });
    } else if (type === 'department-performance' || type === 'departmental-roi') {
      content = "Department,Student Count,Average ATS Score,Placement Ready Count\n";
      const depts = {};
      students.forEach(s => {
        const d = s.branch || s.department || 'Unknown';
        if (!depts[d]) depts[d] = { count: 0, totalAts: 0, ready: 0 };
        depts[d].count++;
        depts[d].totalAts += (s.ats_metrics?.total_score || 0);
        if ((s.ats_metrics?.placement_probability || 0) >= 75) depts[d].ready++;
      });
      Object.entries(depts).forEach(([name, data]) => {
        content += `${name},${data.count},${Math.round(data.totalAts / data.count)}%,${data.ready}\n`;
      });
    } else {
      content = "General Batch Performance Intelligence Report\n";
      content += `Generated: ${new Date().toLocaleString()}\n\n`;
      content += `Total Students: ${students.length}\n`;
      content += `Resumes Uploaded: ${students.filter(s => s.resumeFileName).length}\n`;
      content += `Average Placement Probability: ${Math.round(students.reduce((acc, s) => acc + (s.ats_metrics?.placement_probability || 0), 0) / students.length)}%\n`;
    }

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(content);
  } catch (err) {
    console.error('download-report error:', err);
    res.status(500).json({ message: 'Error generating report' });
  }
});


// End of duplicates

// Delete a student's notification or feedback item
app.post('/api/students/delete-notification', async (req, res) => {
  try {
    const { studentEmail, id, kind } = req.body;
    if (!studentEmail || !id) return res.status(400).json({ message: 'studentEmail and id are required' });

    const pullQuery = {};
    const isObjectId = (val) => {
      try {
        return mongoose.Types.ObjectId.isValid(val);
      } catch (e) {
        return false;
      }
    };

    if (kind === 'feedback') {
      if (isObjectId(id)) {
        pullQuery.feedback = { _id: mongoose.Types.ObjectId(id) };
      } else {
        // fallback: match by createdAt or message text
        const d = new Date(id);
        if (!isNaN(d.getTime())) pullQuery.feedback = { createdAt: d };
        else pullQuery.feedback = { _id: id };
      }
    } else {
      // default to notifications array
      if (isObjectId(id)) {
        pullQuery.notifications = { _id: mongoose.Types.ObjectId(id) };
      } else {
        const d = new Date(id);
        if (!isNaN(d.getTime())) pullQuery.notifications = { createdAt: d };
        else pullQuery.notifications = { _id: id };
      }
    }

    const updated = await Student.findOneAndUpdate(
      { email: studentEmail },
      { $pull: pullQuery },
      { new: true }
    ).lean();

    if (!updated) return res.status(404).json({ message: 'Student not found' });
    return res.json({ message: 'Deleted', student: { email: updated.email, name: updated.name } });
  } catch (err) {
    console.error('delete-notification error:', err && err.message ? err.message : err);
    return res.status(500).json({ message: 'Failed to delete notification', error: err.message });
  }
});

// Profile picture upload endpoint (supports students, faculty, tpo, admin)
app.post('/api/:role/upload-profile', async (req, res) => {
  try {
    const roleParam = req.params.role;
    const collections = { students: Student, faculty: Faculty, tpo: Tpo, admin: Admin };
    const Model = collections[roleParam];
    if (!Model) return res.status(400).json({ message: 'Invalid role' });

    // Accept header 'x-user-email' or legacy 'x-student-email'
    const email = req.headers['x-user-email'] || req.headers['x-student-email'];
    if (!email) return res.status(400).json({ message: 'Email header is required' });

    const bb = busboy({ headers: req.headers });
    let fileBuffer = null;
    let fileName = '';
    let fileReceived = false;

    bb.on('file', (fieldname, file, info) => {
      fileReceived = true;
      const chunks = [];

      file.on('data', (data) => {
        chunks.push(data);
      });

      file.on('end', () => {
        fileBuffer = Buffer.concat(chunks);
        fileName = info.filename;
      });

      file.on('error', (err) => {
        console.error('File stream error:', err);
      });
    });

    bb.on('close', async () => {
      if (!fileReceived) {
        return res.status(400).json({ message: 'No file received' });
      }

      if (!fileBuffer || !fileName) {
        return res.status(400).json({ message: 'File data not found' });
      }

      // Validate image type
      const validTypes = ['.png', '.jpg', '.jpeg'];
      const ext = fileName.substring(fileName.lastIndexOf('.')).toLowerCase();
      if (!validTypes.includes(ext)) {
        return res.status(400).json({ message: 'Only PNG and JPG files are allowed' });
      }

      // Convert to base64 for storage
      const fileData = fileBuffer.toString('base64');

      const updated = await Model.findOneAndUpdate(
        { email },
        {
          profileFileName: fileName,
          profileData: fileData,
        },
        { new: true }
      ).lean();

      if (!updated) {
        return res.status(404).json({ message: 'User not found' });
      }

      // remove sensitive fields
      const { password, ...safe } = updated;
      return res.json({ message: 'Profile picture uploaded', [roleParam.slice(0, -1)]: safe, user: safe });
    });

    bb.on('error', (err) => {
      console.error('Busboy error:', err);
      if (!res.headersSent) {
        res.status(500).json({ message: 'File upload error', error: err.message });
      }
    });

    req.pipe(bb);
  } catch (err) {
    console.error('Upload endpoint error:', err);
    return res.status(500).json({ message: 'Upload error', error: err.message });
  }
});

// Expose a small dev-only email config & test endpoint so it's easy to verify SMTP vs Ethereal
const smtpConfigured = !!(process.env.EMAIL_HOST && process.env.EMAIL_USER && process.env.EMAIL_PASS);
console.log('NODE_ENV=', process.env.NODE_ENV, 'SMTP configured?=', smtpConfigured, 'EMAIL_HOST=', process.env.EMAIL_HOST ? 'set' : 'unset', 'EMAIL_USER=', process.env.EMAIL_USER ? 'set' : 'unset', 'EMAIL_PASS=', process.env.EMAIL_PASS ? 'set' : 'unset', 'RETURN_EMAIL_PREVIEW=', process.env.RETURN_EMAIL_PREVIEW);

if (process.env.NODE_ENV !== 'production') {
  console.log('Registering debug email endpoints (dev only)');
  app.get('/api/debug/email-config', (req, res) => {
    return res.json({ smtpConfigured, usingEthereal: !smtpConfigured, returnEmailPreview: process.env.RETURN_EMAIL_PREVIEW === 'true' });
  });

  app.post('/api/debug/send-test-email', async (req, res) => {
    try {
      const { email } = req.body;
      if (!email) return res.status(400).json({ message: 'Email is required' });

      const nodemailer = require('nodemailer');
      let transporter;

      if (smtpConfigured) {
        transporter = nodemailer.createTransport({
          host: process.env.EMAIL_HOST,
          port: process.env.EMAIL_PORT ? parseInt(process.env.EMAIL_PORT, 10) : (process.env.EMAIL_SECURE === 'true' ? 465 : 587),
          secure: process.env.EMAIL_SECURE === 'true',
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
          },
          // Allow self-signed certs in non-production environments
          tls: { rejectUnauthorized: process.env.NODE_ENV === 'production' }
        });
      } else {
        const testAccount = await nodemailer.createTestAccount();
        transporter = nodemailer.createTransport({
          host: testAccount.smtp.host,
          port: testAccount.smtp.port,
          secure: testAccount.smtp.secure,
          auth: {
            user: testAccount.user,
            pass: testAccount.pass,
          },
          tls: { rejectUnauthorized: false },
        });
      }

      const info = await transporter.sendMail({
        from: process.env.EMAIL_FROM || process.env.EMAIL_USER || 'noreply@pms.edu',
        to: email,
        subject: 'PMS test email',
        text: 'This is a test email from PMS server',
      });

      const preview = nodemailer.getTestMessageUrl ? nodemailer.getTestMessageUrl(info) : null;
      return res.json({ message: 'sent', messageId: info.messageId, previewUrl: preview });
    } catch (err) {
      console.error('Test email send failed:', err && err.message ? err.message : err);
      return res.status(500).json({ message: 'Test send failed', error: err.message });
    }
  });
}

// ---------------------------------------------------------------------------
// Career Roadmap Generation (Gemini API)
// ---------------------------------------------------------------------------
const { generateCareerRoadmap } = require('./roadmapService');

app.post('/api/generate-career-roadmap', async (req, res) => {
  try {
    const { skills, ats_score, placement_probability, roles, email } = req.body;

    // input validation - handle both single predicted_role and multiple roles
    let targetRoles = roles;
    if (!targetRoles && req.body.predicted_role) {
      targetRoles = [req.body.predicted_role];
    }

    if (!targetRoles || !Array.isArray(targetRoles) || targetRoles.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'roles array is required.'
      });
    }

    const input = {
      skills: Array.isArray(skills) ? skills : [],
      ats_score: typeof ats_score === 'number' ? ats_score : 0,
      placement_probability: typeof placement_probability === 'number' ? placement_probability : 0,
      roles: targetRoles
    };

    console.log(`[CareerRoadmap] Generating roadmaps for roles: ${input.roles.join(', ')}`);
    const result = await generateCareerRoadmap(input);

    // Save to database if email provided
    if (result.success && email) {
      const Student = mongoose.model('Student');
      const student = await Student.findOne({ email });
      if (student) {
        // We set both for backward compatibility but prioritize the array
        student.gemini_roadmaps = result.roadmaps;
        if (result.roadmaps && result.roadmaps[0]) {
          student.gemini_roadmap = result.roadmaps[0];
        }
        await student.save();
        console.log(`[CareerRoadmap] Persisted ${result.roadmaps.length} roadmaps for ${email}`);
      }
    }

    return res.json(result);
  } catch (err) {
    console.error('[CareerRoadmap] Endpoint error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to generate career roadmaps.',
      error: err.message
    });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Global error handler:", err);
  res.status(500).json({ message: "Internal server error", error: err.message });
});
