const { query } = require('../config/db');
const { success, created, notFound } = require('../utils/apiResponse');

/**
 * GET /api/classes
 */
exports.getAll = async (req, res, next) => {
  try {
    const { academicYearId } = req.query;
    let sql = `
      SELECT c.id, c.grade, c.section,
             ay.year_label, ay.id AS academic_year_id,
             u.full_name AS homeroom_teacher,
             t.id AS homeroom_teacher_id,
             COUNT(DISTINCT se.student_id) AS student_count
      FROM classes c
      JOIN academic_years ay ON ay.id = c.academic_year_id
      LEFT JOIN teachers t   ON t.id = c.homeroom_teacher_id
      LEFT JOIN users u      ON u.id = t.user_id
      LEFT JOIN student_enrollments se ON se.class_id = c.id
      WHERE 1=1
    `;
    const params = [];
    if (academicYearId) {
      params.push(academicYearId);
      sql += ` AND c.academic_year_id = $${params.length}`;
    }
    sql += ' GROUP BY c.id, ay.year_label, ay.id, u.full_name, t.id ORDER BY c.grade::int, c.section';

    const { rows } = await query(sql, params);
    return success(res, rows);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/classes/:id
 */
exports.getOne = async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT c.*, ay.year_label, u.full_name AS homeroom_teacher
       FROM classes c
       JOIN academic_years ay ON ay.id = c.academic_year_id
       LEFT JOIN teachers t ON t.id = c.homeroom_teacher_id
       LEFT JOIN users u ON u.id = t.user_id
       WHERE c.id = $1`,
      [req.params.id]
    );
    if (!rows.length) return notFound(res, 'Class not found');
    return success(res, rows[0]);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/classes
 */
exports.create = async (req, res, next) => {
  try {
    const { grade, section, academicYearId, homeroomTeacherId } = req.body;
    const { rows } = await query(
      `INSERT INTO classes (grade, section, academic_year_id, homeroom_teacher_id)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [grade, section, academicYearId, homeroomTeacherId || null]
    );
    return created(res, rows[0], 'Class created');
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/classes/:id
 */
exports.update = async (req, res, next) => {
  try {
    const { grade, section, homeroomTeacherId } = req.body;
    const { rows } = await query(
      `UPDATE classes SET
         grade = COALESCE($1, grade),
         section = COALESCE($2, section),
         homeroom_teacher_id = COALESCE($3, homeroom_teacher_id)
       WHERE id = $4 RETURNING *`,
      [grade, section, homeroomTeacherId, req.params.id]
    );
    if (!rows.length) return notFound(res, 'Class not found');
    return success(res, rows[0], 'Class updated');
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/classes/:id/students  — students enrolled in a class
 */
exports.getStudents = async (req, res, next) => {
  try {
    const { semesterId } = req.query;
    const params = [req.params.id];
    let sql = `
      SELECT s.id, s.student_id, s.gender,
             u.full_name, u.email
      FROM student_enrollments se
      JOIN students s ON s.id = se.student_id
      JOIN users u    ON u.id = s.user_id
      WHERE se.class_id = $1
    `;
    if (semesterId) { sql += ' AND se.semester_id = $2'; params.push(semesterId); }
    sql += ' ORDER BY u.full_name';

    const { rows } = await query(sql, params);
    return success(res, rows);
  } catch (err) {
    next(err);
  }
};
