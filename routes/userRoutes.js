import express from 'express';
import userController from '../controllers/userController.js';
import { uploadExcursion, uploadAvatar } from '../config/multerConfig.js';

const router = express.Router();

// 🎯 МАРШРУТЫ ДЛЯ АУТЕНТИФИКАЦИИ
router.get('/register', userController.showRegisterForm);
router.post('/register', userController.register);
router.get('/login', userController.showLoginForm);
router.post('/login', userController.login);
router.post('/logout', userController.logout);

// 🎯 МАРШРУТЫ ДЛЯ ПРОФИЛЕЙ
router.get('/profile', userController.showProfile);
router.get('/guide-profile', userController.showGuideProfile);
router.get('/guide-setup', userController.showGuideSetup);
router.post('/complete-guide-setup', userController.completeGuideSetup);

// 🆕 МАРШРУТЫ ДЛЯ РЕДАКТИРОВАНИЯ ПРОФИЛЯ
router.get('/profile/edit', userController.showEditProfile);
router.post('/profile/update', uploadAvatar.single('avatar'), userController.updateProfile);

// 🎯 МАРШРУТЫ ДЛЯ ЭКСКУРСИЙ
router.get('/create-excursion', userController.showCreateExcursionForm);
router.post('/create-excursion', uploadExcursion.single('excursion_image'), userController.createExcursion);

// Маршруты для управления бронированиями
router.post('/bookings/:id/approve', userController.approveBooking);
router.post('/bookings/:id/reject', userController.rejectBooking);

// Добавьте эти маршруты в userRoutes.js
router.get('/confirmed-bookings', userController.getConfirmedBookings);
router.post('/excursions/:id/complete', userController.completeExcursion);
router.post('/bookings/:id/complete', userController.completeBooking);

// Маршруты для архива экскурсий
router.get('/completed-excursions', userController.getCompletedExcursions);
router.get('/completed-excursions/data', userController.getCompletedExcursionsData);

export default router;