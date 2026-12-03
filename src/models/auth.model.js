import pool from "../configs/db.connection.js";
import { createHash } from "node:crypto";


const createUser = async ({
  fullName,
  email,
  mobileNumber,
  bio,
  passwordHash,
}) => {
  const result = await pool.query(
    `
      INSERT INTO users (
        full_name,
        email,
        mobile_number,
        bio,
        password_hash
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING
        id,
        full_name,
        email,
        mobile_number,
        bio,
        created_at,
        updated_at
    `,
    [fullName, email, mobileNumber, bio, passwordHash],
  );

  return result.rows[0];
};

const findUserByEmail = async (email) => {
  const result = await pool.query(
    `
      SELECT
        id,
        full_name,
        email,
        mobile_number,
        bio,
        password_hash,
        refresh_token,
        created_at,
        updated_at
      FROM users
      WHERE email = $1
    `,
    [email],
  );

  return result.rows[0] ?? null;
};

// Keep your existing pool import and other model functions.
const saveRefreshToken = async (userId, refreshToken) => {
  const tokenHash = createHash("sha256").update(refreshToken).digest("hex");

  const result = await pool.query(
    `
      UPDATE users
      SET refresh_token = $1,
          updated_at = NOW()
      WHERE id = $2
      RETURNING id
    `,
    [tokenHash, userId],
  );

  return result.rows[0] ?? null;
};

const clearRefreshToken = async (userId) => {
  const result = await pool.query(
    `
      UPDATE users
      SET refresh_token = NULL,
          updated_at = NOW()
      WHERE id = $1
      RETURNING id
    `,
    [userId],
  );

  return result.rows[0] ?? null;
};

const findUserRefreshTokenById = async (userId) => {
  const result = await pool.query(
    `
      SELECT id, refresh_token
      FROM users
      WHERE id = $1
    `,
    [userId],
  );

  return result.rows[0] ?? null;
};

const rotateRefreshToken = async (
  userId,
  currentRefreshToken,
  newRefreshToken,
) => {
  const currentTokenHash = createHash("sha256")
    .update(currentRefreshToken)
    .digest("hex");

  const newTokenHash = createHash("sha256")
    .update(newRefreshToken)
    .digest("hex");

  const result = await pool.query(
    `
      UPDATE users
      SET refresh_token = $1,
          updated_at = NOW()
      WHERE id = $2
        AND refresh_token = $3
      RETURNING id
    `,
    [newTokenHash, userId, currentTokenHash],
  );

  return result.rows[0] ?? null;
};

const updateUserProfile = async (userId, updates) => {
  const columns = {
    fullName: "full_name",
    mobileNumber: "mobile_number",
    bio: "bio",
  };

  const values = [];
  const assignments = [];

  for (const [field, column] of Object.entries(columns)) {
    if (Object.hasOwn(updates, field)) {
      values.push(updates[field]);
      assignments.push(`${column} = $${values.length}`);
    }
  }

  if (assignments.length === 0) {
    return null;
  }

  values.push(userId);

  const result = await pool.query(
    `
      UPDATE users
      SET ${assignments.join(", ")},
          updated_at = NOW()
      WHERE id = $${values.length}
      RETURNING
        id,
        full_name,
        email,
        mobile_number,
        bio,
        updated_at
    `,
    values,
  );

  return result.rows[0] ?? null;
};

const findUserById = async (userId) => {
  const result = await pool.query(
    `
      SELECT id, full_name, email, mobile_number, bio, created_at, updated_at
      FROM users
      WHERE id = $1
    `,
    [userId],
  );

  return result.rows[0] ?? null;
};
const findPasswordHashById = async (userId) => {
  const result = await pool.query(
    `
      SELECT password_hash
      FROM users
      WHERE id = $1
    `,
    [userId],
  );

  return result.rows[0] ?? null;
};
const updatePasswordAndRevokeRefreshToken = async (userId, passwordHash) => {
  const result = await pool.query(
    `
      UPDATE users
      SET password_hash = $1,
          refresh_token = NULL,
          updated_at = NOW()
      WHERE id = $2
      RETURNING id
    `,
    [passwordHash, userId],
  );

  return result.rows[0] ?? null;
};

export {
   createUser,
   findUserByEmail,
   saveRefreshToken,
   clearRefreshToken,
   findUserRefreshTokenById,
   findUserById,
   rotateRefreshToken,
   updateUserProfile,
   findPasswordHashById,
   updatePasswordAndRevokeRefreshToken
}
