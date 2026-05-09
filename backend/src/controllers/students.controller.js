const { query } = require('../config/db');
const { success, created, notFound, badRequest } = require('../utils/apiResponse');

/**
 * GET /api/students
 * Admin: all students. Student: own record only.
 */
exports.getAll = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search = '', classId, semesterId } = req.query;
    const offset = (page - 1) * limit;

    let baseQuery = `
      SELECT s.id, s.student_id, s.gender, s.date_of_birth, s.phone,
             u.full_name, u.email, u.is_active,
             c.grade, c.section,
             se.semester_id
      FROM students s
      JOIN users u ON u.id = s.user_id
      LEFT JOIN student_enrollments se ON se.student_id = s.id
      LEFT JOIN classes c ON c.id = se.class_id
      WHERE 1=1
    `;
    const params = [];
    let idx = 1;

    if (search) {
      baseQuery += ` AND (u.full_name ILIKE $${idx} OR s.student_id ILIKE $${idx})`;
      params.push(`%${search}%`);
      idx++;
    }
    if (classId) {
      baseQuery += ` AND se.class_id = $${idx++}`;
      params.push(classId);
    }
    if (semesterId) {
      baseQuery += ` AND se.semester_id = $${idx++}`;
      params.push(semesterId);
    }

    const countResult = await query(
      `SELECT COUNT(*) FROM (${baseQuery}) t`,
      params
    );

    baseQuery += ` ORDER BY u.full_name LIMIT $${idx++} OFFSET $${idx++}`;
    params.push(limit, offset);

    const { rows } = await query(baseQuery, params);

    return success(res, {
      students: rows,
      total: parseInt(countResult.rows[0].count, 10),
      page: parseInt(page, 10),
      pages: Math.ceil(countResult.rows[0].count / limit),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/students/:id
 */
exports.getOne = async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT s.*, u.full_name, u.email, u.is_active
       FROM students s JOIN users u ON u.id = s.user_id
       WHERE s.id = $1`,
      [req.params.id]
    );
    if (!rows.length) return notFound(res, 'Student not found');

    // Students can only view their own record
    if (req.user.role === 'student') {
      const { rows: own } = await query(
        'SELECT id FROM students WHERE user_id = $1', [req.user.id]
      );
      if (!own.length || own[0].id !== parseInt(req.params.id, 10)) {
        return notFound(res, 'Student not found');
      }
    }

    return success(res, rows[0]);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/students  (admin only — user must already exist)
 */
exports.create = async (req, res, next) => {
  try {
    const { userId, studentId, gender, dateOfBirth, phone, address } = req.body;

    const { rows } = await query(
      `INSERT INTO students (user_id, student_id, gender, date_of_birth, phone, address)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [userId, studentId, gender, dateOfBirth || null, phone || null, address || null]
    );
    return created(res, rows[0], 'Student created');
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/students/:id
 */
exports.update = async (req, res, next) => {
  try {
    const { fullName, gender, dateOfBirth, phone, address } = req.body;
    const { id } = req.params;

    const { rows: existing } = await query('SELECT * FROM students WHERE id = $1', [id]);
    if (!existing.length) return notFound(res, 'Student not found');

    if (fullName) {
      await query('UPDATE users SET full_name = $1 WHERE id = $2', [fullName, existing[0].user_id]);
    }

    const { rows } = await query(
      `UPDATE students SET gender = COALESCE($1, gender),
         date_of_birth = COALESCE($2, date_of_birth),
         phone = COALESCE($3, phone),
         address = COALESCE($4, address)
       WHERE id = $5 RETURNING *`,
      [gender, dateOfBirth, phone, address, id]
    );
    return success(res, rows[0], 'Student updated');
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/students/:id  (soft delete via user deactivation)
 */
exports.remove = async (req, res, next) => {
  try {
    const { rows } = await query('SELECT user_id FROM students WHERE id = $1', [req.params.id]);
    if (!rows.length) return notFound(res, 'Student not found');

    await query('UPDATE users SET is_active = FALSE WHERE id = $1', [rows[0].user_id]);
    return success(res, null, 'Student deactivated');
  } catch (err) {
    next(err);
  }
};
