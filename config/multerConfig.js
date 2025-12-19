import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 🆕 ПАПКИ ДЛЯ ЗАГРУЗОК
const uploadDirs = {
    excursions: path.join(__dirname, '../public/uploads/excursions'),
    avatars: path.join(__dirname, '../public/uploads/avatars')
};

// Создаем папки для загрузок, если их нет
Object.values(uploadDirs).forEach(dir => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
        console.log(`✅ Создана папка: ${dir}`);
    }
});

// 🆕 НАСТРОЙКА MULTER ДЛЯ ЭКСКУРСИЙ
const storageExcursions = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDirs.excursions);
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const filename = 'excursion-' + uniqueSuffix + path.extname(file.originalname);
        cb(null, filename);
    }
});

// 🆕 НАСТРОЙКА MULTER ДЛЯ АВАТАРОК
const storageAvatars = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDirs.avatars);
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const filename = 'avatar-' + uniqueSuffix + path.extname(file.originalname);
        cb(null, filename);
    }
});

// 🆕 СОЗДАЕМ РАЗНЫЕ UPLOAD ДЛЯ РАЗНЫХ ТИПОВ ФАЙЛОВ
const uploadExcursion = multer({
    storage: storageExcursions,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB для экскурсий
    },
    fileFilter: function (req, file, cb) {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Можно загружать только изображения!'), false);
        }
    }
});

const uploadAvatar = multer({
    storage: storageAvatars,
    limits: {
        fileSize: 5 * 1024 * 1024 // 🎯 ТЕПЕРЬ 5MB ДЛЯ АВАТАРОК
    },
    fileFilter: function (req, file, cb) {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Можно загружать только изображения!'), false);
        }
    }
});

// 🆕 ДЛЯ ОБРАТНОЙ СОВМЕСТИМОСТИ
export const upload = uploadExcursion;

// 🆕 ЭКСПОРТИРУЕМ ОБА UPLOAD
export { uploadExcursion, uploadAvatar };