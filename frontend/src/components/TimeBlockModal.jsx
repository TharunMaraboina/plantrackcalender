import React, { useState } from 'react';
import { format } from 'date-fns';
import { X, Clock, Trash2, AlarmClock } from 'lucide-react';
import api from '../services/api';
import './TimeBlockModal.css';

const STATUS_COLORS = {
  completed: '#10b981',
  missed: '#ef4444',
  'in-progress': '#f59e0b',
  incomplete: '#6366f1',
};

const TimeBlockModal = ({ task, date, defaultStartTime = '09:00', onClose, onSave }) => {
  const isEdit = !!task;
  const formattedDate = format(date, 'yyyy-MM-dd');

  const [title, setTitle]         = useState(task?.title ?? '');
  const [startTime, setStartTime] = useState(task?.startTime ?? defaultStartTime);
  const [endTime, setEndTime]     = useState(task?.endTime ?? addHour(defaultStartTime));
  const [category, setCategory]   = useState(task?.category ?? 'Work');
  const [customCategory, setCustomCategory] = useState('');
  const [repeatType, setRepeatType] = useState('none');
  const [repeatCount, setRepeatCount] = useState(7);
  const [repeatDays, setRepeatDays] = useState([]);
  const [applyFuture, setApplyFuture] = useState(false);
  const [saving, setSaving]       = useState(false);
  const [error, setError]         = useState('');

  function addHour(timeStr) {
    const [h, m] = timeStr.split(':').map(Number);
    const nh = (h + 1) % 24;
    return `${nh.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
  }

  const handleSave = async (e) => {
    e.preventDefault();
    if (!title.trim()) return setError('Please enter a task title.');
    if (startTime >= endTime) return setError('End time must be after start time.');
    setSaving(true);
    setError('');
    try {
      const finalCategory = category === 'Custom' ? customCategory || 'Custom' : category;

      if (isEdit) {
        await api.put(`/tasks/${task._id}`, { title, startTime, endTime, category: finalCategory, updateFuture: applyFuture });
      } else {
        await api.post('/tasks', { title, date: formattedDate, startTime, endTime, category: finalCategory, repeatType, repeatCount, repeatDays });
      }
      onSave();
    } catch (err) {
      setError('Failed to save task. Check your connection.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    const msg = applyFuture 
      ? `Delete "${task.title}" and ALL FUTURE occurrences?` 
      : `Delete "${task.title}"?`;
    if (!window.confirm(msg)) return;
    try {
      await api.delete(`/tasks/${task._id}?deleteFuture=${applyFuture}`);
      onSave();
    } catch {
      setError('Failed to delete task.');
    }
  };

  const handleComplete = async () => {
    try {
      const newStatus = task.status === 'completed' ? 'incomplete' : 'completed';
      await api.patch(`/tasks/${task._id}/status`, { status: newStatus });
      onSave();
    } catch {
      setError('Failed to update status.');
    }
  };

  const handleSnooze = async () => {
    try {
      const [h, m] = startTime.split(':').map(Number);
      const snoozeMin = h * 60 + m + 10;
      const nh = Math.floor(snoozeMin / 60) % 24;
      const nm = snoozeMin % 60;
      const newStart = `${nh.toString().padStart(2, '0')}:${nm.toString().padStart(2, '0')}`;
      const newEnd   = addHour(newStart);
      await api.put(`/tasks/${task._id}`, { startTime: newStart, endTime: newEnd, status: 'incomplete', snoozedUntil: newStart });
      onSave();
    } catch {
      setError('Failed to snooze task.');
    }
  };

  return (
    <div className="tbm-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="tbm-card glass">
        {/* Header */}
        <div className="tbm-header">
          <div className="tbm-header-left">
            <Clock size={18} />
            <h3>{isEdit ? 'Edit Task' : 'New Time-Blocked Task'}</h3>
            {isEdit && (
              <span
                className="tbm-status-badge"
                style={{ background: STATUS_COLORS[task.status] ?? '#6366f1' }}
              >
                {task.status}
              </span>
            )}
          </div>
          <button className="close-btn" onClick={onClose}><X size={22} /></button>
        </div>

        {/* Form */}
        <form className="tbm-form" onSubmit={handleSave}>
          {error && <div className="tbm-error">{error}</div>}

          <label className="tbm-label">Task Title</label>
          <input
            className="input-field"
            type="text"
            placeholder="What needs to be done?"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            autoFocus
          />

          <div className="tbm-time-row">
            <div className="tbm-time-group">
              <label className="tbm-label">Start Time</label>
              <input
                className="input-field"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </div>
            <div className="tbm-time-group">
              <label className="tbm-label">End Time</label>
              <input
                className="input-field"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>
          </div>

          <div className="tbm-category-section" style={{ marginTop: '1rem' }}>
            <label className="tbm-label">Category</label>
            <select
              className="input-field"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="Work">Work</option>
              <option value="Study">Study</option>
              <option value="Workout">Workout</option>
              <option value="Sleep">Sleep</option>
              <option value="Entertainment">Entertainment</option>
              <option value="Custom">Custom...</option>
            </select>
            {category === 'Custom' && (
              <input
                className="input-field"
                type="text"
                placeholder="Enter custom category"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                style={{ marginTop: '0.5rem' }}
                autoFocus
              />
            )}
          </div>

          {!isEdit && (
            <div className="tbm-repeat-section" style={{ marginTop: '1rem' }}>
              <label className="tbm-label">Repeat</label>
              <select className="input-field" value={repeatType} onChange={(e) => setRepeatType(e.target.value)}>
                <option value="none">No Repeat</option>
                <option value="daily">Daily</option>
                <option value="custom_days">Specific Days</option>
              </select>
              
              {repeatType !== 'none' && (
                <div className="tbm-repeat-options">
                  <div className="tbm-time-group" style={{ marginTop: '0.5rem' }}>
                    <label className="tbm-label">For how many occurrences?</label>
                    <input 
                      className="input-field" 
                      type="number" 
                      min="1" max="365" 
                      value={repeatCount} 
                      onChange={(e) => setRepeatCount(e.target.value)} 
                    />
                  </div>
                  
                  {repeatType === 'custom_days' && (
                    <div className="tbm-days-selector" style={{ marginTop: '0.5rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, i) => (
                        <label key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', fontSize: '0.8rem', color: 'var(--text-color)' }}>
                          <input 
                            type="checkbox" 
                            checked={repeatDays.includes(i)}
                            onChange={(e) => {
                              if (e.target.checked) setRepeatDays([...repeatDays, i]);
                              else setRepeatDays(repeatDays.filter(day => day !== i));
                            }}
                          />
                          {d}
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {isEdit && task.recurringGroupId && (
            <div className="tbm-future-checkbox" style={{ marginTop: '1rem', marginBottom: '0.5rem', padding: '0.5rem', background: 'var(--bg-color)', borderRadius: '6px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.9rem', color: 'var(--text-color)' }}>
                <input 
                  type="checkbox" 
                  checked={applyFuture} 
                  onChange={(e) => setApplyFuture(e.target.checked)} 
                />
                Apply changes/deletion to all future occurrences
              </label>
            </div>
          )}

          <div className="tbm-actions" style={{ marginTop: '1.5rem' }}>
            <button type="submit" className="btn-primary tbm-save-btn" disabled={saving}>
              {saving ? 'Saving…' : isEdit ? 'Update Task' : 'Add Task'}
            </button>
            {isEdit && (
              <>
                <button
                  type="button"
                  className={`tbm-toggle-btn ${task.status === 'completed' ? 'btn-undo' : 'btn-complete'}`}
                  onClick={handleComplete}
                >
                  {task.status === 'completed' ? 'Mark Incomplete' : '✓ Mark Complete'}
                </button>
                <button type="button" className="tbm-snooze-btn" onClick={handleSnooze} title="Snooze 10 minutes">
                  <AlarmClock size={16} /> +10 min
                </button>
                <button type="button" className="tbm-delete-btn" onClick={handleDelete} title="Delete">
                  <Trash2 size={16} />
                </button>
              </>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

export default TimeBlockModal;
