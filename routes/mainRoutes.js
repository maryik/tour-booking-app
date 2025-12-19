import express from 'express';
import { db } from '../config/db.js';
const router = express.Router();

import mainController from '../controllers/mainController.js';

router.get('/', mainController.showHome);

router.get('/about', (req, res) => {
  res.render('about', { 
    title: 'О проекте',
    user: req.session.user 
  });
});

// 🆕 МАРШРУТ ДЛЯ СОЗДАНИЯ БРОНИРОВАНИЯ
router.post('/bookings', async (req, res) => {
    try {
        console.log('📦 Получен запрос на бронирование:', req.body);
        console.log('👤 Пользователь в сессии:', req.session.user);

        if (!req.session.user) {
            console.log('❌ Пользователь не авторизован');
            return res.status(401).json({ error: 'Необходимо авторизоваться' });
        }

        // 🆕 ПРОВЕРКА РОЛИ ПОЛЬЗОВАТЕЛЯ
        if (req.session.user.role !== 'user') {
            console.log('❌ Недостаточно прав. Роль пользователя:', req.session.user.role);
            return res.status(403).json({ 
                error: 'Только пользователи с ролью "турист" могут бронировать экскурсии. Гид не может бронировать экскурсии.' 
            });
        }

        const { excursionId, participants, bookingDate, specialRequests, totalPrice } = req.body;

        // Валидация данных
        if (!excursionId || !participants || !bookingDate) {
            console.log('❌ Не все обязательные поля заполнены:', { excursionId, participants, bookingDate });
            return res.status(400).json({ error: 'Все обязательные поля должны быть заполнены' });
        }

        console.log('🔍 Проверяем существование экскурсии ID:', excursionId);

        // Проверяем существование экскурсии
        const [excursionResult] = await db.execute(
            'SELECT * FROM excursions WHERE id = ?',
            [excursionId]
        );

        console.log('📊 Результат поиска экскурсии:', excursionResult);

        if (excursionResult.length === 0) {
            console.log('❌ Экскурсия не найдена');
            return res.status(404).json({ error: 'Экскурсия не найдена' });
        }

        console.log('✅ Экскурсия найдена:', excursionResult[0].title);

        // 🆕 ПРОВЕРКА ЧТО ПОЛЬЗОВАТЕЛЬ НЕ БРОНИРУЕТ СВОЮ ЖЕ ЭКСКУРСИЮ
        const excursion = excursionResult[0];
        const [guideInfo] = await db.execute(
            'SELECT user_id FROM guides WHERE id = ?',
            [excursion.guide_id]
        );

        if (guideInfo.length > 0 && guideInfo[0].user_id === req.session.user.id) {
            console.log('❌ Пользователь пытается забронировать свою же экскурсию');
            return res.status(403).json({ 
                error: 'Вы не можете забронировать свою собственную экскурсию' 
            });
        }

        // Создаем бронирование
        console.log('💾 Создаем бронирование в БД...');
        const [bookingResult] = await db.execute(
            `INSERT INTO bookings (user_id, excursion_id, participants, booking_date, total_price, special_requests, status) 
             VALUES (?, ?, ?, ?, ?, ?, 'pending')`,
            [req.session.user.id, excursionId, participants, bookingDate, totalPrice, specialRequests || '']
        );

        console.log('✅ Бронирование создано, ID:', bookingResult.insertId);

        res.json({ 
            success: true, 
            message: 'Бронирование успешно создано',
            bookingId: bookingResult.insertId 
        });

    } catch (error) {
        console.error('❌ Ошибка при создании бронирования:');
        console.error('🔍 Детали ошибки:', error.message);
        console.error('📋 Stack trace:', error.stack);
        
        // Проверяем конкретные ошибки БД
        if (error.code === 'ER_NO_SUCH_TABLE') {
            console.error('❌ Таблица bookings не существует!');
            return res.status(500).json({ error: 'Таблица бронирований не настроена' });
        }
        
        if (error.code === 'ER_BAD_FIELD_ERROR') {
            console.error('❌ Ошибка в структуре таблицы:', error.message);
            return res.status(500).json({ error: 'Ошибка структуры базы данных' });
        }

        res.status(500).json({ error: 'Внутренняя ошибка сервера: ' + error.message });
    }
});

// 🆕 МАРШРУТ ДЛЯ ПОЛУЧЕНИЯ БРОНИРОВАНИЙ ПОЛЬЗОВАТЕЛЯ
router.get('/my-bookings', async (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({ error: 'Необходимо авторизоваться' });
        }

        const [bookings] = await db.execute(
            `SELECT b.*, e.title, e.city, e.theme, e.duration_hours, u.name as guide_name
             FROM bookings b
             INNER JOIN excursions e ON b.excursion_id = e.id
             INNER JOIN guides g ON e.guide_id = g.id
             INNER JOIN users u ON g.user_id = u.id
             WHERE b.user_id = ?
             ORDER BY b.created_at DESC`,
            [req.session.user.id]
        );

        res.json(bookings);
    } catch (error) {
        console.error('❌ Ошибка при получении бронирований:', error);
        res.status(500).json({ error: 'Внутренняя ошибка сервера' });
    }
});

// 🆕 МАРШРУТ ДЛЯ ПОИСКА ГИДОВ
router.get('/search-guides', async (req, res) => {
    try {
        const searchQuery = req.query.city || '';
        
        let guides = [];
        let query = `
            SELECT 
                u.id, u.name, u.email, u.avatar_url, u.phone,
                g.id as guide_id, g.description, g.experience_years, g.hourly_rate,
                COUNT(e.id) as excursions_count,
                GROUP_CONCAT(DISTINCT e.city) as cities
            FROM users u
            INNER JOIN guides g ON u.id = g.user_id
            LEFT JOIN excursions e ON g.id = e.guide_id AND e.is_active = TRUE
            WHERE u.role = 'guide'
        `;

        let params = [];

        if (searchQuery) {
            query += ' AND e.city LIKE ?';
            params.push(`%${searchQuery}%`);
        }

        query += ' GROUP BY u.id, g.id';

        const [results] = await db.execute(query, params);
        guides = results;

        res.render('search-guides', {
            title: 'Поиск гидов - TourGuide',
            user: req.session.user,
            guides: guides,
            searchQuery: searchQuery,
            searchCount: guides.length
        });

    } catch (error) {
        console.error('❌ Ошибка при поиске гидов:', error);
        res.render('search-guides', {
            title: 'Поиск гидов - TourGuide',
            user: req.session.user,
            guides: [],
            searchQuery: '',
            searchCount: 0
        });
    }
});

router.get('/debug-images', async (req, res) => {
    try {
        const [excursions] = await db.execute('SELECT * FROM excursions LIMIT 5');
        
        let html = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Debug Images</title>
                <style>
                    .image-test { margin: 20px; padding: 20px; border: 2px solid #ccc; }
                    img { max-width: 300px; display: block; margin: 10px 0; border: 1px solid red; }
                    .success { color: green; }
                    .error { color: red; }
                </style>
            </head>
            <body>
                <h1>Отладка изображений</h1>
                <p>Всего экскурсий: ${excursions.length}</p>
        `;
        
        excursions.forEach(excursion => {
            html += `
                <div class="image-test">
                    <h3>${excursion.title} (ID: ${excursion.id})</h3>
                    <p><strong>Путь в БД:</strong> ${excursion.image_url}</p>
                    <p><strong>Полный URL:</strong> http://localhost:3000${excursion.image_url}</p>
                    
                    <h4>Попытка загрузки:</h4>
                    <img src="${excursion.image_url}" alt="${excursion.title}" 
                         onerror="this.nextElementSibling.textContent='❌ Ошибка загрузки: ' + this.src"
                         onload="this.nextElementSibling.textContent='✅ Успешно загружено'">
                    <p class="status"></p>
                    
                    <h4>Проверка файла на сервере:</h4>
                    <p>Файл должен быть здесь: public${excursion.image_url}</p>
                </div>
            `;
        });
        
        html += `</body></html>`;
        res.send(html);
        
    } catch (error) {
        res.send(`Ошибка: ${error.message}`);
    }
});

// 📝 GET /debug-guides - отладочная информация о гидах
router.get('/debug-guides', async (req, res) => {
    try {
        const { db } = await import('../config/db.js');
        
        // Получаем всех гидов
        const [guides] = await db.execute(`
            SELECT g.id as guide_id, g.*, u.id as user_id, u.name, u.email 
            FROM guides g 
            JOIN users u ON g.user_id = u.id
        `);
        
        // Получаем отзывы для каждого гида
        const guidesWithReviews = [];
        for (let guide of guides) {
            const [reviews] = await db.execute(
                'SELECT * FROM reviews WHERE guide_id = ?',
                [guide.guide_id]
            );
            
            guidesWithReviews.push({
                ...guide,
                reviews_count: reviews.length,
                reviews: reviews
            });
        }
        
        res.json({ 
            guides: guidesWithReviews,
            total_guides: guides.length
        });
    } catch (error) {
        console.error('❌ Ошибка отладки:', error);
        res.status(500).json({ error: error.message });
    }
});

export default router;