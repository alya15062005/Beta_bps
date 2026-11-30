import pool from "../config/db.js";

export const ensureUserStatusColumn = async () => {
  try {
    // Check if column exists using information_schema for compatibility
    const check = await pool.query(
      "SELECT COUNT(*) AS cnt FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = $1 AND TABLE_NAME = 'users' AND COLUMN_NAME = 'status'",
      [process.env.DB_NAME]
    );
    const count = check.rows && check.rows[0] ? parseInt(check.rows[0].cnt || check.rows[0]['COUNT(*)'] || 0, 10) : 0;
    if (count === 0) {
      await pool.query("ALTER TABLE users ADD COLUMN status VARCHAR(20) DEFAULT 'aktif'");
    }
  } catch (error) {
    console.error("Error ensuring users.status column:", error);
    throw error;
  }
};

export const ensureUserProfileColumns = async () => {
  const columns = [
    { name: "nip", ddl: "ALTER TABLE users ADD COLUMN nip VARCHAR(30) NULL" },
    { name: "no_whatsapp", ddl: "ALTER TABLE users ADD COLUMN no_whatsapp VARCHAR(20) NULL" },
  ];

  try {
    for (const column of columns) {
      const check = await pool.query(
        "SELECT COUNT(*) AS cnt FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = $1 AND TABLE_NAME = 'users' AND COLUMN_NAME = $2",
        [process.env.DB_NAME, column.name]
      );
      const count = check.rows && check.rows[0] ? parseInt(check.rows[0].cnt || 0, 10) : 0;
      if (count === 0) {
        await pool.query(column.ddl);
      }
    }
  } catch (error) {
    console.error("Error ensuring users profile columns:", error);
    throw error;
  }
};

const PUBLIC_USER_COLUMNS =
  "id_user, username, email, nama_lengkap, nip, no_whatsapp, role, COALESCE(status, 'aktif') AS status, foto";

export const findPublicUserById = async (id) => {
  const result = await pool.query(
    `SELECT ${PUBLIC_USER_COLUMNS} FROM users WHERE id_user = $1`,
    [id]
  );
  return result.rows[0];
};

export const findUserByUsername = async (username) => {
  try {
    const result = await pool.query(
      "SELECT * FROM users WHERE TRIM(username) = $1 OR TRIM(email) = $1",
      [username]
    );
    return result.rows[0];
  } catch (error) {
    console.error("Error finding user:", error);
    throw error;
  }
};

export const findUserById = async (id) => {
  try {
    const result = await pool.query(
      "SELECT * FROM users WHERE id_user = $1",
      [id]
    );
    return result.rows[0];
  } catch (error) {
    console.error("Error finding user by id:", error);
    throw error;
  }
};

export const createUser = async (username, password, nama_lengkap = null, role = "user", status = "aktif", email = null, nip = null, no_whatsapp = null) => {
  try {
    const result = await pool.query(
      "INSERT INTO users (username, password, nama_lengkap, role, status, email, nip, no_whatsapp) VALUES ($1, $2, $3, $4, COALESCE($5, 'aktif'), $6, $7, $8) RETURNING id_user, username, nama_lengkap, role, status, email, nip, no_whatsapp",
      [username, password, nama_lengkap, role, status, email, nip, no_whatsapp]
    );
    return result.rows[0];
  } catch (error) {
    console.error("Error creating user:", error);
    throw error;
  }
};

export const updateUser = async (id, data) => {
  try {
    const setFields = [];
    const values = [];
    let idx = 1;

    if (data.username !== undefined) {
      setFields.push(`username = $${idx++}`);
      values.push(data.username);
    }
    if (data.email !== undefined) {
      setFields.push(`email = $${idx++}`);
      values.push(data.email);
    }
    if (data.password !== undefined) {
      setFields.push(`password = $${idx++}`);
      values.push(data.password);
    }
    if (data.nama_lengkap !== undefined) {
      setFields.push(`nama_lengkap = $${idx++}`);
      values.push(data.nama_lengkap);
    }
    if (data.role !== undefined) {
      setFields.push(`role = $${idx++}`);
      values.push(data.role);
    }
    if (data.status !== undefined) {
      setFields.push(`status = $${idx++}`);
      values.push(data.status);
    }
    if (data.nip !== undefined) {
      setFields.push(`nip = $${idx++}`);
      values.push(data.nip);
    }
    if (data.no_whatsapp !== undefined) {
      setFields.push(`no_whatsapp = $${idx++}`);
      values.push(data.no_whatsapp);
    }
    if (data.foto !== undefined) {
      setFields.push(`foto = $${idx++}`);
      values.push(data.foto);
    }

    if (setFields.length === 0) {
      return findUserById(id);
    }

    values.push(id);
    // MySQL tidak mendukung UPDATE ... RETURNING, jadi ambil ulang datanya setelah update.
    await pool.query(
      `UPDATE users SET ${setFields.join(", ")} WHERE id_user = $${idx}`,
      values
    );
    return findPublicUserById(id);
  } catch (error) {
    console.error("Error updating user:", error);
    throw error;
  }
};

export const deleteUser = async (id) => {
  try {
    await pool.query("DELETE FROM users WHERE id_user = $1", [id]);
  } catch (error) {
    console.error("Error deleting user:", error);
    throw error;
  }
};

export const getAllUsers = async () => {
  try {
    const result = await pool.query(
      `SELECT ${PUBLIC_USER_COLUMNS} FROM users`
    );
    return result.rows;
  } catch (error) {
    console.error("Error getting all users:", error);
    throw error;
  }
};

export const countActiveAdmins = async () => {
  try {
    const result = await pool.query(
      "SELECT COUNT(*) as count FROM users WHERE role = 'admin' AND COALESCE(status, 'aktif') = 'aktif'"
    );
    return parseInt(result.rows[0].count, 10);
  } catch (error) {
    console.error("Error counting active admins:", error);
    throw error;
  }
};
