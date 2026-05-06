import crypto from 'crypto';
import Task from '../models/Task.js';

// @desc    Get tasks for a specific month
// @route   GET /api/tasks/calendar/:yearMonth (e.g., 2026-05)
// @access  Private
export const getTasksByMonth = async (req, res) => {
  try {
    const { yearMonth } = req.params;
    const tasks = await Task.find({
      userId: req.user._id,
      date: { $regex: `^${yearMonth}` }
    });
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get tasks for a specific day
// @route   GET /api/tasks/day/:date (e.g., 2026-05-04)
// @access  Private
export const getTasksByDay = async (req, res) => {
  try {
    const tasks = await Task.find({ userId: req.user._id, date: req.params.date });
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create a task
// @route   POST /api/tasks
// @access  Private
export const createTask = async (req, res) => {
  try {
    const { title, date, startTime, endTime, repeatType, repeatCount, repeatDays, category } = req.body;

    if (!title || !date) {
      return res.status(400).json({ message: 'Please provide title and date' });
    }

    const tasksToCreate = [];
    const baseTask = {
      title,
      startTime: startTime || null,
      endTime: endTime || null,
      category: category || 'Work',
      userId: req.user._id,
    };

    if (!repeatType || repeatType === 'none') {
      tasksToCreate.push({ ...baseTask, date });
    } else {
      const groupId = crypto.randomUUID();
      const count = parseInt(repeatCount) || 1;
      let currentDate = new Date(date);
      let generated = 0;
      let iterations = 0;
      
      while (generated < count && iterations < 365) {
        iterations++;
        const dateString = currentDate.toISOString().split('T')[0];
        
        if (repeatType === 'daily') {
          tasksToCreate.push({ ...baseTask, date: dateString, recurringGroupId: groupId });
          generated++;
        } else if (repeatType === 'custom_days') {
          const dayOfWeek = currentDate.getDay(); // 0 (Sun) to 6 (Sat)
          if (repeatDays && repeatDays.includes(dayOfWeek)) {
            tasksToCreate.push({ ...baseTask, date: dateString, recurringGroupId: groupId });
            generated++;
          }
        }
        
        currentDate.setDate(currentDate.getDate() + 1);
      }
    }

    if (tasksToCreate.length === 1) {
      const task = new Task(tasksToCreate[0]);
      const createdTask = await task.save();
      return res.status(201).json(createdTask);
    } else if (tasksToCreate.length > 1) {
      const createdTasks = await Task.insertMany(tasksToCreate);
      return res.status(201).json(createdTasks[0]);
    } else {
      return res.status(400).json({ message: 'No tasks generated from repeat rules' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update a task (title, time, status, snooze)
// @route   PUT /api/tasks/:id
// @access  Private
export const updateTask = async (req, res) => {
  try {
    const { updateFuture } = req.body;
    const task = await Task.findById(req.params.id);

    if (!task) return res.status(404).json({ message: 'Task not found' });
    if (task.userId.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    if (updateFuture && task.recurringGroupId) {
      const updateData = {
        title: req.body.title ?? task.title,
        startTime: req.body.startTime !== undefined ? req.body.startTime : task.startTime,
        endTime: req.body.endTime !== undefined ? req.body.endTime : task.endTime,
        category: req.body.category !== undefined ? req.body.category : task.category,
      };
      
      await Task.updateMany(
        {
          userId: req.user._id,
          recurringGroupId: task.recurringGroupId,
          date: { $gte: task.date }
        },
        { $set: updateData }
      );
      
      // Update specific fields for current task if provided
      if (req.body.status) task.status = req.body.status;
      if (req.body.snoozedUntil !== undefined) task.snoozedUntil = req.body.snoozedUntil;
      if (req.body.date) task.date = req.body.date;
      await task.save();
    } else {
      task.title      = req.body.title      ?? task.title;
      task.date       = req.body.date       ?? task.date;
      task.status     = req.body.status     ?? task.status;
      task.startTime  = req.body.startTime  !== undefined ? req.body.startTime  : task.startTime;
      task.endTime    = req.body.endTime    !== undefined ? req.body.endTime    : task.endTime;
      task.snoozedUntil = req.body.snoozedUntil !== undefined ? req.body.snoozedUntil : task.snoozedUntil;
      task.category   = req.body.category   !== undefined ? req.body.category   : task.category;
      await task.save();
    }

    const updatedTask = await Task.findById(req.params.id);
    res.json(updatedTask);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Patch only the status of a task (used by ReminderEngine)
// @route   PATCH /api/tasks/:id/status
// @access  Private
export const patchTaskStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!['completed', 'incomplete', 'missed', 'in-progress'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status value' });
    }

    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });
    if (task.userId.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    task.status = status;
    const updated = await task.save();
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a task
// @route   DELETE /api/tasks/:id
// @access  Private
export const deleteTask = async (req, res) => {
  try {
    const { deleteFuture } = req.query;
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });
    if (task.userId.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'User not authorized' });
    }
    
    if (deleteFuture === 'true' && task.recurringGroupId) {
      await Task.deleteMany({
        userId: req.user._id,
        recurringGroupId: task.recurringGroupId,
        date: { $gte: task.date }
      });
    } else {
      await task.deleteOne();
    }
    
    res.json({ message: 'Task removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
