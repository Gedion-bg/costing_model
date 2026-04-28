require('dotenv').config();
const { Pool } = require('pg');
const { createClient } = require('@supabase/supabase-js');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false // Required for Supabase in many environments
  },
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Supabase Client (for Auth/Storage/Realtime)
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

// Wrapper to mimic mysql2 query signature ( [rows, fields] )
// Note: pg returns { rows, rowCount, fields, etc }
pool.queryOriginal = pool.query;
pool.query = async (text, params) => {
  const start = Date.now();
  try {
    const result = await pool.queryOriginal(text, params);
    
    // Mimic mysql2 return structure for common properties
    const mockResult = result.rows;
    if (text.trim().toLowerCase().startsWith('insert')) {
      mockResult.insertId = result.rows[0]?.id;
    }
    mockResult.affectedRows = result.rowCount;
    mockResult.changedRows = result.rowCount;

    return [mockResult, result.fields];
  } catch (err) {
    console.error('Database query error:', err);
    throw err;
  }
};

// Helper for getConnection (mimicking mysql2 pool.getConnection)
pool.getConnection = async () => {
  const client = await pool.connect();
  
  // Wrap client.query to match the pool.query mimicry
  const originalQuery = client.query;
  client.query = async (text, params) => {
    const res = await originalQuery.call(client, text, params);
    return [res.rows, res.fields];
  };

  // Add release method
  client.releaseOriginal = client.release;
  client.release = (err) => {
    client.releaseOriginal(err);
  };

  // Add beginTransaction/commit/rollback helpers to mimic mysql2 connection
  client.beginTransaction = () => client.query('BEGIN');
  client.commit = () => client.query('COMMIT');
  client.rollback = () => client.query('ROLLBACK');

  return client;
};

pool.supabase = supabase;

module.exports = pool;