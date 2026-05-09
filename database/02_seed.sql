-- ============================================================
-- SEED DATA — Sample records for development & demo
-- ============================================================

-- Roles
INSERT INTO roles (name) VALUES
  ('admin'),
  ('subject_teacher'),
  ('homeroom_teacher'),
  ('student');

-- Departments (named after subjects per spec)
INSERT INTO departments (name) VALUES
  ('Mathematics'),
  ('English'),
  ('Biology'),
  ('Chemistry'),
  ('Physics');

-- Users — all passwords are bcrypt hash of "Password123!"
INSERT INTO users (full_name, email, password_hash, role_id) VALUES
  ('System Admin',    'admin@school.edu',    '$2a$10$yJFdamWMkP6wGJXx7EUWr.746QMN5nW3opMzNTflusnNCq1q67gze', 1),
  ('Ujulu Bekele',    'ujulu@school.edu',    '$2a$10$yJFdamWMkP6wGJXx7EUWr.746QMN5nW3opMzNTflusnNCq1q67gze', 3),
  ('Abebe Girma',     'abebe@school.edu',    '$2a$10$yJFdamWMkP6wGJXx7EUWr.746QMN5nW3opMzNTflusnNCq1q67gze', 2),
  ('Tigist Haile',    'tigist@school.edu',   '$2a$10$yJFdamWMkP6wGJXx7EUWr.746QMN5nW3opMzNTflusnNCq1q67gze', 2),
  ('Dawit Lemma',     'dawit@school.edu',    '$2a$10$yJFdamWMkP6wGJXx7EUWr.746QMN5nW3opMzNTflusnNCq1q67gze', 2),
  ('Stud One',        'stud1@school.edu',    '$2a$10$yJFdamWMkP6wGJXx7EUWr.746QMN5nW3opMzNTflusnNCq1q67gze', 4),
  ('Stud Two',        'stud2@school.edu',    '$2a$10$yJFdamWMkP6wGJXx7EUWr.746QMN5nW3opMzNTflusnNCq1q67gze', 4),
  ('Stud Three',      'stud3@school.edu',    '$2a$10$yJFdamWMkP6wGJXx7EUWr.746QMN5nW3opMzNTflusnNCq1q67gze', 4),
  ('Stud Four',       'stud4@school.edu',    '$2a$10$yJFdamWMkP6wGJXx7EUWr.746QMN5nW3opMzNTflusnNCq1q67gze', 4),
  ('Hunde Tesfa',     'hunde@school.edu',    '$2a$10$yJFdamWMkP6wGJXx7EUWr.746QMN5nW3opMzNTflusnNCq1q67gze', 4),
  ('Yoni Kebede',     'yoni@school.edu',     '$2a$10$yJFdamWMkP6wGJXx7EUWr.746QMN5nW3opMzNTflusnNCq1q67gze', 4),
  ('Chala Bekele',    'chala@school.edu',    '$2a$10$yJFdamWMkP6wGJXx7EUWr.746QMN5nW3opMzNTflusnNCq1q67gze', 4),
  ('Ermi Hailu',      'ermi@school.edu',     '$2a$10$yJFdamWMkP6wGJXx7EUWr.746QMN5nW3opMzNTflusnNCq1q67gze', 4),
  ('Aba Negash',      'aba@school.edu',      '$2a$10$yJFdamWMkP6wGJXx7EUWr.746QMN5nW3opMzNTflusnNCq1q67gze', 4);

-- Teachers
INSERT INTO teachers (user_id, department_id, employee_code) VALUES
  (2, 1, 'TCH-001'),  -- Ujulu (homeroom, maths dept)
  (3, 1, 'TCH-002'),  -- Abebe (maths)
  (4, 2, 'TCH-003'),  -- Tigist (english)
  (5, 3, 'TCH-004');  -- Dawit (biology)

-- Academic Year
INSERT INTO academic_years (year_label, is_current) VALUES
  ('2025/2026', TRUE);

-- Semesters
INSERT INTO semesters (academic_year_id, semester_number, is_current, start_date, end_date) VALUES
  (1, 1, TRUE,  '2025-09-01', '2026-01-31'),
  (1, 2, FALSE, '2026-02-01', '2026-06-30');

-- Classes
INSERT INTO classes (grade, section, academic_year_id, homeroom_teacher_id) VALUES
  ('9', 'A', 1, 1);  -- Grade 9A, homeroom = Ujulu

-- Subjects
INSERT INTO subjects (name, code, max_mark, pass_mark, department_id) VALUES
  ('Mathematics', 'MATH',  100, 50, 1),
  ('English',     'ENG',   100, 50, 2),
  ('Biology',     'BIO',   100, 50, 3),
  ('Chemistry',   'CHEM',  100, 50, 4),
  ('Physics',     'PHY',   100, 50, 5),
  ('History',     'HIST',  100, 50, NULL),
  ('Geography',   'GEO',   100, 50, NULL),
  ('Civics',      'CIV',   100, 50, NULL),
  ('Economics',   'ECON',  100, 50, NULL),
  ('Sociology',   'SOC',   100, 50, NULL);

-- Teacher-Subject assignments (class 1, semester 1)
INSERT INTO teacher_subjects (teacher_id, subject_id, class_id, semester_id) VALUES
  (2, 1, 1, 1),  -- Abebe teaches Maths, Grade 9A, Sem 1
  (3, 2, 1, 1),  -- Tigist teaches English
  (4, 3, 1, 1),  -- Dawit teaches Biology
  (1, 4, 1, 1),  -- Ujulu teaches Chemistry
  (1, 5, 1, 1);  -- Ujulu teaches Physics

-- Students
INSERT INTO students (user_id, student_id, gender) VALUES
  (6, 'ABC001/16', 'M'),
  (7, 'ABC002/16', 'F'),
  (8, 'ABC003/16', 'M'),
  (9, 'ABC004/16', 'F'),
  (10, 'ABC005/16', 'M'),  -- Hunde
  (11, 'ABC006/16', 'M'),  -- Yoni
  (12, 'ABC007/16', 'M'),  -- Chala
  (13, 'ABC008/16', 'F'),  -- Ermi
  (14, 'ABC009/16', 'M');  -- Aba

-- Enrollments (all 9 students in Grade 9A, Semester 1)
INSERT INTO student_enrollments (student_id, class_id, semester_id) VALUES
  (1, 1, 1),
  (2, 1, 1),
  (3, 1, 1),
  (4, 1, 1),
  (5, 1, 1),  -- Hunde
  (6, 1, 1),  -- Yoni
  (7, 1, 1),  -- Chala
  (8, 1, 1),  -- Ermi
  (9, 1, 1);  -- Aba

-- Marks (matching the sample report card from the guideline)
-- STUD 1: 88, 74, 65, 90, 55 = 372
INSERT INTO marks (student_id, subject_id, semester_id, class_id, score, entered_by, submitted) VALUES
  (1, 1, 1, 1, 88, 2, TRUE),
  (1, 2, 1, 1, 74, 3, TRUE),
  (1, 3, 1, 1, 65, 4, TRUE),
  (1, 4, 1, 1, 90, 1, TRUE),
  (1, 5, 1, 1, 55, 1, TRUE),
-- STUD 2: 77, 64, 55, 80, 45 = 321
  (2, 1, 1, 1, 77, 2, TRUE),
  (2, 2, 1, 1, 64, 3, TRUE),
  (2, 3, 1, 1, 55, 4, TRUE),
  (2, 4, 1, 1, 80, 1, TRUE),
  (2, 5, 1, 1, 45, 1, TRUE),
-- STUD 3: 66, 54, 45, 70, 35 = 270
  (3, 1, 1, 1, 66, 2, TRUE),
  (3, 2, 1, 1, 54, 3, TRUE),
  (3, 3, 1, 1, 45, 4, TRUE),
  (3, 4, 1, 1, 70, 1, TRUE),
  (3, 5, 1, 1, 35, 1, TRUE),
-- STUD 4: 55, 44, 35, 60, 25 = 219
  (4, 1, 1, 1, 55, 2, TRUE),
  (4, 2, 1, 1, 44, 3, TRUE),
  (4, 3, 1, 1, 35, 4, TRUE),
  (4, 4, 1, 1, 60, 1, TRUE),
  (4, 5, 1, 1, 25, 1, TRUE),
-- HUNDE (STUD 5): 92, 85, 78, 88, 90 = 433 (Top Student)
  (5, 1, 1, 1, 92, 2, TRUE),
  (5, 2, 1, 1, 85, 3, TRUE),
  (5, 3, 1, 1, 78, 4, TRUE),
  (5, 4, 1, 1, 88, 1, TRUE),
  (5, 5, 1, 1, 90, 1, TRUE),
-- YONI (STUD 6): 75, 68, 72, 70, 65 = 350
  (6, 1, 1, 1, 75, 2, TRUE),
  (6, 2, 1, 1, 68, 3, TRUE),
  (6, 3, 1, 1, 72, 4, TRUE),
  (6, 4, 1, 1, 70, 1, TRUE),
  (6, 5, 1, 1, 65, 1, TRUE),
-- CHALA (STUD 7): 82, 79, 85, 80, 88 = 414
  (7, 1, 1, 1, 82, 2, TRUE),
  (7, 2, 1, 1, 79, 3, TRUE),
  (7, 3, 1, 1, 85, 4, TRUE),
  (7, 4, 1, 1, 80, 1, TRUE),
  (7, 5, 1, 1, 88, 1, TRUE),
-- ERMI (STUD 8): 70, 65, 68, 72, 60 = 335
  (8, 1, 1, 1, 70, 2, TRUE),
  (8, 2, 1, 1, 65, 3, TRUE),
  (8, 3, 1, 1, 68, 4, TRUE),
  (8, 4, 1, 1, 72, 1, TRUE),
  (8, 5, 1, 1, 60, 1, TRUE),
-- ABA (STUD 9): 48, 42, 38, 45, 40 = 213 (Failed)
  (9, 1, 1, 1, 48, 2, TRUE),
  (9, 2, 1, 1, 42, 3, TRUE),
  (9, 3, 1, 1, 38, 4, TRUE),
  (9, 4, 1, 1, 45, 1, TRUE),
  (9, 5, 1, 1, 40, 1, TRUE);
