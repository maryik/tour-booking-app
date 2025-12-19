import { db } from '../config/db.js';

class MainController {
    async showHome(req, res) {
        console.log('✅ Контроллер главной страницы выполняется!');
        
        try {
            // 📊 Получаем экскурсии из базы данных
            console.log('🗺️ Загружаем экскурсии из БД...');
            
            let userId = null;
            if (req.session.user) {
                userId = req.session.user.id;
            }

            const [excursions] = await db.execute(`
                SELECT e.*, u.name as guide_name,
                       CASE WHEN f.id IS NOT NULL THEN true ELSE false END as is_favorite
                FROM excursions e 
                JOIN guides g ON e.guide_id = g.id 
                JOIN users u ON g.user_id = u.id 
                LEFT JOIN favorites f ON e.id = f.excursion_id AND f.user_id = ?
                WHERE e.is_active = TRUE
                ORDER BY e.created_at DESC 
                LIMIT 12
            `, [userId]);
            
            console.log(`✅ Загружено ${excursions.length} экскурсий`);
            
            // 🆕 ДОБАВИМ ОТЛАДКУ ДЛЯ ИЗОБРАЖЕНИЙ
            excursions.forEach((excursion, index) => {
                console.log(`🖼️ Экскурсия ${index + 1}:`);
                console.log(`   - ID: ${excursion.id}`);
                console.log(`   - Название: ${excursion.title}`);
                console.log(`   - image_url: ${excursion.image_url}`);
                console.log(`   - Путь в БД: ${excursion.image_url}`);
                console.log(`   - В избранном: ${excursion.is_favorite}`);
            });
            
            res.render('index', {
                title: 'TourGuide - Найдите идеального гида',
                user: req.session.user,
                excursions: excursions
            });
            
        } catch (error) {
            console.error('❌ Ошибка при загрузке главной страницы:', error);
            
            res.render('index', {
                title: 'TourGuide - Найдите идеального гида',
                user: req.session.user,
                excursions: []
            });
        }
    }

    // 🆕 ДОБАВИМ МЕТОД ДЛЯ ПОИСКА ГИДОВ

    // В mainController.js - метод searchGuides
async searchGuides(req, res) {
    try {
        const { city } = req.query;
        
        console.log('🔍 Поиск гидов по городу:', city);

        let userId = null;
        if (req.session.user) {
            userId = req.session.user.id;
        }

        // 🆕 ИСПРАВЛЕННЫЙ ЗАПРОС
        let query = `
            SELECT 
                g.*,
                u.name,
                u.email,
                u.avatar_url,
                u.phone,
                COUNT(DISTINCT e.id) as excursions_count,
                GROUP_CONCAT(DISTINCT e.city) as cities,
                COALESCE(AVG(r.rating), 0) as average_rating,
                COUNT(DISTINCT r.id) as reviews_count
            FROM guides g
            JOIN users u ON g.user_id = u.id
            LEFT JOIN excursions e ON g.id = e.guide_id AND e.is_active = TRUE
            LEFT JOIN reviews r ON g.id = r.guide_id
        `;

        let queryParams = [];

        if (city && city.trim() !== '') {
            query += ` WHERE e.city LIKE ?`;
            queryParams.push(`%${city}%`);
        }

        query += ` GROUP BY g.id ORDER BY average_rating DESC, reviews_count DESC`;

        console.log('📊 SQL запрос:', query);
        console.log('📋 Параметры:', queryParams);

        const [guides] = await db.execute(query, queryParams);

        console.log('✅ Найдено гидов:', guides.length);

        res.render('search-guides', {
            title: city ? `Результаты поиска: ${city}` : 'Все гиды',
            user: req.session.user,
            guides: guides,
            searchQuery: city || '',
            searchCount: guides.length
        });

    } catch (error) {
        console.error('❌ Ошибка при поиске гидов:', error);
        res.redirect('/');
    }
}

    // 🆕 ДОБАВИМ МЕТОД ДЛЯ СТРАНИЦЫ О НАС
    async showAbout(req, res) {
        res.render('about', {
            title: 'О нас - TourGuide',
            user: req.session.user
        });
    }

    // 🆕 ДОБАВИМ МЕТОД ДЛЯ СТРАНИЦЫ КОНТАКТОВ
    async showContact(req, res) {
        res.render('contact', {
            title: 'Контакты - TourGuide',
            user: req.session.user
        });
    }
}

export default new MainController();