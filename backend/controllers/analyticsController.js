import Task from '../models/Task.js';

// Helper to calculate hours between two "HH:MM" strings
const calculateHours = (startTime, endTime) => {
  if (!startTime || !endTime) return 0;
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  
  const startMin = sh * 60 + sm;
  let endMin = eh * 60 + em;
  
  if (endMin < startMin) {
    endMin += 24 * 60; // Handle overnight tasks
  }
  
  return (endMin - startMin) / 60;
};

// @desc    Get daily summary for time tracking
// @route   GET /api/analytics/daily-summary
// @access  Private
export const getDailySummary = async (req, res) => {
  try {
    const { date } = req.query;
    
    if (!date) {
      return res.status(400).json({ message: 'Date is required' });
    }

    // Fetch only completed tasks for the given date
    const tasks = await Task.find({
      userId: req.user._id,
      date: date,
      status: 'completed'
    });

    const summary = {};
    let totalHours = 0;

    tasks.forEach(task => {
      const hours = calculateHours(task.startTime, task.endTime);
      if (hours > 0) {
        const category = task.category || 'Work';
        if (!summary[category]) {
          summary[category] = 0;
        }
        summary[category] += hours;
        totalHours += hours;
      }
    });

    // Round the values to 1 decimal place for cleaner UI
    for (const cat in summary) {
      summary[cat] = Math.round(summary[cat] * 10) / 10;
    }
    totalHours = Math.round(totalHours * 10) / 10;

    res.json({
      date,
      totalHours,
      categories: summary
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
