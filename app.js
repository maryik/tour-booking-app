import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import session from 'express-session';
import cookieParser from 'cookie-parser'; // 🆕 ДОБАВЛЯЕМ COOKIE-PARSER
import { userToLocals } from './middleware/authMiddleware.js';

// Импорты роутов
import mainRoutes from './routes/mainRoutes.js';
import userRoutes from './routes/userRoutes.js';
import favoritesRouter from './routes/favorites.js';
import reviewsRouter from './routes/reviews.js';

dotenv.config();

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Настройка EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(cookieParser()); // 🆕 ИНИЦИАЛИЗИРУЕМ COOKIE-PARSER

// 🍪 УЛУЧШЕННЫЕ НАСТРОЙКИ СЕССИИ И COOKIE
app.use(session({
    secret: process.env.SESSION_SECRET || 'tourguide_secret_key_2024',
    resave: false, // 🎯 ИЗМЕНИТЕ НА false
    saveUninitialized: false,
    cookie: { 
        secure: process.env.NODE_ENV === 'production',
        httpOnly: true,
        maxAge: 24 * 60 * 60 * 1000,
        sameSite: 'lax',
        path: '/'
    },
    name: 'tourguide.sid',
    rolling: true
}));

// Middleware для передачи user во все шаблоны
app.use(userToLocals);

// 🆕 Middleware для логирования только при необходимости (для отладки)
app.use((req, res, next) => {
    // Логируем только если есть пользователь или для определенных маршрутов
    if (req.session.user || req.path === '/login' || req.path === '/register') {
        console.log(`🔐 [${req.method}] ${req.path} - User:`, req.session.user ? req.session.user.email : 'Not authenticated');
    }
    next();
});

// Роуты
app.use('/', mainRoutes);
app.use('/users', userRoutes);
app.use('/favorites', favoritesRouter);
app.use('/reviews', reviewsRouter);

// 🆕 Middleware для обработки ошибок
// app.use((err, req, res, next) => {
//     console.error('❌ Ошибка сервера:', err);
//     res.status(500).render('error', {
//         title: 'Ошибка сервера',
//         message: 'Произошла внутренняя ошибка сервера'
//     });
// });

// 🆕 Обработка 404
app.use((req, res) => {
    res.status(404).render('error', {
        title: 'Страница не найдена',
        message: 'Запрашиваемая страница не существует'
    });
});

// Запуск сервера
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Сервер запущен на http://localhost:${PORT}`);
    console.log(`📊 База данных: ${process.env.DB_NAME}`);
    console.log(`🔐 Режим: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🍪 Cookie domain: ${process.env.NODE_ENV === 'production' ? '.yourdomain.com' : 'localhost'}`);
});