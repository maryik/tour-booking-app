import User from '../models/User.js';
import { db } from '../config/db.js';

class UserController {
    showRegisterForm(req, res) {
        // 🚫 Если уже авторизован - редирект на главную
        if (req.session.user) {
            return res.redirect('/');
        }
        res.render('users/register', { 
            title: 'Регистрация',
            error: null,
            formData: {} // 📝 Для сохранения введенных данных при ошибке
        });
    }

    async register(req, res) {
        try {
            // 🚫 Если уже авторизован - редирект
            if (req.session.user) {
                return res.redirect('/');
            }

            const { name, email, password, confirmPassword, role } = req.body;
            
            // 🎯 Валидация данных
            const errors = [];
            
            if (!name || name.length < 2) {
                errors.push('Имя должно содержать не менее 2 символов');
            }

            if (!email || !email.includes('@')) {
                errors.push('Введите корректный email');
            }

            if (!password || password.length < 6) {
                errors.push('Пароль должен быть не менее 6 символов');
            }

            if (password !== confirmPassword) {
                errors.push('Пароли не совпадают');
            }

            if (errors.length > 0) {
                return res.render('users/register', {
                    title: 'Регистрация',
                    error: errors.join(', '),
                    formData: { name, email, role }
                });
            }

            // 🎯 Проверяем, нет ли уже пользователя с таким email
            const existingUser = await User.findByEmail(email);
            if (existingUser) {
                return res.render('users/register', {
                    title: 'Регистрация',
                    error: 'Пользователь с таким email уже существует',
                    formData: { name, email, role }
                });
            }

            // 💾 СОХРАНЕНИЕ В БАЗУ ДАННЫХ
            const userId = await User.create({
                name: name.trim(),
                email: email.toLowerCase().trim(),
                password,
                role: role || 'user'
            });

            // 🍪 СОХРАНЕНИЕ В СЕССИИ И COOKIE
            req.session.user = {
                id: userId,
                name: name.trim(),
                email: email.toLowerCase().trim(),
                role: role || 'user',
                phone: '', // добавляем пустые значения
                bio: '',
                avatar_url: '/images/default-avatar.jpg'
            };

            // 🍪 ДОПОЛНИТЕЛЬНОЕ СОХРАНЕНИЕ В COOKIE ДЛЯ НАДЕЖНОСТИ
            res.cookie('userRole', role || 'user', {
                maxAge: 30 * 24 * 60 * 60 * 1000, // 30 дней
                httpOnly: false, // Доступно из JavaScript
                secure: false
            });

            res.cookie('userName', name.trim(), {
                maxAge: 30 * 24 * 60 * 60 * 1000,
                httpOnly: false,
                secure: false
            });

            // 💾 Принудительно сохраняем сессию
            req.session.save((err) => {
                if (err) {
                    console.error('Ошибка сохранения сессии:', err);
                    return res.render('users/register', {
                        title: 'Регистрация',
                        error: 'Ошибка при создании сессии',
                        formData: { name, email, role }
                    });
                }
                
                // ✅ Успешная регистрация
                console.log(`✅ Новый пользователь зарегистрирован: ${email}, роль: ${role}`);
                
                // 🎯 АВТОМАТИЧЕСКИЙ РЕДИРЕКТ В ЗАВИСИМОСТИ ОТ РОЛИ
                if (role === 'guide') {
                    console.log(`🎯 Гид ${name} перенаправлен на заполнение профиля`);
                    res.redirect('/users/guide-setup');
                } else {
                    console.log(`👤 Турист ${name} перенаправлен в личный кабинет`);
                    res.redirect('/users/profile');
                }
            });

        } catch (error) {
            console.error('❌ Ошибка при регистрации:', error);
            res.render('users/register', {
                title: 'Регистрация',
                error: 'Произошла ошибка при регистрации. Попробуйте еще раз.',
                formData: req.body
            });
        }
    }

    showLoginForm(req, res) {
        // 🚫 Если уже авторизован - редирект на главную
        if (req.session.user) {
            return res.redirect('/');
        }
        res.render('users/login', {
            title: 'Вход в систему',
            error: null,
            formData: {}
        });
    }

    async login(req, res) {
        try {
            // 🚫 Если уже авторизован - редирект
            if (req.session.user) {
                return res.redirect('/');
            }

            const { email, password } = req.body;

            // 🎯 Валидация
            if (!email || !password) {
                return res.render('users/login', {
                    title: 'Вход в систему',
                    error: 'Все поля обязательны для заполнения',
                    formData: { email }
                });
            }

            // 🔍 ПОИСК В БАЗЕ ДАННЫХ (email в нижнем регистре)
            const user = await User.findByEmail(email.toLowerCase().trim());
            if (!user) {
                return res.render('users/login', {
                    title: 'Вход в систему',
                    error: 'Неверный email или пароль',
                    formData: { email }
                });
            }

            // 🔐 ПРОВЕРКА ПАРОЛЯ
            const isPasswordValid = await User.checkPassword(password, user.password);
            if (!isPasswordValid) {
                return res.render('users/login', {
                    title: 'Вход в систему',
                    error: 'Неверный email или пароль',
                    formData: { email }
                });
            }

            // 🍪 СОХРАНЕНИЕ В СЕССИИ И COOKIE
            req.session.user = {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                phone: user.phone || '', // добавляем phone
                bio: user.bio || '', // добавляем bio
                avatar_url: user.avatar_url || '/images/default-avatar.jpg'
            };

            // 🍪 ДОПОЛНИТЕЛЬНОЕ СОХРАНЕНИЕ В COOKIE ДЛЯ НАДЕЖНОСТИ
            res.cookie('userRole', user.role, {
                maxAge: 30 * 24 * 60 * 60 * 1000, // 30 дней
                httpOnly: false, // Доступно из JavaScript
                secure: false
            });

            res.cookie('userName', user.name, {
                maxAge: 30 * 24 * 60 * 60 * 1000,
                httpOnly: false,
                secure: false
            });

            res.cookie('userId', user.id, {
                maxAge: 30 * 24 * 60 * 60 * 1000,
                httpOnly: false,
                secure: false
            });

            req.session.save((err) => {
                if (err) {
                    console.error('Ошибка сохранения сессии:', err);
                    return res.render('users/login', {
                        title: 'Вход в систему',
                        error: 'Ошибка при создании сессии',
                        formData: { email }
                    });
                }
                
                // ✅ Успешный вход
                console.log(`✅ Пользователь вошел в систему: ${user.email}, роль: ${user.role}`);
                
                // 🎯 АВТОМАТИЧЕСКИЙ РЕДИРЕКТ В ЗАВИСИМОСТИ ОТ РОЛИ
                if (user.role === 'guide') {
                    // Для гида проверяем заполнен ли профиль
                    db.execute('SELECT * FROM guides WHERE user_id = ?', [user.id])
                        .then(([guides]) => {
                            if (guides.length === 0) {
                                console.log('📝 Профиль гида не заполнен, редирект на guide-setup');
                                res.redirect('/users/guide-setup');
                            } else {
                                console.log('🎯 Гид перенаправлен в свой профиль');
                                res.redirect('/users/guide-profile');
                            }
                        })
                        .catch(error => {
                            console.error('Ошибка проверки профиля гида:', error);
                            res.redirect('/users/guide-profile');
                        });
                } else {
                    // Для обычного пользователя - на его профиль
                    console.log('👤 Турист перенаправлен в профиль');
                    res.redirect('/users/profile');
                }
            });

        } catch (error) {
            console.error('❌ Ошибка при входе:', error);
            res.render('users/login', {
                title: 'Вход в систему',
                error: 'Произошла ошибка при входе. Попробуйте еще раз.',
                formData: { email: req.body.email }
            });
        }
    }

    logout(req, res) {
        if (!req.session.user) {
            return res.json({ success: false, message: 'Вы не авторизованы' });
        }

        const userEmail = req.session.user.email;
        
        // 🗑️ УДАЛЕНИЕ СЕССИИ И COOKIE
        req.session.destroy((err) => {
            if (err) {
                console.error('❌ Ошибка при выходе:', err);
                return res.status(500).json({ 
                    success: false, 
                    message: 'Ошибка при выходе из системы' 
                });
            }
            
            res.clearCookie('tourguide.sid'); // 🍪 Очищаем сессионную cookie
            res.clearCookie('userRole'); // 🍪 Очищаем пользовательские cookies
            res.clearCookie('userName');
            res.clearCookie('userId');
            
            console.log(`✅ Пользователь вышел из системы: ${userEmail}`);
            
            // ✅ Успешный ответ для AJAX запроса
            res.json({ 
                success: true, 
                message: 'Вы успешно вышли из системы' 
            });
        });
    }

    // 🆕 Метод для проверки авторизации
    requireAuth(req, res, next) {
        if (req.session.user) {
            next();
        } else {
            res.redirect('/users/login');
        }
    }

    // 📝 GET /users/guide-setup - показать форму заполнения профиля гида
    showGuideSetup(req, res) {
        try {
            // 🚫 Проверяем что пользователь авторизован и является гидом
            if (!req.session.user || req.session.user.role !== 'guide') {
                console.log('🚫 Неавторизованный доступ к guide-setup');
                return res.redirect('/users/login');
            }

            console.log('🎯 Показываем форму заполнения профиля гида для:', req.session.user.email);
            
            res.render('users/guide-setup', {
                title: 'Заполнение профиля гида',
                error: null
            });

        } catch (error) {
            console.error('❌ Ошибка при показе формы гида:', error);
            res.redirect('/');
        }
    }

    // 📝 POST /users/complete-guide-setup - сохранить профиль гида
    async completeGuideSetup(req, res) {
        try {
            if (!req.session.user || req.session.user.role !== 'guide') {
                return res.redirect('/');
            }

            const {
                description,
                experience_years,
                hourly_rate,
                phone
            } = req.body;

            // Валидация
            if (!description || !experience_years || !hourly_rate || !phone) {
                return res.render('users/guide-setup', {
                    title: 'Заполнение профиля гида',
                    error: 'Все поля обязательны для заполнения'
                });
            }

            // Создаем запись гида в таблице guides
            const [result] = await db.execute(
                `INSERT INTO guides (
                    user_id, description, experience_years, hourly_rate, phone
                ) VALUES (?, ?, ?, ?, ?)`,
                [
                    req.session.user.id,
                    description,
                    parseInt(experience_years),
                    parseFloat(hourly_rate),
                    phone
                ]
            );

            console.log(`✅ Создан профиль гида для пользователя ${req.session.user.id}`);

            // Перенаправляем в личный кабинет гида
            res.redirect('/users/guide-profile');

        } catch (error) {
            console.error('❌ Ошибка при создании профиля гида:', error);
            res.render('users/guide-setup', {
                title: 'Заполнение профиля гида',
                error: 'Произошла ошибка при сохранении профиля'
            });
        }
    }

// 📝 GET /users/profile - показать личный кабинет туриста
async showProfile(req, res) {
    try {
        console.log('🔍 showProfile вызван');
        console.log('📊 Сессия:', req.session.user);
        
        if (!req.session.user) {
            console.log('🚫 Нет сессии, редирект на login');
            return res.redirect('/users/login');
        }

        // 🚨 ПРИНУДИТЕЛЬНАЯ ПРОВЕРКА: ЕСЛИ ГИД - ПЕРЕНАПРАВИТЬ В ЕГО ПРОФИЛЬ
        if (req.session.user.role === 'guide') {
            console.log('🚨 Гид попал в профиль туриста! Перенаправляем в guide-profile');
            return res.redirect('/users/guide-profile');
        }

        console.log('👤 Показываем профиль туриста для:', req.session.user.email);
        
        const user = req.session.user;
        
        // 📊 Получаем данные пользователя из БД
        const [userData] = await db.execute(
            'SELECT * FROM users WHERE id = ?',
            [user.id]
        );

        if (userData.length === 0) {
            return res.redirect('/users/login');
        }

        const userInfo = userData[0];

        // 📊 ИСПРАВЛЕННЫЙ ЗАПРОС СТАТИСТИКИ БРОНИРОВАНИЙ
        const [totalBookingsResult] = await db.execute(
            'SELECT COUNT(*) as count FROM bookings WHERE user_id = ?',
            [user.id]
        );

        const [upcomingBookingsResult] = await db.execute(
            `SELECT COUNT(*) as count FROM bookings 
             WHERE user_id = ? AND (status = 'pending' OR status = 'confirmed')`,
            [user.id]
        );

        const [completedBookingsResult] = await db.execute(
            `SELECT COUNT(*) as count FROM bookings 
             WHERE user_id = ? AND status = 'completed'`,
            [user.id]
        );

        // 📊 СТАТИСТИКА ДЛЯ ОТОБРАЖЕНИЯ (ИСПРАВЛЕННАЯ)
        const displayStats = {
            totalBookings: parseInt(totalBookingsResult[0]?.count) || 0,
            upcomingCount: parseInt(upcomingBookingsResult[0]?.count) || 0,
            completedCount: parseInt(completedBookingsResult[0]?.count) || 0,
            totalReviews: 0
        };

        // 📅 ПОЛУЧАЕМ ПРЕДСТОЯЩИЕ БРОНИРОВАНИЯ
        const [upcomingBookings] = await db.execute(
            `SELECT 
                b.id,
                b.booking_date,
                b.participants,
                b.total_price,
                b.status,
                e.title as excursion_name,
                e.city,
                e.duration_hours,
                u.name as guide_name,
                u.phone as guide_phone
             FROM bookings b
             INNER JOIN excursions e ON b.excursion_id = e.id
             INNER JOIN guides g ON e.guide_id = g.id
             INNER JOIN users u ON g.user_id = u.id
             WHERE b.user_id = ? AND (b.status = 'pending' OR b.status = 'confirmed')
             ORDER BY b.booking_date ASC`,
            [user.id]
        );

        // 📝 ПОЛУЧАЕМ ИСТОРИЮ БРОНИРОВАНИЙ (завершенные)
        const [pastBookings] = await db.execute(
            `SELECT 
                b.id,
                b.booking_date,
                b.participants,
                b.total_price,
                b.status,
                e.title as excursion_name,
                e.city,
                e.duration_hours,
                u.name as guide_name,
                u.phone as guide_phone
             FROM bookings b
             INNER JOIN excursions e ON b.excursion_id = e.id
             INNER JOIN guides g ON e.guide_id = g.id
             INNER JOIN users u ON g.user_id = u.id
             WHERE b.user_id = ? AND b.status = 'completed'
             ORDER BY b.booking_date DESC
             LIMIT 10`,
            [user.id]
        );

        console.log('📊 Статистика пользователя:', displayStats);
        console.log('📅 Предстоящие бронирования:', upcomingBookings.length);
        console.log('📝 Завершенные бронирования:', pastBookings.length);

        // Личный кабинет туриста
        res.render('users/user-profile', {
            title: 'Личный кабинет',
            user: userInfo,
            stats: displayStats,
            upcomingBookings: upcomingBookings,
            pastBookings: pastBookings
        });

    } catch (error) {
        console.error('❌ Ошибка при загрузке профиля туриста:', error);
        
        // В случае ошибки показываем профиль с нулевой статистикой
        res.render('users/user-profile', {
            title: 'Личный кабинет',
            user: req.session.user,
            stats: {
                totalBookings: 0,
                upcomingCount: 0,
                completedCount: 0,
                totalReviews: 0
            },
            upcomingBookings: [],
            pastBookings: []
        });
    }
}

// 📝 GET /users/guide-profile - показать личный кабинет гида
async showGuideProfile(req, res) {
    try {
        console.log('🔍 showGuideProfile вызван');
        
        if (!req.session.user) {
            console.log('🚫 Нет сессии, редирект на login');
            return res.redirect('/users/login');
        }

        if (req.session.user.role !== 'guide') {
            return res.redirect('/users/profile');
        }

        const user = req.session.user;
        
        // 📊 Получаем данные пользователя из БД
        const [userData] = await db.execute(
            'SELECT * FROM users WHERE id = ?',
            [user.id]
        );

        if (userData.length === 0) {
            return res.redirect('/users/login');
        }

        const userInfo = userData[0];
        
        // Проверяем есть ли профиль гида в базе
        const [guide] = await db.execute(
            'SELECT * FROM guides WHERE user_id = ?',
            [user.id]
        );

        if (guide.length === 0) {
            return res.redirect('/users/guide-setup');
        }

        const guideData = guide[0];

        // 📊 ПОЛУЧАЕМ СТАТИСТИКУ ИСПРАВЛЕННУЮ
        const [excursionsCount] = await db.execute(
            'SELECT COUNT(*) as count FROM excursions WHERE guide_id = ? AND is_active = TRUE',
            [guideData.id]
        );

        const [pendingBookingsCount] = await db.execute(
            `SELECT COUNT(*) as count FROM bookings b
             INNER JOIN excursions e ON b.excursion_id = e.id
             WHERE e.guide_id = ? AND b.status = 'pending'`,
            [guideData.id]
        );

        const [approvedBookingsCount] = await db.execute(
            `SELECT COUNT(*) as count FROM bookings b
             INNER JOIN excursions e ON b.excursion_id = e.id
             WHERE e.guide_id = ? AND b.status = 'confirmed'`,
            [guideData.id]
        );

        const [completedBookingsCount] = await db.execute(
            `SELECT COUNT(*) as count FROM bookings b
             INNER JOIN excursions e ON b.excursion_id = e.id
             WHERE e.guide_id = ? AND b.status = 'completed'`,
            [guideData.id]
        );

        // 📅 Получаем экскурсии гида
        const [excursions] = await db.execute(
            'SELECT * FROM excursions WHERE guide_id = ? AND is_active = TRUE ORDER BY created_at DESC LIMIT 5',
            [guideData.id]
        );

        // 📥 Получаем новые заявки
        const [newBookings] = await db.execute(
            `SELECT 
                b.id,
                b.booking_date,
                b.participants,
                b.total_price,
                b.status,
                b.special_requests,
                e.title as excursion_name,
                e.duration_hours,
                u.name as tourist_name,
                u.phone as tourist_phone
             FROM bookings b
             INNER JOIN excursions e ON b.excursion_id = e.id
             INNER JOIN users u ON b.user_id = u.id
             WHERE e.guide_id = ? AND b.status = 'pending'
             ORDER BY b.booking_date ASC
             LIMIT 10`,
            [guideData.id]
        );

        // 🆕 ПОЛУЧАЕМ ОТЗЫВЫ ДЛЯ ГИДА
        const [reviews] = await db.execute(
            `SELECT 
                r.*,
                u.name as user_name,
                u.avatar_url as user_avatar
             FROM reviews r
             INNER JOIN users u ON r.user_id = u.id
             WHERE r.guide_id = ?
             ORDER BY r.created_at DESC
             LIMIT 10`,
            [guideData.id]
        );

        // 🆕 ПОЛУЧАЕМ СТАТИСТИКУ ОТЗЫВОВ
        const [reviewsStatsResult] = await db.execute(
            `SELECT 
                COUNT(*) as total_reviews,
                AVG(rating) as average_rating
             FROM reviews 
             WHERE guide_id = ?`,
            [guideData.id]
        );

        const reviewsStats = reviewsStatsResult[0] || {
            total_reviews: 0,
            average_rating: 0
        };

        // 📊 СТАТИСТИКА ДЛЯ ОТОБРАЖЕНИЯ (ИСПРАВЛЕННАЯ)
        const displayStats = {
            totalExcursions: parseInt(excursionsCount[0]?.count) || 0,
            pendingBookings: parseInt(pendingBookingsCount[0]?.count) || 0,
            approvedBookings: parseInt(approvedBookingsCount[0]?.count) || 0,
            completedBookings: parseInt(completedBookingsCount[0]?.count) || 0
        };

        // 🆕 СТАТИСТИКА ОТЗЫВОВ ДЛЯ ОТОБРАЖЕНИЯ
        const displayReviewsStats = {
            totalReviews: parseInt(reviewsStats.total_reviews) || 0,
            averageRating: parseFloat(reviewsStats.average_rating) || 0
        };

        console.log('📊 Статистика гида:', displayStats);
        console.log('⭐ Статистика отзывов:', displayReviewsStats);
        console.log('💬 Отзывы:', reviews.length);

        res.render('users/guide-profile', {
            title: 'Личный кабинет экскурсовода',
            user: userInfo,
            guide: guideData,
            stats: displayStats,
            reviewsStats: displayReviewsStats,
            reviews: reviews,
            excursions: excursions,
            newBookings: newBookings
        });

    } catch (error) {
        console.error('❌ Ошибка при загрузке профиля гида:', error);
        res.redirect('/');
    }
}

    // 📝 GET /users/create-excursion - показать форму создания экскурсии
showCreateExcursionForm(req, res) {
    try {
        console.log('🔍 showCreateExcursionForm вызван');
        
        // 🚫 Проверяем что пользователь авторизован и является гидом
        if (!req.session.user || req.session.user.role !== 'guide') {
            console.log('🚫 Неавторизованный доступ к create-excursion');
            return res.redirect('/users/login');
        }

        console.log('🎯 Показываем форму создания экскурсии для:', req.session.user.email);
        
        // 📊 Получаем данные гида для проверки
        db.execute('SELECT * FROM guides WHERE user_id = ?', [req.session.user.id])
            .then(([guides]) => {
                if (guides.length === 0) {
                    console.log('📝 Профиль гида не заполнен, редирект на guide-setup');
                    return res.redirect('/users/guide-setup');
                }

                res.render('users/create-excursion', {
                    title: 'Создание экскурсии',
                    error: null,
                    formData: {},
                    themes: [
                        'Историческая',
                        'Архитектурная',
                        'Гастрономическая',
                        'Природная',
                        'Культурная',
                        'Религиозная',
                        'Развлекательная',
                        'Спортивная',
                        'Ночная',
                        'Детская'
                    ],
                    cities: [
                        'Москва',
                        'Санкт-Петербург',
                        'Казань',
                        'Сочи',
                        'Владивосток',
                        'Калининград',
                        'Екатеринбург',
                        'Новосибирск',
                        'Красноярск',
                        'Иркутск'
                    ]
                });
            })
            .catch(error => {
                console.error('Ошибка проверки профиля гида:', error);
                res.redirect('/users/guide-setup');
            });

    } catch (error) {
        console.error('❌ Ошибка при показе формы создания экскурсии:', error);
        res.redirect('/users/guide-profile');
    }
}

async createExcursion(req, res) {
    try {
        console.log('🔍 ========== НАЧАЛО СОЗДАНИЯ ЭКСКУРСИИ ==========');
        
        // 🚫 Проверяем что пользователь авторизован и является гидом
        if (!req.session.user || req.session.user.role !== 'guide') {
            console.log('🚫 Неавторизованный доступ к create-excursion');
            return res.redirect('/users/login');
        }

        const {
            title,
            description,
            city,
            theme,
            duration_hours,
            price,
            max_people,
            meeting_point
        } = req.body;

        console.log('📝 Данные формы:', req.body);
        console.log('🖼️ Загруженный файл:', req.file);
        
        // 🎯 Валидация данных
        const errors = [];
        
        if (!title || title.length < 5) {
            errors.push('Название должно содержать не менее 5 символов');
        }

        if (!description || description.length < 20) {
            errors.push('Описание должно содержать не менее 20 символов');
        }

        if (!city) {
            errors.push('Выберите город');
        }

        if (!theme) {
            errors.push('Выберите тематику');
        }

        if (!duration_hours || duration_hours < 1 || duration_hours > 24) {
            errors.push('Длительность должна быть от 1 до 24 часов');
        }

        if (!price || price < 0) {
            errors.push('Цена должна быть положительной');
        }

        if (!max_people || max_people < 1 || max_people > 50) {
            errors.push('Количество человек должно быть от 1 до 50');
        }

        if (!meeting_point || meeting_point.length < 5) {
            errors.push('Укажите место встречи (не менее 5 символов)');
        }

        // 🆕 ПРОВЕРКА ФАЙЛА
        if (!req.file) {
            console.log('❌ ВАЖНО: Файл не был загружен через multer!');
            console.log('🔍 Причины могут быть:');
            console.log('   - Форма без enctype="multipart/form-data"');
            console.log('   - Неправильное name у input (должно быть excursion_image)');
            console.log('   - Файл слишком большой (>5MB)');
            console.log('   - Неподдерживаемый формат');
        } else {
            console.log('✅ Файл успешно загружен через multer:');
            console.log('   - Имя файла:', req.file.filename);
            console.log('   - Оригинальное имя:', req.file.originalname);
            console.log('   - Путь на сервере:', req.file.path);
            console.log('   - Размер:', req.file.size);
            console.log('   - MIME тип:', req.file.mimetype);
        }

        if (errors.length > 0) {
            console.log('❌ Ошибки валидации:', errors);
            return res.render('users/create-excursion', {
                title: 'Создание экскурсии',
                error: errors.join(', '),
                formData: req.body,
                themes: [
                    'Историческая', 'Архитектурная', 'Гастрономическая', 'Природная',
                    'Культурная', 'Религиозная', 'Развлекательная', 'Спортивная',
                    'Ночная', 'Детская'
                ],
                cities: [
                    'Москва', 'Санкт-Петербург', 'Казань', 'Сочи', 'Владивосток',
                    'Калининград', 'Екатеринбург', 'Новосибирск', 'Красноярск', 'Иркутск'
                ]
            });
        }

        // 🔍 Получаем ID гида из таблицы guides
        const [guides] = await db.execute(
            'SELECT id FROM guides WHERE user_id = ?',
            [req.session.user.id]
        );

        if (guides.length === 0) {
            console.log('❌ Профиль гида не найден');
            return res.redirect('/users/guide-setup');
        }

        const guide_id = guides[0].id;

        // 🖼️ ОПРЕДЕЛЯЕМ ПУТЬ К ИЗОБРАЖЕНИЮ - ЭТО ГЛАВНАЯ ЧАСТЬ!
        let image_url = '/images/default-excursion.jpg'; // изображение по умолчанию
        
        if (req.file) {
            image_url = '/uploads/excursions/' + req.file.filename;
            console.log('🎯 ИСПОЛЬЗУЕМ ЗАГРУЖЕННОЕ ИЗОБРАЖЕНИЕ:', image_url);
        } else {
            console.log('🎯 ИСПОЛЬЗУЕМ ИЗОБРАЖЕНИЕ ПО УМОЛЧАНИЮ:', image_url);
        }

        console.log('💾 Сохраняем в базу данных с image_url:', image_url);

        // 💾 СОХРАНЕНИЕ ЭКСКУРСИИ В БАЗУ ДАННЫХ
        const [result] = await db.execute(
            `INSERT INTO excursions (
                guide_id, title, description, city, theme, duration_hours, 
                price, max_people, meeting_point, image_url, is_active
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                guide_id,
                title.trim(),
                description.trim(),
                city,
                theme,
                parseFloat(duration_hours),
                parseFloat(price),
                parseInt(max_people),
                meeting_point.trim(),
                image_url, // 🎯 ВОТ ЭТО ЗАПИШЕТСЯ В БАЗУ
                true
            ]
        );

        const excursionId = result.insertId;
        console.log(`✅ УСПЕХ: Создана новая экскурсия ID: ${excursionId}`);
        console.log(`🖼️ Путь к изображению в БД: ${image_url}`);
        console.log('========== КОНЕЦ СОЗДАНИЯ ЭКСКУРСИИ ==========');

        // ✅ Успешное создание - редирект в профиль гида
        req.session.successMessage = 'Экскурсия успешно создана!';
        res.redirect('/users/guide-profile');

    } catch (error) {
        console.error('❌ ОШИБКА при создании экскурсии:', error);
        console.error('❌ Детали ошибки:', error.message);
        
        res.render('users/create-excursion', {
            title: 'Создание экскурсии',
            error: 'Произошла ошибка при создании экскурсии. Попробуйте еще раз.',
            formData: req.body,
            themes: [
                'Историческая', 'Архитектурная', 'Гастрономическая', 'Природная',
                'Культурная', 'Религиозная', 'Развлекательная', 'Спортивная',
                'Ночная', 'Детская'
            ],
            cities: [
                'Москва', 'Санкт-Петербург', 'Казань', 'Сочи', 'Владивосток',
                'Калининград', 'Екатеринбург', 'Новосибирск', 'Красноярск', 'Иркутск'
            ]
        });
    }
}

// 📝 GET /users/profile/edit - форма редактирования профиля
showEditProfile(req, res) {
    try {
        if (!req.session.user) {
            return res.redirect('/users/login');
        }

        res.render('users/edit-profile', {
            title: 'Редактирование профиля',
            user: req.session.user,
            error: null,
            successMessage: null
        });

    } catch (error) {
        console.error('❌ Ошибка при загрузке формы редактирования:', error);
        res.redirect('/users/profile');
    }
}

// 📝 POST /users/profile/update - обновление профиля с аватаркой
async updateProfile(req, res) {
    try {
        console.log('🔍 Обновление профиля...');
        console.log('📝 Данные формы:', req.body);
        console.log('🖼️ Загруженный файл аватарки:', req.file);

        if (!req.session.user) {
            return res.redirect('/users/login');
        }

        const { name, email, phone, bio } = req.body;
        const userId = req.session.user.id;

        // 🎯 Валидация
        const errors = [];
        
        if (!name || name.length < 2) {
            errors.push('Имя должно содержать не менее 2 символов');
        }

        if (!email || !email.includes('@')) {
            errors.push('Введите корректный email');
        }

        if (errors.length > 0) {
            return res.render('users/edit-profile', {
                title: 'Редактирование профиля',
                user: req.session.user,
                error: errors.join(', '),
                successMessage: null
            });
        }

        // 🖼️ Обработка аватарки
        let avatar_url = req.session.user.avatar_url; // сохраняем текущую аватарку

        if (req.file) {
            avatar_url = '/uploads/avatars/' + req.file.filename;
            console.log(`🖼️ Новая аватарка: ${avatar_url}`);
        }

        // 💾 Обновляем данные в базе
        await db.execute(
            `UPDATE users SET name = ?, email = ?, phone = ?, bio = ?, avatar_url = ? WHERE id = ?`,
            [name.trim(), email.toLowerCase().trim(), phone, bio, avatar_url, userId]
        );

        // 🔄 Обновляем данные в сессии
        req.session.user = {
            ...req.session.user,
            name: name.trim(),
            email: email.toLowerCase().trim(),
            phone: phone,
            bio: bio,
            avatar_url: avatar_url
        };

        console.log(`✅ Профиль пользователя ${userId} обновлен`);

        res.render('users/edit-profile', {
            title: 'Редактирование профиля',
            user: req.session.user,
            error: null,
            successMessage: 'Профиль успешно обновлен!'
        });

    } catch (error) {
        console.error('❌ Ошибка при обновлении профиля:', error);
        res.render('users/edit-profile', {
            title: 'Редактирование профиля',
            user: req.session.user,
            error: 'Произошла ошибка при обновлении профиля',
            successMessage: null
        });
    }
}

// 📝 POST /bookings/:id/approve - подтвердить бронирование
async approveBooking(req, res) {
    try {
        console.log('🔍 Подтверждение бронирования ID:', req.params.id);
        
        if (!req.session.user || req.session.user.role !== 'guide') {
            return res.status(403).json({ error: 'Только гиды могут подтверждать бронирования' });
        }

        const bookingId = req.params.id;

        // 🔍 Получаем данные бронирования
        const [bookings] = await db.execute(
            `SELECT b.*, e.guide_id, e.title as excursion_name
             FROM bookings b
             INNER JOIN excursions e ON b.excursion_id = e.id
             WHERE b.id = ?`,
            [bookingId]
        );

        if (bookings.length === 0) {
            return res.status(404).json({ error: 'Бронирование не найдено' });
        }

        const booking = bookings[0];

        // 🔐 Проверяем, что гид подтверждает свое бронирование
        const [guide] = await db.execute(
            'SELECT id FROM guides WHERE user_id = ?',
            [req.session.user.id]
        );

        if (guide.length === 0 || guide[0].id !== booking.guide_id) {
            return res.status(403).json({ error: 'Вы не можете подтверждать чужие бронирования' });
        }

        // 💾 ОБНОВЛЯЕМ статус бронирования
        await db.execute(
            'UPDATE bookings SET status = ? WHERE id = ?',
            ['confirmed', bookingId]
        );

        console.log(`✅ Бронирование ${bookingId} подтверждено`);

        res.json({ 
            success: true, 
            message: 'Бронирование подтверждено!',
            bookingId: bookingId
        });

    } catch (error) {
        console.error('❌ Ошибка при подтверждении бронирования:', error);
        res.status(500).json({ error: 'Внутренняя ошибка сервера' });
    }
}

// 📝 POST /bookings/:id/reject - отклонить бронирование
async rejectBooking(req, res) {
    try {
        console.log('🔍 Отклонение бронирования ID:', req.params.id);
        
        if (!req.session.user || req.session.user.role !== 'guide') {
            return res.status(403).json({ error: 'Только гиды могут отклонять бронирования' });
        }

        const bookingId = req.params.id;

        // 🔍 Получаем данные бронирования
        const [bookings] = await db.execute(
            `SELECT b.*, e.guide_id, e.title as excursion_name
             FROM bookings b
             INNER JOIN excursions e ON b.excursion_id = e.id
             WHERE b.id = ?`,
            [bookingId]
        );

        if (bookings.length === 0) {
            return res.status(404).json({ error: 'Бронирование не найдено' });
        }

        const booking = bookings[0];

        // 🔐 Проверяем, что гид отклоняет свое бронирование
        const [guide] = await db.execute(
            'SELECT id FROM guides WHERE user_id = ?',
            [req.session.user.id]
        );

        if (guide.length === 0 || guide[0].id !== booking.guide_id) {
            return res.status(403).json({ error: 'Вы не можете отклонять чужие бронирования' });
        }

        // 💾 СОХРАНЯЕМ В ТАБЛИЦУ ОТКЛОНЕННЫХ БРОНИРОВАНИЙ
        const [rejectResult] = await db.execute(
            `INSERT INTO rejected_bookings (
                original_booking_id, user_id, excursion_id, participants, 
                booking_date, total_price, special_requests, status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, 'rejected')`,
            [
                booking.id,
                booking.user_id,
                booking.excursion_id,
                booking.participants,
                booking.booking_date,
                booking.total_price,
                booking.special_requests
            ]
        );

        // 🗑️ Удаляем бронирование из основной таблицы
        await db.execute(
            'DELETE FROM bookings WHERE id = ?',
            [bookingId]
        );

        console.log(`✅ Бронирование ${bookingId} отклонено и сохранено в rejected_bookings`);

        res.json({ 
            success: true, 
            message: 'Бронирование отклонено',
            rejectedBookingId: rejectResult.insertId
        });

    } catch (error) {
        console.error('❌ Ошибка при отклонении бронирования:', error);
        res.status(500).json({ error: 'Внутренняя ошибка сервера' });
    }
}

// 📝 POST /excursions/:id/complete - завершить экскурсию
async completeExcursion(req, res) {
    try {
        console.log('🔍 Завершение экскурсии ID:', req.params.id);
        
        if (!req.session.user || req.session.user.role !== 'guide') {
            return res.status(403).json({ error: 'Только гиды могут завершать экскурсии' });
        }

        const excursionId = req.params.id;

        // 🔍 Получаем данные экскурсии
        const [excursions] = await db.execute(
            `SELECT e.*, g.id as guide_id 
             FROM excursions e
             INNER JOIN guides g ON e.guide_id = g.id
             WHERE e.id = ? AND g.user_id = ?`,
            [excursionId, req.session.user.id]
        );

        if (excursions.length === 0) {
            return res.status(404).json({ error: 'Экскурсия не найдена или у вас нет прав' });
        }

        const excursion = excursions[0];

        // 🔍 Получаем статистику по завершенным бронированиям этой экскурсии
        const [completedBookings] = await db.execute(
            `SELECT 
                COUNT(*) as participants_count,
                SUM(total_price) as total_earnings
             FROM bookings 
             WHERE excursion_id = ? AND status = 'completed'`,
            [excursionId]
        );

        const stats = completedBookings[0];

        // 💾 СОХРАНЯЕМ В ТАБЛИЦУ ЗАВЕРШЕННЫХ ЭКСКУРСИЙ
        const [result] = await db.execute(
            `INSERT INTO completed_excursions (
                excursion_id, guide_id, title, description, city, theme,
                duration_hours, price, max_people, meeting_point, image_url,
                participants_count, total_earnings
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                excursion.id,
                excursion.guide_id,
                excursion.title,
                excursion.description,
                excursion.city,
                excursion.theme,
                excursion.duration_hours,
                excursion.price,
                excursion.max_people,
                excursion.meeting_point,
                excursion.image_url,
                parseInt(stats.participants_count) || 0,
                parseFloat(stats.total_earnings) || 0
            ]
        );

        // 🗑️ Деактивируем оригинальную экскурсию
        await db.execute(
            'UPDATE excursions SET is_active = FALSE WHERE id = ?',
            [excursionId]
        );

        console.log(`✅ Экскурсия ${excursionId} завершена и сохранена в completed_excursions`);

        res.json({ 
            success: true, 
            message: 'Экскурсия успешно завершена!',
            completedExcursionId: result.insertId
        });

    } catch (error) {
        console.error('❌ Ошибка при завершении экскурсии:', error);
        res.status(500).json({ error: 'Внутренняя ошибка сервера' });
    }
}

// 📝 POST /bookings/:id/complete - завершить бронирование (отметить как проведенное)
async completeBooking(req, res) {
    try {
        console.log('🔍 Завершение бронирования ID:', req.params.id);
        
        if (!req.session.user || req.session.user.role !== 'guide') {
            return res.status(403).json({ error: 'Только гиды могут завершать бронирования' });
        }

        const bookingId = req.params.id;

        // 🔍 Получаем данные бронирования
        const [bookings] = await db.execute(
            `SELECT b.*, e.guide_id, e.title as excursion_name
             FROM bookings b
             INNER JOIN excursions e ON b.excursion_id = e.id
             WHERE b.id = ?`,
            [bookingId]
        );

        if (bookings.length === 0) {
            return res.status(404).json({ error: 'Бронирование не найдено' });
        }

        const booking = bookings[0];

        // 🔐 Проверяем, что гид завершает свое бронирование
        const [guide] = await db.execute(
            'SELECT id FROM guides WHERE user_id = ?',
            [req.session.user.id]
        );

        if (guide.length === 0 || guide[0].id !== booking.guide_id) {
            return res.status(403).json({ error: 'Вы не можете завершать чужие бронирования' });
        }

        // 💾 Обновляем статус бронирования на "completed"
        await db.execute(
            'UPDATE bookings SET status = ? WHERE id = ?',
            ['completed', bookingId]
        );

        console.log(`✅ Бронирование ${bookingId} завершено`);

        res.json({ 
            success: true, 
            message: 'Бронирование отмечено как завершенное!',
            bookingId: bookingId
        });

    } catch (error) {
        console.error('❌ Ошибка при завершении бронирования:', error);
        res.status(500).json({ error: 'Внутренняя ошибка сервера' });
    }
}

// 📝 GET /users/confirmed-bookings - получить подтвержденные бронирования
async getConfirmedBookings(req, res) {
    try {
        if (!req.session.user || req.session.user.role !== 'guide') {
            return res.status(403).json({ error: 'Доступ запрещен' });
        }

        const [guide] = await db.execute(
            'SELECT id FROM guides WHERE user_id = ?',
            [req.session.user.id]
        );

        if (guide.length === 0) {
            return res.json({ success: true, bookings: [] });
        }

        const guideId = guide[0].id;

        const [bookings] = await db.execute(
            `SELECT 
                b.id,
                b.booking_date,
                b.participants,
                b.total_price,
                b.status,
                b.special_requests,
                e.title as excursion_name,
                e.duration_hours,
                u.name as tourist_name,
                u.phone as tourist_phone
             FROM bookings b
             INNER JOIN excursions e ON b.excursion_id = e.id
             INNER JOIN users u ON b.user_id = u.id
             WHERE e.guide_id = ? AND b.status = 'confirmed'
             ORDER BY b.booking_date ASC`,
            [guideId]
        );

        res.json({ 
            success: true, 
            bookings: bookings 
        });

    } catch (error) {
        console.error('❌ Ошибка при получении подтвержденных бронирований:', error);
        res.status(500).json({ error: 'Внутренняя ошибка сервера' });
    }
}

// 📝 GET /users/completed-excursions - страница архива
async getCompletedExcursions(req, res) {
    try {
        if (!req.session.user || req.session.user.role !== 'guide') {
            return res.redirect('/users/login');
        }

        const [guide] = await db.execute(
            'SELECT id FROM guides WHERE user_id = ?',
            [req.session.user.id]
        );

        if (guide.length === 0) {
            return res.redirect('/users/guide-setup');
        }

        res.render('users/completed-excursions', {
            title: 'Архив завершенных экскурсий',
            user: req.session.user
        });

    } catch (error) {
        console.error('❌ Ошибка при загрузке архива:', error);
        res.redirect('/users/guide-profile');
    }
}

// Альтернативная версия метода
async getCompletedExcursionsData(req, res) {
    try {
        if (!req.session.user || req.session.user.role !== 'guide') {
            return res.status(403).json({ error: 'Доступ запрещен' });
        }

        const [guide] = await db.execute(
            'SELECT id FROM guides WHERE user_id = ?',
            [req.session.user.id]
        );

        if (guide.length === 0) {
            return res.json({ success: true, excursions: [], stats: {} });
        }

        const guideId = guide[0].id;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 6;
        const offset = (page - 1) * limit;

        console.log(`📊 Загрузка архива: guideId=${guideId}, page=${page}, limit=${limit}, offset=${offset}`);

        // ВАРИАНТ 1: Используем шаблонные строки для LIMIT и OFFSET
        const [excursions] = await db.execute(
            `SELECT * FROM completed_excursions 
             WHERE guide_id = ? 
             ORDER BY completed_date DESC 
             LIMIT ${limit} OFFSET ${offset}`,
            [guideId] // передаем только guideId
        );

        // Остальной код остается таким же...
        const [totalResult] = await db.execute(
            'SELECT COUNT(*) as total FROM completed_excursions WHERE guide_id = ?',
            [guideId]
        );

        const total = totalResult[0].total;
        const totalPages = Math.ceil(total / limit);

        const [statsResult] = await db.execute(
            `SELECT 
                COUNT(*) as totalExcursions,
                COALESCE(SUM(participants_count), 0) as totalParticipants,
                COALESCE(SUM(total_earnings), 0) as totalEarnings
             FROM completed_excursions 
             WHERE guide_id = ?`,
            [guideId]
        );

        const [ratingResult] = await db.execute(
            `SELECT COALESCE(AVG(rating), 0) as averageRating 
             FROM reviews 
             WHERE guide_id = ?`,
            [guideId]
        );

        const stats = {
            totalExcursions: parseInt(statsResult[0].totalExcursions) || 0,
            totalParticipants: parseInt(statsResult[0].totalParticipants) || 0,
            totalEarnings: parseFloat(statsResult[0].totalEarnings) || 0,
            averageRating: parseFloat(ratingResult[0].averageRating) || 0
        };

        console.log(`✅ Загружено ${excursions.length} экскурсий, всего: ${total}`);

        res.json({
            success: true,
            excursions: excursions,
            totalPages: totalPages,
            currentPage: page,
            stats: stats
        });

    } catch (error) {
        console.error('❌ Ошибка при получении данных архива:', error);
        res.status(500).json({ 
            success: false,
            error: 'Внутренняя ошибка сервера'
        });
    }
}
}

export default new UserController();