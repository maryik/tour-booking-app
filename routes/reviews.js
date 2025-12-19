// routes/reviews.js
import express from 'express';
import reviewController from '../controllers/reviewController.js';

const router = express.Router();

router.post('/', reviewController.createReview);
router.get('/guide/:guideId', reviewController.getGuideReviews);
router.delete('/:id', reviewController.deleteReview);

export default router;