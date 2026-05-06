import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { X, Plus, Repeat } from 'lucide-react';
import api from '../services/api';
import './Modal.css';

const STATUS_BADGE = {
  completed:     { label: 'Done',        bg: '#10b981' },
  missed:        { label: 'Missed',      bg: '#ef4444' },
  'in-progress': { label: 'In Progress', bg: '#f59e0b' },
  incomplete:    { label: 'Upcoming',    bg: '#6366f1' },
};

const DayViewModal = ({ date, onClose, onTaskUpdate }) => {
  const [tasks, setTasks]               = useState([]);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [loading, setLoading]           = useState(false);
  const [error, setError]               = useState('');
  const formattedDate = format(date, 'yyyy-MM-dd');
  const displayDate   = format(date, 'EEEE, MMMM d, yyyy');

  const fetchDayTasks = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/tasks/day/${formattedDate}`);
      // Sort by startTime, tasks without time go last
      data.sort((a, b) => {
        if (!a.startTime && !b.startTime) return 0;
        if (!a.startTime) return 1;
        if (!b.startTime) return -1;
        return a.startTime.localeCompare(b.startTime);
      });
      setTasks(data);
    } catch (err) {
      console.error('Failed to fetch day tasks', err);
      setError('Failed to fetch tasks. Make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchDayTasks(); }, [formattedDate]);

  const addTask = async (e) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    setError('');
    try {
      const { data } = await api.post('/tasks', { title: newTaskTitle, date: formattedDate });
      setTasks(prev => [...prev, data]);
      setNewTaskTitle('');
      onTaskUpdate();
    } catch (err) {
      console.error('Failed to add task', err);
      setError('Failed to add task. Is the server running?');
    }
  };

  const updateTaskStatus = async (taskId, currentStatus) => {
    setError('');
    try {
      const newStatus = currentStatus === 'completed' ? 'incomplete' : 'completed';
      const { data } = await api.put(`/tasks/${taskId}`, { status: newStatus });
      setTasks(prev => prev.map(t => t._id === taskId ? data : t));
      onTaskUpdate();
    } catch (err) {
      console.error('Failed to update task', err);
      setError('Failed to update task.');
    }
  };

  const deleteTask = async (taskId) => {
    setError('');
    try {
      await api.delete(`/tasks/${taskId}`);
      setTasks(prev => prev.filter(t => t._id !== taskId));
      onTaskUpdate();
    } catch (err) {
      console.error('Failed to delete task', err);
      setError('Failed to delete task.');
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content glass">
        <header className="modal-header">
          <h3>{displayDate}</h3>
          <button className="close-btn" onClick={onClose}><X size={24} /></button>
        </header>

        <div className="modal-body">
          {error && (
            <div style={{ color: 'var(--danger-color)', marginBottom: '1rem', padding: '0.5rem', background: 'rgba(239,68,68,0.1)', borderRadius: '0.375rem', fontSize: '0.85rem' }}>
              {error}
            </div>
          )}

          <form onSubmit={addTask} className="add-task-form">
            <input
              type="text"
              className="input-field"
              placeholder="Add a quick task (no time block)…"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              autoFocus
            />
            <button type="submit" className="btn-primary add-btn">
              <Plus size={20} />
            </button>
          </form>

          <div className="tasks-list">
            {loading ? (
              <div className="loading-text">Loading tasks…</div>
            ) : tasks.length === 0 ? (
              <div className="empty-state">
                No tasks yet — switch to <strong>Timeline</strong> view to add timed blocks!
              </div>
            ) : (
              tasks.map(task => {
                const badge = STATUS_BADGE[task.status] ?? STATUS_BADGE.incomplete;
                return (
                  <div key={task._id} className={`task-item ${task.status === 'completed' ? 'completed' : ''}`}>
                    {task.startTime && (
                      <span className="task-time-chip" style={{ background: badge.bg }}>
                        {task.startTime}–{task.endTime}
                      </span>
                    )}
                    <span className="task-title">
                      {task.recurringGroupId && <Repeat size={14} style={{ marginRight: '4px', verticalAlign: 'text-bottom' }} />}
                      {task.title}
                    </span>
                    <span className="task-status-pill" style={{ background: badge.bg }}>
                      {badge.label}
                    </span>
                    <button className="task-toggle" onClick={() => updateTaskStatus(task._id, task.status)} title="Toggle status">
                      {task.status === 'completed' ? '✓' : '○'}
                    </button>
                    <button className="task-delete" onClick={() => deleteTask(task._id)} title="Delete">✕</button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DayViewModal;
