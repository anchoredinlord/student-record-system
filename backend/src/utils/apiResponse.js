/**
 * Standardized API response helpers.
 * All endpoints use these so the frontend always gets a consistent shape.
 */

const success = (res, data, message = 'Success', statusCode = 200) =>
  res.status(statusCode).json({ success: true, message, data });

const created = (res, data, message = 'Created') =>
  success(res, data, message, 201);

const error = (res, message = 'Server error', statusCode = 500, errors = null) =>
  res.status(statusCode).json({ success: false, message, errors });

const notFound = (res, message = 'Not found') =>
  error(res, message, 404);

const unauthorized = (res, message = 'Unauthorized') =>
  error(res, message, 401);

const forbidden = (res, message = 'Forbidden') =>
  error(res, message, 403);

const badRequest = (res, message = 'Bad request', errors = null) =>
  error(res, message, 400, errors);

module.exports = { success, created, error, notFound, unauthorized, forbidden, badRequest };
