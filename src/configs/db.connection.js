import pg from "pg";

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export const connectDB = async () => {
  const result = await pool.query("SELECT current_database()");
  console.log("Connected to database:", result.rows[0].current_database);
};

export default pool;
