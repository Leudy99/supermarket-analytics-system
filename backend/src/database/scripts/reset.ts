import { createPool } from '../database.service';

/** Solo desarrollo: borra y recrea el esquema public. */
async function main() {
  const pool = createPool();
  await pool.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  console.log('Esquema public recreado');
  await pool.end();
}
main();
