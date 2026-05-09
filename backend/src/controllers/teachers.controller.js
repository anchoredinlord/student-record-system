const { query } = require('../config/db');
const { success, created, notFound } = require('../utils/apiResponse');

/**
 * GET /api/teachers
 */
exports.getAll = async (req, res, next) => {
  try {
    const { search = '', page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const { rows } = await query(
      `SELECT t.id, t.employee_code, t.phone,
              u.full_name, u.email, u.is_active,
              d.name AS department,
              r.name AS role,
              COUNT(DISTINCT ts.subject_id) AS subjects_count,
              COUNT(DISTINCT ts.class_id)   AS classes_count
       FROM teachers t
       JOIN users u       ON u.id = t.user_id
       JOIN roles r       ON r.id = u.role_id
       LEFT JOIN departments d ON d.id = t.department_id
       LEFT JOIN teacher_subjects ts ON ts.teacher_id = t.id
       WHERE u.full_name ILIKE $1 OR t.employee_code ILIKE $1
       GROUP BY t.id, u.full_name, u.email, u.is_active, d.name, r.name
       ORDER BY u.full_name
       LIMIT $2 OFFSET $3`,
      [`%${search}%`, limit, offset]
    );

    const count = await query(
      `SELECT COUNT(*) FROM teachers t JOIN users u ON u.id = t.user_id
       WHERE u.full_name ILIKE $1 OR t.employee_code ILIKE $1`,
      [`%${search}%`]
    );

    return success(res, {
      teachers: rows,
      total: parseInt(count.rows[0].count, 10),
      page: parseInt(page, 10),
      pages: Math.ceil(count.rows[0].count / limit),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/teachers/:id
 */
exports.getOne = async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT t.*, u.full_name, u.email, u.is_active, d.name AS department
       FROM teachers t
       JOIN users u ON u.id = t.user_id
       LEFT JOIN departments d ON d.id = t.department_id
       WHERE t.id = $1`,
      [req.params.id]
    );
    if (!rows.length) return notFound(res, 'Teacher not found');
    return success(res, rows[0]);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/teachers  (admin only — user must already exist)
 */
exports.create = async (req, res, next) => {
  try {
    const { userId, departmentId, employeeCode, phone } = req.body;
    const { rows } = await query(
      `INSERT INTO teachers (user_id, department_id, employee_code, phone)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [userId, departmentId || null, employeeCode, phone || null]
    );
    return created(res, rows[0], 'Teacher created');
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/teachers/:id
 */
exports.update = async (req, res, next) => {
  try {
    const { departmentId, phone, fullName } = req.body;
    const { rows: existing } = await query('SELECT * FROM teachers WHERE id = $1', [req.params.id]);
    if (!existing.length) return notFound(res, 'Teacher not found');

    if (fullName) {
      await query('UPDATE users SET full_name = $1 WHERE id = $2', [fullName, existing[0].user_id]);
    }
    const { rows } = await query(
      `UPDATE teachers SET
         department_id = COALESCE($1, department_id),
         phone = COALESCE($2, phone)
       WHERE id = $3 RETURNING *`,
      [departmentId, phone, req.params.id]
    );
    return success(res, rows[0], 'Teacher updated');
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/teachers/:id  (soft delete)
 */
exports.remove = async (req, res, next) => {
  try {
    const { rows } = await query('SELECT user_id FROM teachers WHERE id = $1', [req.params.id]);
    if (!rows.length) return notFound(res, 'Teacher not found');
    await query('UPDATE users SET is_active = FALSE WHERE id = $1', [rows[0].user_id]);
    return success(res, null, 'Teacher deactivated');
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/teachers/:id/subjects  — subjects assigned to a teacher
 */
exports.getSubjects = async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT ts.id, sub.name AS subject, sub.code,
              c.grade, c.section,
              sem.semester_number, ay.year_label
       FROM teacher_subjects ts
       JOIN subjects sub  ON sub.id = ts.subject_id
       JOIN classes c     ON c.id = ts.class_id
       JOIN semesters sem ON sem.id = ts.semester_id
       JOIN academic_years ay ON ay.id = sem.academic_year_id
       WHERE ts.teacher_id = $1
       ORDER BY ay.year_label DESC, sem.semester_number`,
      [req.params.id]
    );
    return success(res, rows);
  } catch (err) {
    next(err);
  }
};
