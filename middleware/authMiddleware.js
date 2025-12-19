// 🎯 Middleware для проверки авторизации
export const requireAuth = (req, res, next) => {
    if (req.session.user) {
        next(); // ✅ Пользователь авторизован - пропускаем
    } else {
        res.redirect('/users/login'); // ❌ Не авторизован - на страницу входа
    }
};

// 🎯 Middleware для передачи данных пользователя во все шаблоны
export const userToLocals = (req, res, next) => {
    res.locals.user = req.session.user || null; // 📨 Передаем user во все EJS шаблоны
    next();
};