const { query, getClient } = require('../config/db');
const { success, created, notFound, forbidden, badRequest } = require('../utils/apiResponse');

/**
 * GET /api/marks/class/:classId?semesterId=
 * Returns all marks for a class in a semester (homeroom + admin).
 */
exports.getByClass = async (req, res, next) => {
  try {
    const { classId } = req.params;
    const { semesterId } = req.query;

    if (!semesterId) return badRequest(res, 'semesterId query param required');

    const { rows } = await query(
      `SELECT m.id, m.score, m.submitted, m.submitted_at,
              s.student_id, u.full_name AS student_name,
              sub.name AS subject, sub.code AS subject_code,
              sub.pass_mark,
              CASE WHEN m.score >= sub.pass_mark THEN 'PASS' ELSE 'FAIL' END AS subject_status,
              tu.full_name AS entered_by_name
       FROM marks m
       JOIN students s    ON s.id = m.student_id
       JOIN users u       ON u.id = s.user_id
       JOIN subjects sub  ON sub.id = m.subject_id
       LEFT JOIN teachers t  ON t.id = m.entered_by
       LEFT JOIN users tu ON tu.id = t.user_id
       WHERE m.class_id = $1 AND m.semester_id = $2
       ORDER BY u.full_name, sub.name`,
      [classId, semesterId]
    );
    return success(res, rows);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/marks/student/:studentId?semesterId=
 * Student views own marks; others need admin/teacher role.
 */
exports.getByStudent = async (req, res, next) => {
  try {
    const { studentId } = req.params;
    const { semesterId } = req.query;

    // Students can only see their own marks
    if (req.user.role === 'student') {
      const { rows: own } = await query(
        'SELECT id FROM students WHERE user_id = $1', [req.user.id]
      );
      if (!own.length || own[0].id !== parseInt(studentId, 10)) {
        return forbidden(res, 'Access denied');
      }
    }

    const params = [studentId];
    let sql = `
      SELECT m.id, m.score, m.submitted,
             sub.name AS subject, sub.code, sub.max_mark, sub.pass_mark,
             CASE WHEN m.score >= sub.pass_mark THEN 'PASS' ELSE 'FAIL' END AS subject_status,
             sem.semester_number, ay.year_label,
             c.grade, c.section
      FROM marks m
      JOIN subjects sub  ON sub.id = m.subject_id
      JOIN semesters sem ON sem.id = m.semester_id
      JOIN academic_years ay ON ay.id = sem.academic_year_id
      JOIN classes c     ON c.id = m.class_id
      WHERE m.student_id = $1
    `;
    if (semesterId) {
      sql += ' AND m.semester_id = $2';
      params.push(semesterId);
    }
    sql += ' ORDER BY ay.year_label, sem.semester_number, sub.name';

    const { rows } = await query(sql, params);
    return success(res, rows);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/marks  — subject teacher enters or updates a mark (upsert)
 */
exports.create = async (req, res, next) => {
  try {
    const { studentId, subjectId, semesterId, classId, score } = req.body;

    // Subject teachers: verify they are assigned to this subject+class+semester
    if (req.user.role === 'subject_teacher') {
      const { rows: teacher } = await query(
        'SELECT id FROM teachers WHERE user_id = $1', [req.user.id]
      );
      if (!teacher.length) return forbidden(res, 'Teacher record not found');

      const { rows: assigned } = await query(
        `SELECT id FROM teacher_subjects
         WHERE teacher_id = $1 AND subject_id = $2 AND class_id = $3 AND semester_id = $4`,
        [teacher[0].id, subjectId, classId, semesterId]
      );
      if (!assigned.length) return forbidden(res, 'You are not assigned to this subject/class');
    }

    // Use upsert — if mark already exists for this student+subject+semester, update it
    // This prevents 409 Conflict errors when a teacher re-saves a mark
    const { rows } = await query(
      `INSERT INTO marks (student_id, subject_id, semester_id, class_id, score, entered_by)
       VALUES ($1, $2, $3, $4, $5,
         (SELECT id FROM teachers WHERE user_id = $6))
       ON CONFLICT (student_id, subject_id, semester_id)
       DO UPDATE SET
         score      = EXCLUDED.score,
         class_id   = EXCLUDED.class_id,
         entered_by = EXCLUDED.entered_by,
         updated_at = NOW()
       RETURNING *`,
      [studentId, subjectId, semesterId, classId, score, req.user.id]
    );
    return created(res, rows[0], 'Mark recorded');
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/marks/:id  — update a mark (before submission)
 */
exports.update = async (req, res, next) => {
  try {
    const { score } = req.body;
    const { id } = req.params;

    const { rows: existing } = await query('SELECT * FROM marks WHERE id = $1', [id]);
    if (!existing.length) return notFound(res, 'Mark not found');
    if (existing[0].submitted) return badRequest(res, 'Cannot edit a submitted mark');

    // Subject teachers can only edit their own entries
    // Homeroom teachers and admin can edit any mark
    if (req.user.role === 'subject_teacher') {
      const { rows: teacher } = await query(
        'SELECT id FROM teachers WHERE user_id = $1', [req.user.id]
      );
      if (!teacher.length || existing[0].entered_by !== teacher[0].id) {
        return forbidden(res, 'You can only edit marks you entered');
      }
    }

    const { rows } = await query(
      `UPDATE marks SET score = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
      [score, id]
    );
    return success(res, rows[0], 'Mark updated');
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/marks/submit  — teacher submits all marks for a subject/class/semester
 */
exports.submit = async (req, res, next) => {
  try {
    const { subjectId, classId, semesterId } = req.body;

    const { rows: teacher } = await query(
      'SELECT id FROM teachers WHERE user_id = $1', [req.user.id]
    );
    if (!teacher.length) return forbidden(res, 'Teacher record not found');

    await query(
      `UPDATE marks SET submitted = TRUE, submitted_at = NOW()
       WHERE subject_id = $1 AND class_id = $2 AND semester_id = $3 AND entered_by = $4`,
      [subjectId, classId, semesterId, teacher[0].id]
    );
    return success(res, null, 'Marks submitted successfully');
  } catch (err) {
    next(err);
  }
};
