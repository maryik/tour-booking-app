import express from 'express';
import { db } from '../config/db.js';

const router = express.Router();

// Добавление/удаление из избранного
router.post('/toggle', async (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({ error: 'Необходимо авторизоваться' });
        }

        const { excursionId } = req.body;
        const userId = req.session.user.id;

        // Проверяем, есть ли уже в избранном
        const [existing] = await db.execute(
            'SELECT * FROM favorites WHERE user_id = ? AND excursion_id = ?',
            [userId, excursionId]
        );

        if (existing.length > 0) {
            // Удаляем из избранного
            await db.execute(
                'DELETE FROM favorites WHERE user_id = ? AND excursion_id = ?',
                [userId, excursionId]
            );
            res.json({ isFavorite: false, message: 'Удалено из избранного' });
        } else {
            // Добавляем в избранное
            await db.execute(
                'INSERT INTO favorites (user_id, excursion_id) VALUES (?, ?)',
                [userId, excursionId]
            );
            res.json({ isFavorite: true, message: 'Добавлено в избранное' });
        }
    } catch (error) {
        console.error('Ошибка при работе с избранным:', error);
        res.status(500).json({ error: 'Внутренняя ошибка сервера' });
    }
});

// Получение избранных экскурсий
router.get('/', async (req, res) => {
    try {
        if (!req.session.user) {
            return res.redirect('/users/login');
        }

        const userId = req.session.user.id;

        const [favorites] = await db.execute(
            `SELECT e.*, u.name as guide_name 
             FROM favorites f
             INNER JOIN excursions e ON f.excursion_id = e.id
             INNER JOIN guides g ON e.guide_id = g.id
             INNER JOIN users u ON g.user_id = u.id
             WHERE f.user_id = ? AND e.is_active = true
             ORDER BY f.created_at DESC`,
            [userId]
        );

        res.render('users/favorites', {
            title: 'Избранные экскурсии',
            favorites: favorites,
            user: req.session.user
        });
    } catch (error) {
        console.error('Ошибка при получении избранного:', error);
        res.status(500).render('error', { error: 'Ошибка при загрузке избранного' });
    }
});

export default router;