const { Pool } = require('pg');

const connectionString = process.env.DATABASE_URL || '';
const useSsl = connectionString.toLowerCase().includes('supabase');

const pool = connectionString
  ? new Pool({
      connectionString,
      ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
    })
  : null;

if (pool) {
  pool.on('error', (err) => {
    console.error('[DB Pool Error]', err.message);
  });
}

async function query(text, params = []) {
  if (!pool) {
    const err = new Error('DATABASE_URL is not configured. Add server/.env for festora_db.');
    err.statusCode = 500;
    throw err;
  }
  return pool.query(text, params);
}

async function getClient() {
  if (!pool) {
    const err = new Error('DATABASE_URL is not configured. Add server/.env for festora_db.');
    err.statusCode = 500;
    throw err;
  }
  return pool.connect();
}

async function checkConnection() {
  if (!pool) {
    console.warn('[Festora DB] DATABASE_URL not set — running in unconfigured DB mode. Copy server/.env.example to server/.env and add your second Supabase URL.');
    return false;
  }
  try {
    await pool.query('SELECT 1');
    console.log('[Festora DB] PostgreSQL connection verified.');
    return true;
  } catch (err) {
    console.warn(`[Festora DB] Could not connect to PostgreSQL: ${err.message}`);
    return false;
  }
}

module.exports = {
  pool,
  query,
  getClient,
  checkConnection,
};
