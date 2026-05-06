import React, { useMemo, useState, useEffect, useRef } from 'react';
import { format } from 'date-fns';
import { X, Plus, ChevronLeft, Repeat } from 'lucide-react';
import useCurrentTime from '../hooks/useCurrentTime';
import TimeBlockModal from './TimeBlockModal';
import SmartPlannerModal from './SmartPlannerModal';
import DailySummaryPanel from './DailySummaryPanel';
import './TimelineView.css';

const HOUR_HEIGHT = 80; // px per hour
const TOTAL_HOURS = 24;

// Convert "HH:MM" to minutes since midnight
const toMinutes = (timeStr) => {
  if (!timeStr) return 0;
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
};

// Map status → CSS class
const statusClass = (status) => {
  switch (status) {
    case 'completed':  return 'task-block--completed';
    case 'missed':     return 'task-block--missed';
    case 'in-progress': return 'task-block--inprogress';
    default:           return 'task-block--upcoming';
  }
};

// Status badge label
const statusLabel = (status) => {
  switch (status) {
    case 'completed':  return '✓ Completed';
    case 'missed':     return '✗ Missed';
    case 'in-progress': return '● In Progress';
    default:           return '○ Upcoming';
  }
};

/**
 * Resolve overlapping task blocks into columns.
 * Returns tasks with { col, totalCols } so we can render side-by-side.
 */
const resolveOverlaps = (tasks) => {
  const timed = tasks.filter(t => t.startTime && t.endTime);
  const columns = [];
  const result = [];

  timed.forEach((task) => {
    const start = toMinutes(task.startTime);
    const end   = toMinutes(task.endTime);

    let placed = false;
    for (let c = 0; c < columns.length; c++) {
      const lastEnd = toMinutes(columns[c][columns[c].length - 1].endTime);
      if (start >= lastEnd) {
        columns[c].push(task);
        result.push({ task, col: c });
        placed = true;
        break;
      }
    }
    if (!placed) {
      columns.push([task]);
      result.push({ task, col: columns.length - 1 });
    }
  });

  return result.map(({ task, col }) => ({
    ...task,
    col,
    totalCols: columns.length,
  }));
};

const TimelineView = ({ date, tasks, onClose, onTaskUpdate }) => {
  const now = useCurrentTime();
  const railRef = useRef(null);
  const [selectedTask, setSelectedTask] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showSmartPlanner, setShowSmartPlanner] = useState(false);
  const [defaultTime, setDefaultTime] = useState('09:00');

  const displayDate = format(date, 'EEEE, MMMM d, yyyy');
  const isToday = format(date, 'yyyy-MM-dd') === format(now, 'yyyy-MM-dd');

  // Current time needle position
  const needleTop = useMemo(() => {
    const minutesSinceMidnight = now.getHours() * 60 + now.getMinutes();
    return (minutesSinceMidnight / 60) * HOUR_HEIGHT;
  }, [now]);

  // Scroll timeline to current time on mount
  useEffect(() => {
    if (isToday && railRef.current) {
      const scrollTarget = needleTop - 200;
      railRef.current.scrollTop = Math.max(0, scrollTarget);
    } else if (railRef.current) {
      railRef.current.scrollTop = 8 * HOUR_HEIGHT; // scroll to 8am by default
    }
  }, []);

  const resolvedTasks = useMemo(() => resolveOverlaps(tasks), [tasks]);

  const handleRailClick = (e) => {
    if (e.target !== e.currentTarget && !e.target.classList.contains('hour-row')) return;
    const rect = railRef.current.getBoundingClientRect();
    const relY = e.clientY - rect.top + railRef.current.scrollTop;
    const clickedMinutes = Math.round((relY / HOUR_HEIGHT) * 60);
    const h = Math.floor(clickedMinutes / 60).toString().padStart(2, '0');
    const m = (clickedMinutes % 60 < 30 ? '00' : '30');
    setDefaultTime(`${h}:${m}`);
    setShowAddModal(true);
  };

  return (
    <div className="timeline-overlay">
      <div className="timeline-container glass">
        {/* Header */}
        <div className="timeline-header">
          <button className="tl-back-btn" onClick={onClose}>
            <ChevronLeft size={20} /> Month View
          </button>
          <h2 className="tl-date">{displayDate}</h2>
          <div className="tl-actions">
            <button
              className="tl-smart-btn btn-secondary"
              onClick={() => setShowSmartPlanner(true)}
              style={{ marginRight: '10px' }}
            >
              Smart Planner
            </button>
            <button
              className="tl-add-btn btn-primary"
              onClick={() => { setDefaultTime('09:00'); setShowAddModal(true); }}
            >
              <Plus size={18} /> Add Task
            </button>
          </div>
        </div>

        {/* Timeline rail */}
        <div className="timeline-rail" ref={railRef} onClick={handleRailClick}>
          {/* Hour rows */}
          {Array.from({ length: TOTAL_HOURS }, (_, h) => (
            <div
              key={h}
              className="hour-row"
              style={{ height: HOUR_HEIGHT }}
            >
              <span className="hour-label">
                {h === 0 ? '12 AM' : h < 12 ? `${h} AM` : h === 12 ? '12 PM' : `${h - 12} PM`}
              </span>
              <div className="hour-line" />
            </div>
          ))}

          {/* Task blocks */}
          {resolvedTasks.map((task) => {
            const startMin = toMinutes(task.startTime);
            const endMin   = toMinutes(task.endTime);
            const duration = Math.max(endMin - startMin, 15); // min 15min height
            const topPx    = (startMin / 60) * HOUR_HEIGHT;
            const heightPx = (duration / 60) * HOUR_HEIGHT;
            const colW     = task.totalCols > 0 ? 100 / task.totalCols : 100;
            const leftPct  = colW * task.col;

            return (
              <div
                key={task._id}
                className={`task-block ${statusClass(task.status)}`}
                style={{
                  top: topPx,
                  height: Math.max(heightPx, 30),
                  left: `calc(72px + ${leftPct}%)`,
                  width: `calc(${colW}% - 8px)`,
                }}
                onClick={(e) => { e.stopPropagation(); setSelectedTask(task); }}
              >
                <div className="task-block-title">
                  {task.recurringGroupId && <Repeat size={12} style={{ marginRight: '4px', display: 'inline' }} />}
                  {task.isAutoGenerated && <span style={{ fontSize: '10px', background: 'rgba(255,255,255,0.2)', padding: '2px 4px', borderRadius: '4px', marginRight: '4px' }}>AUTO</span>}
                  {task.title}
                </div>
                <div className="task-block-time">
                  {task.startTime} – {task.endTime}
                </div>
                <div className="task-block-badge">{statusLabel(task.status)}</div>
              </div>
            );
          })}

          {/* Current time needle */}
          {isToday && (
            <div className="time-needle" style={{ top: needleTop }}>
              <div className="needle-dot" />
              <div className="needle-line" />
              <span className="needle-label">{format(now, 'HH:mm')}</span>
            </div>
          )}
        </div>

        {/* Daily summary */}
        <DailySummaryPanel tasks={tasks} />
      </div>

      {/* Edit / detail modal */}
      {selectedTask && (
        <TimeBlockModal
          task={selectedTask}
          date={date}
          onClose={() => setSelectedTask(null)}
          onSave={() => { setSelectedTask(null); onTaskUpdate(); }}
        />
      )}

      {/* Add new task modal */}
      {showAddModal && (
        <TimeBlockModal
          task={null}
          date={date}
          defaultStartTime={defaultTime}
          onClose={() => setShowAddModal(false)}
          onSave={() => { setShowAddModal(false); onTaskUpdate(); }}
        />
      )}

      {/* Smart Planner Modal */}
      {showSmartPlanner && (
        <SmartPlannerModal
          date={date}
          existingTasks={tasks}
          onClose={() => setShowSmartPlanner(false)}
          onSave={() => { setShowSmartPlanner(false); onTaskUpdate(); }}
        />
      )}
    </div>
  );
};

export default TimelineView;
