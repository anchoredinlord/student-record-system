require('dotenv').config(); // env loaded
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');

const logger = require('./utils/logger');
const errorHandler = require('./middlewares/error.middleware');

// Route imports
const authRoutes           = require('./routes/auth.routes');
const studentRoutes        = require('./routes/students.routes');
const teacherRoutes        = require('./routes/teachers.routes');
const classRoutes          = require('./routes/classes.routes');
const subjectRoutes        = require('./routes/subjects.routes');
const semesterRoutes       = require('./routes/semesters.routes');
const departmentRoutes     = require('./routes/departments.routes');
const teacherSubjectRoutes = require('./routes/teacherSubjects.routes');
const marksRoutes          = require('./routes/marks.routes');
const reportRoutes         = require('./routes/reports.routes');
const enrollmentRoutes     = require('./routes/enrollments.routes');

const app = express();

// ── Security & Utility Middleware ──────────────────────────
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(compression());
app.use(express.json({ limit: '10kb' }));
app.use(morgan('dev'));

// ── Rate Limiting ──────────────────────────────────────────
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  message: 'Too many requests, please try again later.',
});
app.use('/api', limiter);

// Stricter limit on auth endpoints
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20 });
app.use('/api/auth', authLimiter);

// ── Routes ─────────────────────────────────────────────────
app.use('/api/auth',             authRoutes);
app.use('/api/students',        studentRoutes);
app.use('/api/teachers',        teacherRoutes);
app.use('/api/classes',         classRoutes);
app.use('/api/subjects',        subjectRoutes);
app.use('/api/semesters',       semesterRoutes);
app.use('/api/departments',     departmentRoutes);
app.use('/api/teacher-subjects', teacherSubjectRoutes);
app.use('/api/marks',           marksRoutes);
app.use('/api/reports',         reportRoutes);
app.use('/api/enrollments',     enrollmentRoutes);

// ── Health Check ───────────────────────────────────────────
app.get('/health', (req, res) => res.json({ status: 'ok', timestamp: new Date() }));

// ── 404 Handler ────────────────────────────────────────────
app.use((req, res) => res.status(404).json({ success: false, message: 'Route not found' }));

// ── Global Error Handler ───────────────────────────────────
app.use(errorHandler);

// ── Start Server ───────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => logger.info(`Server running on port ${PORT} [${process.env.NODE_ENV}]`));

module.exports = app;
