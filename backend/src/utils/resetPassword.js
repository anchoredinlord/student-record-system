/**
 * Usage: node src/utils/resetPassword.js <email> <newpassword>
 * Example: node src/utils/resetPassword.js tigist@school.edu Password123!
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { query, pool } = require('../config/db');

async function main() {
  const email    = process.argv[2];
  const password = process.argv[3];

  if (!email || !password) {
    console.error('Usage: node resetPassword.js <email> <password>');
    process.exit(1);
  }

  const hash = await bcrypt.hash(password, 10);

  const { rows } = await query(
    'UPDATE users SET password_hash = $1 WHERE email = $2 RETURNING full_name, email',
    [hash, email.toLowerCase().trim()]
  );

  if (!rows.length) {
    console.error('No user found with email:', email);
  } else {
    console.log('Password reset successfully for:', rows[0].full_name, '|', rows[0].email);
  }

  pool.end();
}

main().catch(err => { console.error(err); process.exit(1); });
