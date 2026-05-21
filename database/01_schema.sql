-- ============================================================
-- Student Academic Record Management System
-- PostgreSQL Schema — Normalized to 3NF
-- ============================================================

-- Drop and recreate database (run separately in psql)
-- CREATE DATABASE student_record_db;
-- \c student_record_db

-- ============================================================
-- EXTENSIONS
-- ============================================================
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- ROLES TABLE
-- Stores system roles: admin, subject_teacher, homeroom_teacher, student
-- 1NF: atomic values; 2NF/3NF: no partial/transitive deps
-- ============================================================
CREATE TABLE roles (
    id        SERIAL PRIMARY KEY,
    name      VARCHAR(50) UNIQUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- USERS TABLE
-- Central auth table. Role FK ensures referential integrity.
-- ============================================================
CREATE TABLE users (
    id            SERIAL PRIMARY KEY,
    full_name     VARCHAR(100) NOT NULL,
    email         VARCHAR(150) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role_id       INT NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
    is_active     BOOLEAN DEFAULT TRUE,
    created_at    TIMESTAMPTZ DEFAULT NOW(),
    updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- DEPARTMENTS TABLE
-- Each department is named after a subject area (e.g., Mathematics)
-- ============================================================
CREATE TABLE departments (
    id         SERIAL PRIMARY KEY,
    name       VARCHAR(100) UNIQUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TEACHERS TABLE
-- Extends users. Separated to avoid null columns (3NF).
-- ============================================================
CREATE TABLE teachers (
    id            SERIAL PRIMARY KEY,
    user_id       INT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    department_id INT REFERENCES departments(id) ON DELETE SET NULL,
    employee_code VARCHAR(20) UNIQUE NOT NULL,
    phone         VARCHAR(20),
    created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- ACADEMIC YEARS TABLE
-- e.g., "2025/2026"
-- ============================================================
CREATE TABLE academic_years (
    id         SERIAL PRIMARY KEY,
    year_label VARCHAR(20) UNIQUE NOT NULL,  -- e.g. "2025/2026"
    is_current BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- SEMESTERS TABLE
-- Each semester belongs to an academic year
-- ============================================================
CREATE TABLE semesters (
    id               SERIAL PRIMARY KEY,
    academic_year_id INT NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
    semester_number  SMALLINT NOT NULL CHECK (semester_number IN (1, 2)),
    is_current       BOOLEAN DEFAULT FALSE,
    start_date       DATE,
    end_date         DATE,
    created_at       TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (academic_year_id, semester_number)
);

-- ============================================================
-- CLASSES TABLE
-- e.g., Grade 9A. One homeroom teacher per class per semester.
-- ============================================================
CREATE TABLE classes (
    id                  SERIAL PRIMARY KEY,
    grade               VARCHAR(10) NOT NULL,   -- e.g. "9"
    section             VARCHAR(5) NOT NULL,    -- e.g. "A"
    academic_year_id    INT NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
    homeroom_teacher_id INT REFERENCES teachers(id) ON DELETE SET NULL,
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (grade, section, academic_year_id)
);

-- ============================================================
-- SUBJECTS TABLE
-- Scalable: new subjects can be added without schema changes.
-- category: 'Natural Science' | 'Social Science'
-- ============================================================
CREATE TABLE subjects (
    id            SERIAL PRIMARY KEY,
    name          VARCHAR(100) UNIQUE NOT NULL,
    code          VARCHAR(20) UNIQUE NOT NULL,
    max_mark      SMALLINT NOT NULL DEFAULT 100,
    pass_mark     SMALLINT NOT NULL DEFAULT 50,
    category      VARCHAR(30) NOT NULL DEFAULT 'Natural Science'
                  CHECK (category IN ('Natural Science', 'Social Science')),
    department_id INT REFERENCES departments(id) ON DELETE SET NULL,
    created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TEACHER_SUBJECTS (Junction Table)
-- Many-to-many: a teacher can teach multiple subjects,
-- a subject can be taught by multiple teachers (different classes)
-- ============================================================
CREATE TABLE teacher_subjects (
    id         SERIAL PRIMARY KEY,
    teacher_id INT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
    subject_id INT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    class_id   INT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    semester_id INT NOT NULL REFERENCES semesters(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (teacher_id, subject_id, class_id, semester_id)
);

-- ============================================================
-- STUDENTS TABLE
-- Extends users. Separated for 3NF compliance.
-- ============================================================
CREATE TABLE students (
    id            SERIAL PRIMARY KEY,
    user_id       INT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    student_id    VARCHAR(20) UNIQUE NOT NULL,  -- e.g. "ABC001/16"
    gender        CHAR(1) NOT NULL CHECK (gender IN ('M', 'F')),
    date_of_birth DATE,
    phone         VARCHAR(20),
    address       TEXT,
    created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- STUDENT_ENROLLMENTS (Junction Table)
-- A student is enrolled in one class per semester.
-- ============================================================
CREATE TABLE student_enrollments (
    id          SERIAL PRIMARY KEY,
    student_id  INT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    class_id    INT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    semester_id INT NOT NULL REFERENCES semesters(id) ON DELETE CASCADE,
    enrolled_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (student_id, semester_id)  -- one class per semester
);

-- ============================================================
-- MARKS TABLE
-- Core table. Stores one mark per student per subject per semester.
-- Constraints enforce business rules (max 100, min 0).
-- ============================================================
CREATE TABLE marks (
    id            SERIAL PRIMARY KEY,
    student_id    INT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    subject_id    INT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    semester_id   INT NOT NULL REFERENCES semesters(id) ON DELETE CASCADE,
    class_id      INT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    score         NUMERIC(5,2) NOT NULL CHECK (score >= 0 AND score <= 100),
    entered_by    INT REFERENCES teachers(id) ON DELETE SET NULL,  -- subject teacher
    submitted     BOOLEAN DEFAULT FALSE,
    submitted_at  TIMESTAMPTZ,
    created_at    TIMESTAMPTZ DEFAULT NOW(),
    updated_at    TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (student_id, subject_id, semester_id)
);

-- ============================================================
-- REPORT_CARDS TABLE
-- Computed summary per student per semester. Generated after
-- homeroom teacher publishes results.
-- ============================================================
CREATE TABLE report_cards (
    id            SERIAL PRIMARY KEY,
    student_id    INT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    semester_id   INT NOT NULL REFERENCES semesters(id) ON DELETE CASCADE,
    class_id      INT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    total_score   NUMERIC(7,2),
    average_score NUMERIC(5,2),
    rank          INT,
    status        VARCHAR(10) CHECK (status IN ('PASS', 'FAIL')),
    is_published  BOOLEAN DEFAULT FALSE,
    published_at  TIMESTAMPTZ,
    generated_at  TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (student_id, semester_id)
);

-- ============================================================
-- AUDIT_LOGS TABLE
-- Tracks all critical actions for security and traceability.
-- ============================================================
CREATE TABLE audit_logs (
    id          SERIAL PRIMARY KEY,
    user_id     INT REFERENCES users(id) ON DELETE SET NULL,
    action      VARCHAR(100) NOT NULL,
    table_name  VARCHAR(50),
    record_id   INT,
    old_value   JSONB,
    new_value   JSONB,
    ip_address  INET,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- INDEXES for performance
-- ============================================================
CREATE INDEX idx_marks_student    ON marks(student_id);
CREATE INDEX idx_marks_subject    ON marks(subject_id);
CREATE INDEX idx_marks_semester   ON marks(semester_id);
CREATE INDEX idx_marks_class      ON marks(class_id);
CREATE INDEX idx_enrollments_sem  ON student_enrollments(semester_id);
CREATE INDEX idx_report_semester  ON report_cards(semester_id);
CREATE INDEX idx_users_email      ON users(email);
CREATE INDEX idx_audit_user       ON audit_logs(user_id);
CREATE INDEX idx_audit_created    ON audit_logs(created_at);

-- ============================================================
-- MIGRATIONS — run these on existing databases that were
-- created before the category column was added to subjects.
-- Safe to run multiple times (IF NOT EXISTS / ON CONFLICT).
-- ============================================================

-- Add category column to subjects (if upgrading from older schema)
ALTER TABLE subjects
    ADD COLUMN IF NOT EXISTS category VARCHAR(30)
    NOT NULL DEFAULT 'Natural Science'
    CHECK (category IN ('Natural Science', 'Social Science'));

-- Set correct categories for all existing subjects
UPDATE subjects
SET category = CASE
    WHEN name IN ('Mathematics', 'Physics', 'Chemistry', 'Biology')
        THEN 'Natural Science'
    ELSE 'Social Science'
END
WHERE category = 'Natural Science';  -- only update rows still at default
