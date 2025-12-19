import { db } from '../config/db.js';
import bcrypt from 'bcryptjs';

// 🎯 Объяснение: Модель - это слой работы с базой данных
// Здесь мы описываем все операции с таблицей users

class User {
    // 📝 Метод для создания нового пользователя
    static async create(userData) {
        try {
            // 🔐 Хешируем пароль для безопасности
            const hashedPassword = await bcrypt.hash(userData.password, 10);
            
            // 🗃️ SQL запрос для вставки данных
            const [result] = await db.execute(
                'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
                [userData.name, userData.email, hashedPassword, userData.role || 'user']
            );
            
            return result.insertId; // 🔑 Возвращаем ID нового пользователя
        } catch (error) {
            throw error; // ⚠️ Пробрасываем ошибку для обработки в контроллере
        }
    }

    // 📝 Метод для поиска пользователя по email
    static async findByEmail(email) {
        try {
            const [rows] = await db.execute(
                'SELECT * FROM users WHERE email = ?',
                [email]
            );
            return rows[0]; // 📨 Возвращаем первого найденного пользователя или undefined
        } catch (error) {
            throw error;
        }
    }

    // 📝 Метод для проверки пароля
    static async checkPassword(plainPassword, hashedPassword) {
        return await bcrypt.compare(plainPassword, hashedPassword);
    }
}

export default User;