import React from 'react';
import { Repeat } from 'lucide-react';
import { 
  format, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  isSameMonth, 
  isSameDay, 
  addDays 
} from 'date-fns';

const CalendarGrid = ({ currentDate, tasks, onDateClick }) => {
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);

  const dateFormat = 'd';
  const rows = [];
  let days = [];
  let day = startDate;
  let formattedDate = '';

  const getDayTasks = (currentDay) => {
    const dayStr = format(currentDay, 'yyyy-MM-dd');
    return tasks.filter(task => task.date === dayStr);
  };

  const getProgressColor = (dayTasks) => {
    if (dayTasks.length === 0) return 'transparent';
    const completed  = dayTasks.filter(t => t.status === 'completed').length;
    const missed     = dayTasks.filter(t => t.status === 'missed').length;
    const inProgress = dayTasks.filter(t => t.status === 'in-progress').length;
    const total      = dayTasks.length;
    if (completed === total) return 'var(--success-color)';
    if (missed > 0) return 'var(--danger-color)';
    if (inProgress > 0) return 'var(--warning-color)';
    if (completed === 0) return 'var(--upcoming-color, #6366f1)';
    return 'var(--warning-color)';
  };

  // Weekday headers
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const headerDays = weekdays.map((dayName, i) => (
    <div className="calendar-col col-center header-day" key={i}>
      {dayName}
    </div>
  ));

  // Calendar cells
  while (day <= endDate) {
    for (let i = 0; i < 7; i++) {
      formattedDate = format(day, dateFormat);
      const cloneDay = day;
      const dayTasks = getDayTasks(day);
      const progressColor = getProgressColor(dayTasks);
      
      days.push(
        <div
          className={`calendar-col cell ${
            !isSameMonth(day, monthStart)
              ? 'disabled'
              : isSameDay(day, new Date()) ? 'selected' : ''
          }`}
          key={day}
          onClick={() => onDateClick(cloneDay)}
        >
          <span className="number">{formattedDate}</span>
          
          <div className="task-preview-list">
            {dayTasks.slice(0, 3).map(task => (
              <div 
                key={task._id} 
                className={`task-preview-item ${task.status === 'completed' ? 'completed' : ''}`}
                title={task.title}
              >
                {task.recurringGroupId && <Repeat size={10} style={{ marginRight: '2px', display: 'inline' }} />}
                {task.title}
              </div>
            ))}
            {dayTasks.length > 3 && (
              <div className="task-preview-more">
                +{dayTasks.length - 3} more
              </div>
            )}
          </div>

          <div className="task-indicators">
            {dayTasks.length > 0 && (
              <div 
                className="progress-ring" 
                style={{ backgroundColor: progressColor }}
              ></div>
            )}
            {dayTasks.length > 0 && (
              <span className="task-count">
                {dayTasks.filter(t => t.status === 'completed').length}/{dayTasks.length}
              </span>
            )}
          </div>
        </div>
      );
      day = addDays(day, 1);
    }
    rows.push(
      <div className="calendar-row" key={day}>
        {days}
      </div>
    );
    days = [];
  }

  return (
    <div className="calendar">
      <div className="calendar-header-row row">{headerDays}</div>
      <div className="calendar-body">{rows}</div>
    </div>
  );
};

export default CalendarGrid;
