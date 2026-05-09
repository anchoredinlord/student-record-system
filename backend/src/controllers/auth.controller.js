const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../config/db');
const { success, badRequest, unauthorized } = require('../utils/apiResponse');

const signToken = (user) =>
  jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

/**
 * POST /api/auth/login
 */
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const { rows } = await query(
      `SELECT u.id, u.full_name, u.email, u.password_hash, u.is_active, r.name AS role
       FROM users u JOIN roles r ON r.id = u.role_id
       WHERE u.email = $1`,
      [email.toLowerCase().trim()]
    );

    const user = rows[0];
    if (!user || !user.is_active) return unauthorized(res, 'Invalid credentials');

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return unauthorized(res, 'Invalid credentials');

    const token = signToken(user);

    return success(res, {
      token,
      user: { id: user.id, fullName: user.full_name, email: user.email, role: user.role },
    }, 'Login successful');
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/auth/register  (admin only — creates any user type)
 */
exports.register = async (req, res, next) => {
  try {
    const { fullName, email, password, roleId } = req.body;

    const hash = await bcrypt.hash(password, 10);

    const { rows } = await query(
      `INSERT INTO users (full_name, email, password_hash, role_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, full_name, email`,
      [fullName, email.toLowerCase().trim(), hash, roleId]
    );

    return success(res, rows[0], 'User created', 201);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/auth/me
 */
exports.getMe = async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT u.id, u.full_name, u.email, r.name AS role, u.created_at
       FROM users u JOIN roles r ON r.id = u.role_id
       WHERE u.id = $1`,
      [req.user.id]
    );
    return success(res, rows[0]);
  } catch (err) {
    next(err);
  }
};
