import dotenv from "dotenv";
import mysql from "mysql2/promise";

dotenv.config();

const requiredEnvVars = ["DB_USER", "DB_HOST", "DB_NAME", "DB_PASSWORD", "DB_PORT"];
// Treat variables as present if defined (allow empty string for DB_PASSWORD)
const missingVars = requiredEnvVars.filter(varName => typeof process.env[varName] === 'undefined');

if (missingVars.length > 0) {
  console.error("❌ Missing required environment variables:", missingVars.join(", "));
  process.exit(1);
}

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  database: process.env.DB_NAME,
  password: String(process.env.DB_PASSWORD),
  port: parseInt(process.env.DB_PORT, 10),
  waitForConnections: true,
  connectionLimit: 10,
});

// Ubah placeholder gaya Postgres ($1, $2, ...) menjadi ? untuk MySQL,
// sekaligus menyusun ulang parameter sesuai urutan kemunculannya.
const convertPlaceholders = (sql, params = []) => {
  const order = [];
  const converted = sql.replace(/\$(\d+)/g, (_, num) => {
    order.push(Number(num));
    return "?";
  });
  return {
    sql: converted,
    params: order.length > 0 ? order.map((i) => params[i - 1]) : params,
  };
};

// Cache nama kolom primary key per tabel (untuk emulasi INSERT ... RETURNING).
const primaryKeyCache = new Map();
const getPrimaryKey = async (table) => {
  if (!primaryKeyCache.has(table)) {
    // SHOW KEYS hanya membuka tabel ini (lebih ringan dari information_schema).
    const [rows] = await pool.query(`SHOW KEYS FROM \`${table}\` WHERE Key_name = 'PRIMARY'`);
    primaryKeyCache.set(table, rows[0]?.Column_name || null);
  }
  return primaryKeyCache.get(table);
};

const STATEMENT_PATTERNS = {
  insert: /^\s*INSERT\s+INTO\s+`?(\w+)`?/i,
  update: /^\s*UPDATE\s+`?(\w+)`?\s+SET\s+[\s\S]*?\s+WHERE\s+([\s\S]+?)\s*$/i,
  delete: /^\s*DELETE\s+FROM\s+`?(\w+)`?\s+WHERE\s+([\s\S]+?)\s*$/i,
};

/**
 * Wrapper kompatibilitas: kode ditulis dengan gaya Postgres ($1 dan RETURNING),
 * sedangkan database-nya MySQL/MariaDB yang tidak mendukung RETURNING.
 * RETURNING diemulasikan dengan SELECT:
 *  - INSERT: ambil baris berdasarkan insertId + primary key tabel
 *  - UPDATE: jalankan UPDATE, lalu SELECT dengan klausa WHERE yang sama
 *  - DELETE: SELECT dulu dengan klausa WHERE yang sama, baru DELETE
 * Hasil selalu berbentuk { rows, rowCount } seperti driver pg.
 */
const query = async (sql, params = []) => {
  const returningMatch = sql.match(/\bRETURNING\b\s+([\s\S]*?)\s*;?\s*$/i);

  if (!returningMatch) {
    const { sql: converted, params: execParams } = convertPlaceholders(sql, params);
    const [result] = await pool.query(converted, execParams);
    if (Array.isArray(result)) return { rows: result, rowCount: result.length };
    return { rows: [], rowCount: result?.affectedRows ?? 0, insertId: result?.insertId };
  }

  const returning = returningMatch[1].trim();
  const statement = sql.slice(0, returningMatch.index).trim();

  const deleteMatch = statement.match(STATEMENT_PATTERNS.delete);
  if (deleteMatch) {
    const [, table, where] = deleteMatch;
    const whereClause = convertPlaceholders(where, params);
    const [rows] = await pool.query(
      `SELECT ${returning} FROM \`${table}\` WHERE ${whereClause.sql}`,
      whereClause.params
    );
    const { sql: converted, params: execParams } = convertPlaceholders(statement, params);
    const [result] = await pool.query(converted, execParams);
    return { rows: result.affectedRows > 0 ? rows : [], rowCount: result.affectedRows };
  }

  const { sql: converted, params: execParams } = convertPlaceholders(statement, params);
  const [result] = await pool.query(converted, execParams);

  const updateMatch = statement.match(STATEMENT_PATTERNS.update);
  if (updateMatch) {
    const [, table, where] = updateMatch;
    const whereClause = convertPlaceholders(where, params);
    const [rows] = await pool.query(
      `SELECT ${returning} FROM \`${table}\` WHERE ${whereClause.sql}`,
      whereClause.params
    );
    return { rows, rowCount: result.affectedRows };
  }

  const insertMatch = statement.match(STATEMENT_PATTERNS.insert);
  if (insertMatch && result.insertId) {
    const table = insertMatch[1];
    const pk = await getPrimaryKey(table);
    if (pk) {
      const [rows] = await pool.query(
        `SELECT ${returning} FROM \`${table}\` WHERE \`${pk}\` = ?`,
        [result.insertId]
      );
      return { rows, rowCount: result.affectedRows, insertId: result.insertId };
    }
  }

  return { rows: [], rowCount: result?.affectedRows ?? 0, insertId: result?.insertId };
};

export default { query, pool };