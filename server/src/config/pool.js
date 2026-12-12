const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const { PGlite } = require('@electric-sql/pglite');

const connectionString = process.env.DATABASE_URL || '';
const useSsl = connectionString.toLowerCase().includes('supabase');

let pgPool = connectionString
  ? new Pool({
      connectionString,
      ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
      connectionTimeoutMillis: 2500,
    })
  : null;

if (pgPool) {
  pgPool.on('error', (err) => {
    console.error('[DB Pool Error]', err.message);
  });
}

let usePglite = !pgPool;
let pgliteInstance = null;
let initPromise = null;
let txLock = Promise.resolve();

async function getPGlite() {
  if (pgliteInstance) return pgliteInstance;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const dataDir = path.resolve(__dirname, '../../.pglite-data');
    const db = new PGlite(dataDir);
    await db.waitReady;

    const check = await db.query(
      "SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'members') AS ready"
    );

    if (!check.rows[0]?.ready) {
      console.log('[Festora DB] Initializing embedded PostgreSQL (PGlite) with Festora schema & seeds...');
      const sqlDir = path.resolve(__dirname, '../../../database');
      const files = ['schema.sql', 'alter_examples.sql', 'views.sql', 'functions.sql', 'triggers.sql', 'seeds.sql'];
      for (const file of files) {
        const sql = fs.readFileSync(path.join(sqlDir, file), 'utf8');
        await db.exec(sql);
        console.log(`[Festora DB] Executed ${file}`);
      }
      console.log('[Festora DB] Embedded PostgreSQL ready with 22 tables, 7 views, 5 functions, 6 triggers, and seed data.');
    }

    pgliteInstance = db;
    return db;
  })();

  return initPromise;
}

async function query(text, params = []) {
  if (!usePglite && pgPool) {
    return pgPool.query(text, params);
  }
  const db = await getPGlite();
  return db.query(text, params);
}

async function getClient() {
  if (!usePglite && pgPool) {
    return pgPool.connect();
  }
  const db = await getPGlite();
  let releaseLock;
  const prev = txLock;
  txLock = new Promise((resolve) => {
    releaseLock = resolve;
  });
  await prev;

  let released = false;
  return {
    query: (text, params = []) => db.query(text, params),
    release: () => {
      if (!released) {
        released = true;
        releaseLock();
      }
    },
  };
}

async function checkConnection() {
  if (pgPool && !usePglite) {
    try {
      await pgPool.query('SELECT 1');
      console.log('[Festora DB] External PostgreSQL connection verified.');
      return true;
    } catch (err) {
      console.warn(`[Festora DB] External PostgreSQL unavailable (${err.message}) — falling back to embedded PostgreSQL (PGlite).`);
      usePglite = true;
    }
  }
  try {
    await getPGlite();
    console.log('[Festora DB] Embedded PostgreSQL (PGlite) connection verified.');
    return true;
  } catch (err) {
    console.error(`[Festora DB] Embedded PostgreSQL init failed: ${err.message}`);
    return false;
  }
}

module.exports = {
  pool: pgPool,
  query,
  getClient,
  checkConnection,
};
