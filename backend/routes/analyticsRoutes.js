import express from 'express';
import { getDailySummary } from '../controllers/analyticsController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/daily-summary', protect, getDailySummary);

export default router;
