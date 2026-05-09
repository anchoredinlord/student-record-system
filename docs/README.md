# Student Academic Record Management System (SARMS)

> Advanced Database Systems — Project I  
> Tech Stack: React + Tailwind · Node.js + Express · PostgreSQL

---

## Project Structure

```
student-record-system/
├── frontend/          # React + Vite + Tailwind CSS
│   └── src/
│       ├── components/
│       │   ├── layout/   # AppLayout, Sidebar, TopBar
│       │   └── ui/       # Button, Input, Modal, Table, Badge, StatCard
│       ├── context/      # AuthContext (JWT state)
│       ├── lib/          # Axios instance with interceptors
│       ├── pages/
│       │   ├── admin/    # Dashboard, Students, Teachers, Classes, Subjects, Reports
│       │   ├── teacher/  # Dashboard, MarksEntry
│       │   └── student/  # Dashboard, MyResult
│       └── App.jsx       # Routes + role guards
│
├── backend/           # Node.js + Express REST API
│   └── src/
│       ├── config/       # db.js (pg Pool)
│       ├── controllers/  # auth, students, marks, reports
│       ├── middlewares/  # auth (JWT), error, validate
│       ├── routes/       # auth, students, marks, reports
│       └── utils/        # logger, apiResponse
│
└── database/
    ├── 01_schema.sql     # All tables, constraints, indexes
    ├── 02_seed.sql       # Sample data matching guideline roster
    └── 03_queries.sql    # Advanced queries + stored procedure
```

---

## Database Design (3NF)

### Normalization Explanation

**1NF** — All tables have atomic values, a primary key, and no repeating groups.  
**2NF** — No partial dependencies. Every non-key attribute depends on the whole PK.  
**3NF** — No transitive dependencies. e.g., `department_name` is in `departments`, not repeated in `teachers` or `subjects`.

### Key Tables

| Table | Purpose |
|---|---|
| `roles` | Lookup for user roles |
| `users` | Central auth — all user types |
| `teachers` | Extends users for teacher-specific data |
| `students` | Extends users for student-specific data |
| `departments` | Named after subjects (per spec) |
| `subjects` | Scalable — add new subjects without schema change |
| `classes` | Grade + section + homeroom teacher |
| `academic_years` | e.g., 2025/2026 |
| `semesters` | Belongs to academic year |
| `teacher_subjects` | Junction: teacher ↔ subject ↔ class ↔ semester |
| `student_enrollments` | Junction: student ↔ class ↔ semester |
| `marks` | One row per student per subject per semester |
| `report_cards` | Computed: total, avg, rank, pass/fail |
| `audit_logs` | Security trail |

### ER Relationships (textual)

```
users ──< teachers >── departments
users ──< students
academic_years ──< semesters ──< classes
classes >── teachers (homeroom)
teacher_subjects: teachers × subjects × classes × semesters
student_enrollments: students × classes × semesters
marks: students × subjects × semesters × classes
report_cards: students × semesters
```

---

## API Endpoints

| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | /api/auth/login | Public | Login |
| POST | /api/auth/register | Admin | Create user |
| GET  | /api/auth/me | Any | Current user |
| GET  | /api/students | Admin/Teacher | List students |
| POST | /api/students | Admin | Create student |
| PUT  | /api/students/:id | Admin | Update student |
| DELETE | /api/students/:id | Admin | Deactivate |
| GET  | /api/marks/class/:id | Admin/Teacher | Class marks |
| GET  | /api/marks/student/:id | Any | Student marks |
| POST | /api/marks | Teacher | Enter mark |
| PUT  | /api/marks/:id | Teacher | Edit mark |
| POST | /api/marks/submit | Teacher | Submit marks |
| POST | /api/reports/generate | Admin/Homeroom | Generate report cards |
| GET  | /api/reports/class/:id | Admin/Teacher | Class roster |
| GET  | /api/reports/student/:id | Any | Student report |
| POST | /api/reports/publish | Admin/Homeroom | Publish results |
| GET  | /api/reports/analytics | Admin | Dashboard analytics |

---

## Setup & Run

### 1. Database

```sql
-- In psql:
CREATE DATABASE student_record_db;
\c student_record_db
\i database/01_schema.sql
\i database/02_seed.sql
```

### 2. Backend

```bash
cd backend
cp .env.example .env      # fill in your DB credentials
npm install
npm run dev               # runs on http://localhost:5000
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev               # runs on http://localhost:5173
```

---

## Demo Accounts (after seeding)

| Role | Email | Password |
|---|---|---|
| Admin | admin@school.edu | Password123! |
| Homeroom Teacher | ujulu@school.edu | Password123! |
| Subject Teacher | abebe@school.edu | Password123! |
| Student | stud1@school.edu | Password123! |

> Note: The seed file uses placeholder hashes. Run the register endpoint or update hashes with bcrypt to use real passwords.

---

## Deployment

### Frontend → Vercel
```bash
cd frontend && npm run build
# Push to GitHub → connect repo on vercel.com → auto-deploys
```

### Backend → Render
```
New Web Service → connect GitHub repo
Root directory: student-record-system/backend
Build command: npm install
Start command: node src/server.js
Add environment variables from .env
```

### Database → Neon (free PostgreSQL)
```
neon.tech → create project → copy connection string
Update DB_* vars in Render environment
Run schema + seed via Neon SQL editor
```

---

## Security Features

- JWT authentication with 7-day expiry
- bcrypt password hashing (10 rounds)
- Role-based authorization on every route
- express-validator input sanitization
- Parameterized queries (SQL injection prevention)
- Rate limiting: 200 req/15min global, 20 req/15min on auth
- Helmet.js security headers
- Audit log table for traceability
- Students can only view their own data
- Teachers can only edit marks they entered

---

## Ranking Logic

Uses PostgreSQL `DENSE_RANK()` window function partitioned by `class_id` and `semester_id`, ordered by `SUM(score) DESC`. This means tied scores get the same rank and no rank is skipped.

## Pass/Fail Logic

A student **FAILS** if any single subject score is below the pass mark (50). This is enforced in SQL via `CASE WHEN MIN(score) >= 50 THEN 'PASS' ELSE 'FAIL' END`.
