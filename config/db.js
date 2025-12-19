import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

export const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Проверка подключения
try {
  const connection = await db.getConnection();
  console.log('✅ Успешное подключение к MySQL!');
  connection.release();
} catch (error) {
  console.error('❌ Ошибка подключения к MySQL:', error.message);
}