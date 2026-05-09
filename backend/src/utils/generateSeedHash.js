/**
 * Run once: node src/utils/generateSeedHash.js
 * Prints bcrypt hash for "Password123!" to use in seed SQL.
 */
const bcrypt = require('bcryptjs');

async function main() {
  const hash = await bcrypt.hash('Password123!', 10);
  console.log('\nBcrypt hash for Password123!:');
  console.log(hash);
  console.log('\nUse this in 02_seed.sql to replace placeholder hashes.\n');
}
main();
