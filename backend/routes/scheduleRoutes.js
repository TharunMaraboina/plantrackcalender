import express from 'express';
import { generateSchedule, saveSchedule } from '../controllers/scheduleController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/generate', protect, generateSchedule);
router.post('/save', protect, saveSchedule);

export default router;
