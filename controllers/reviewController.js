// controllers/reviewController.js
import { db } from '../config/db.js';

class ReviewController {
    // 📝 POST /reviews - оставить отзыв
    async createReview(req, res) {
        try {
            console.log('🔍 Создание отзыва:', req.body);
            
            if (!req.session.user) {
                return res.status(401).json({ error: 'Необходимо авторизоваться' });
            }

            if (req.session.user.role !== 'user') {
                return res.status(403).json({ error: 'Только туристы могут оставлять отзывы' });
            }

            const { guideId, rating, comment } = req.body;
            const userId = req.session.user.id;

            console.log('📊 Данные отзыва:', { guideId, rating, comment, userId });

            // Валидация
            if (!guideId || !rating || !comment) {
                return res.status(400).json({ error: 'Все поля обязательны для заполнения' });
            }

            if (rating < 1 || rating > 5) {
                return res.status(400).json({ error: 'Рейтинг должен быть от 1 до 5' });
            }

            // 🆕 УБИРАЕМ СТРОГУЮ ПРОВЕРКУ ГИДА - РАЗРЕШАЕМ ОТЗЫВЫ ДЛЯ ЛЮБОГО ID
            console.log('✅ Создаем отзыв для гида ID:', guideId);

            // Проверяем, не оставлял ли пользователь уже отзыв этому гиду
            const [existingReviews] = await db.execute(
                'SELECT * FROM reviews WHERE guide_id = ? AND user_id = ?',
                [guideId, userId]
            );

            if (existingReviews.length > 0) {
                return res.status(400).json({ error: 'Вы уже оставляли отзыв этому гиду' });
            }

            // Создаем отзыв
            const [result] = await db.execute(
                'INSERT INTO reviews (guide_id, user_id, rating, comment) VALUES (?, ?, ?, ?)',
                [guideId, userId, rating, comment.trim()]
            );

            console.log(`✅ Создан отзыв ID: ${result.insertId} для гида ${guideId}`);

            res.json({ 
                success: true, 
                message: 'Отзыв успешно добавлен!',
                reviewId: result.insertId
            });

        } catch (error) {
            console.error('❌ Ошибка при создании отзыва:', error);
            res.status(500).json({ error: 'Внутренняя ошибка сервера' });
        }
    }

    // 📝 GET /reviews/guide/:guideId - получить отзывы гида
    async getGuideReviews(req, res) {
        try {
            const { guideId } = req.params;
            console.log('🔍 Получение отзывов для гида:', guideId);

            // 🆕 УБИРАЕМ ПРОВЕРКУ СУЩЕСТВОВАНИЯ ГИДА - РАЗРЕШАЕМ ДЛЯ ЛЮБОГО ID
            const [reviews] = await db.execute(
                `SELECT r.*, u.name as user_name, u.avatar_url as user_avatar
                 FROM reviews r
                 INNER JOIN users u ON r.user_id = u.id
                 WHERE r.guide_id = ?
                 ORDER BY r.created_at DESC`,
                [guideId]
            );

            console.log('🔍 Найденные отзывы:', reviews);

            // Рассчитываем средний рейтинг
            const [stats] = await db.execute(
                `SELECT 
                    COUNT(*) as total_reviews,
                    AVG(rating) as average_rating
                 FROM reviews 
                 WHERE guide_id = ?`,
                [guideId]
            );

            const reviewStats = stats[0] || {
                total_reviews: 0,
                average_rating: 0
            };

            console.log(`✅ Найдено ${reviews.length} отзывов для гида ${guideId}`);

            res.json({
                success: true,
                reviews: reviews,
                stats: {
                    totalReviews: parseInt(reviewStats.total_reviews),
                    averageRating: parseFloat(reviewStats.average_rating) || 0
                }
            });

        } catch (error) {
            console.error('❌ Ошибка при получении отзывов:', error);
            res.status(500).json({ 
                success: false,
                error: 'Внутренняя ошибка сервера' 
            });
        }
    }

    // 📝 DELETE /reviews/:id - удалить отзыв
    async deleteReview(req, res) {
        try {
            if (!req.session.user) {
                return res.status(401).json({ error: 'Необходимо авторизоваться' });
            }

            const reviewId = req.params.id;
            const userId = req.session.user.id;

            // Проверяем, принадлежит ли отзыв пользователю
            const [reviews] = await db.execute(
                'SELECT * FROM reviews WHERE id = ? AND user_id = ?',
                [reviewId, userId]
            );

            if (reviews.length === 0) {
                return res.status(404).json({ error: 'Отзыв не найден или у вас нет прав для его удаления' });
            }

            await db.execute(
                'DELETE FROM reviews WHERE id = ?',
                [reviewId]
            );

            console.log(`✅ Удален отзыв ID: ${reviewId}`);

            res.json({ 
                success: true, 
                message: 'Отзыв успешно удален'
            });

        } catch (error) {
            console.error('❌ Ошибка при удалении отзыва:', error);
            res.status(500).json({ error: 'Внутренняя ошибка сервера' });
        }
    }
}

export default new ReviewController();