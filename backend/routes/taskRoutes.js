import express from 'express';
import {
  createTask,
  deleteTask,
  getTasksByDay,
  getTasksByMonth,
  updateTask,
  patchTaskStatus,
} from '../controllers/taskController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/').post(protect, createTask);
router.route('/calendar/:yearMonth').get(protect, getTasksByMonth);
router.route('/day/:date').get(protect, getTasksByDay);
router.route('/:id').put(protect, updateTask).delete(protect, deleteTask);
router.route('/:id/status').patch(protect, patchTaskStatus);

export default router;
