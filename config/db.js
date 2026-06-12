const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT, 10) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  // Aiven/cloud MySQL providers require SSL
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

/**
 * Initialize database schema.
 * Creates the `profiles` table if it doesn't exist.
 */
async function initDb() {
  const conn = await pool.getConnection();
  try {
    await conn.query(`
      CREATE TABLE IF NOT EXISTS profiles (
        id              INT AUTO_INCREMENT PRIMARY KEY,
        github_username VARCHAR(100) UNIQUE NOT NULL,
        name            VARCHAR(255),
        bio             TEXT,
        company         VARCHAR(255),
        location        VARCHAR(255),
        public_repos    INT DEFAULT 0,
        followers       INT DEFAULT 0,
        following       INT DEFAULT 0,
        total_stars     INT DEFAULT 0,
        total_forks     INT DEFAULT 0,
        top_language    VARCHAR(50),
        avatar_url      VARCHAR(500),
        profile_url     VARCHAR(500),
        github_created_at DATETIME,
        analyzed_at     DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_username (github_username),
        INDEX idx_analyzed_at (analyzed_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    console.log('Database schema ready');
  } finally {
    conn.release();
  }
}

module.exports = { pool, initDb };
