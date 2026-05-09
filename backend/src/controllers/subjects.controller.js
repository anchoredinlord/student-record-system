const { query } = require('../config/db');
const { success, created, notFound } = require('../utils/apiResponse');

exports.getAll = async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT s.id, s.name, s.code, s.max_mark, s.pass_mark,
              d.name AS department
       FROM subjects s
       LEFT JOIN departments d ON d.id = s.department_id
       ORDER BY s.name`
    );
    return success(res, rows);
  } catch (err) { next(err); }
};

exports.create = async (req, res, next) => {
  try {
    const { name, code, maxMark = 100, passMark = 50, departmentId } = req.body;
    const { rows } = await query(
      `INSERT INTO subjects (name, code, max_mark, pass_mark, department_id)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [name, code, maxMark, passMark, departmentId || null]
    );
    return created(res, rows[0], 'Subject created');
  } catch (err) { next(err); }
};

exports.update = async (req, res, next) => {
  try {
    const { name, code, maxMark, passMark, departmentId } = req.body;
    const { rows } = await query(
      `UPDATE subjects SET
         name = COALESCE($1, name),
         code = COALESCE($2, code),
         max_mark = COALESCE($3, max_mark),
         pass_mark = COALESCE($4, pass_mark),
         department_id = COALESCE($5, department_id)
       WHERE id = $6 RETURNING *`,
      [name, code, maxMark, passMark, departmentId, req.params.id]
    );
    if (!rows.length) return notFound(res, 'Subject not found');
    return success(res, rows[0], 'Subject updated');
  } catch (err) { next(err); }
};

exports.remove = async (req, res, next) => {
  try {
    const { rows } = await query('DELETE FROM subjects WHERE id = $1 RETURNING id', [req.params.id]);
    if (!rows.length) return notFound(res, 'Subject not found');
    return success(res, null, 'Subject deleted');
  } catch (err) { next(err); }
};
