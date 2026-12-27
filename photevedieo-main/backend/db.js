import mysql from "mysql2/promise";

const { DB_HOST, DB_USER, DB_PASSWORD, DB_NAME = "mkedits", DB_PORT } = process.env;

// MySQL connection configuration
const login = {
    host: DB_HOST || "localhost",
    user: DB_USER || "root",
    password: DB_PASSWORD,
    port: Number(DB_PORT) || 3306
};

// Create database if it does not exist
const conn = await mysql.createConnection(login);
await conn.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4`);
await conn.end();

// Create connection pool
export const db = mysql.createPool({
    ...login,
    database: DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Create items table
await db.query(`
    CREATE TABLE IF NOT EXISTS items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        type ENUM('Videos', 'Photos') NOT NULL,
        sub VARCHAR(60) NOT NULL,
        price INT NOT NULL,
        orient VARCHAR(30) NOT NULL,
        url VARCHAR(500) NOT NULL,
        shape VARCHAR(40) NOT NULL DEFAULT '',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
`);

// Update an old table: allow all 10 sizes (existing uploads are kept)
await db.query("ALTER TABLE items MODIFY orient VARCHAR(30) NOT NULL");

// Add shape column if it does not already exist
try {
    await db.query("ALTER TABLE items ADD COLUMN shape VARCHAR(40) NOT NULL DEFAULT ''");
} catch (err) {
    if (err.code !== "ER_DUP_FIELDNAME") {
        throw err;
    }
}

console.log("MySQL Database Connected Successfully");