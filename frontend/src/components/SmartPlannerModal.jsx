import React, { useState } from 'react';
import { format } from 'date-fns';
import { X, Plus, Trash2, Cpu } from 'lucide-react';
import api from '../services/api';
import './Modal.css'; // Reusing general modal styles
import './SmartPlannerModal.css';

const SmartPlannerModal = ({ date, existingTasks, onClose, onSave }) => {
  const [preferences, setPreferences] = useState({
    workStart: '09:00',
    workEnd: '18:00',
  });

  const [goals, setGoals] = useState([
    { id: 1, title: 'Study Session', durationHours: 2, priority: 'High' }
  ]);

  const [generatedTasks, setGeneratedTasks] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const displayDate = format(date, 'yyyy-MM-dd');

  const addGoal = () => {
    setGoals([
      ...goals,
      { id: Date.now(), title: '', durationHours: 1, priority: 'Medium' }
    ]);
  };

  const updateGoal = (id, field, value) => {
    setGoals(goals.map(g => g.id === id ? { ...g, [field]: value } : g));
  };

  const removeGoal = (id) => {
    setGoals(goals.filter(g => g.id !== id));
  };

  const handleGenerate = async () => {
    setIsLoading(true);
    setError(null);
    try {
      // Pass existing tasks on this date as fixed tasks
      const fixedTasks = existingTasks.filter(t => t.startTime && t.endTime);
      
      const { data } = await api.post('/schedule/generate', {
        date: displayDate,
        goals,
        fixedTasks,
        preferences
      });
      setGeneratedTasks(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate schedule');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAccept = async () => {
    if (!generatedTasks || generatedTasks.length === 0) return;
    
    setIsLoading(true);
    setError(null);
    try {
      await api.post('/schedule/save', { tasks: generatedTasks });
      onSave(); // Refresh timeline
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save schedule');
      setIsLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content smart-planner-modal glass">
        <button className="modal-close" onClick={onClose}>
          <X size={20} />
        </button>
        <h2 className="modal-title">
          <Cpu size={24} style={{ display: 'inline', marginRight: '8px' }} />
          Smart Daily Planner
        </h2>
        <p className="sp-subtitle">Auto-generate an optimized schedule for {format(date, 'MMMM d, yyyy')}</p>

        {error && <div className="error-message">{error}</div>}

        <div className="sp-layout">
          {/* LEFT: Configuration */}
          <div className="sp-config">
            <div className="sp-section">
              <h3>Available Hours</h3>
              <div className="sp-time-inputs">
                <div className="form-group">
                  <label>Start Time</label>
                  <input
                    type="time"
                    value={preferences.workStart}
                    onChange={(e) => setPreferences({ ...preferences, workStart: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>End Time</label>
                  <input
                    type="time"
                    value={preferences.workEnd}
                    onChange={(e) => setPreferences({ ...preferences, workEnd: e.target.value })}
                  />
                </div>
              </div>
            </div>

            <div className="sp-section">
              <h3>Goals to Achieve</h3>
              <div className="sp-goals-list">
                {goals.map((goal) => (
                  <div key={goal.id} className="sp-goal-item">
                    <input
                      type="text"
                      placeholder="e.g. Mathematics Chapter 5"
                      value={goal.title}
                      onChange={(e) => updateGoal(goal.id, 'title', e.target.value)}
                      className="sp-goal-title"
                    />
                    <input
                      type="number"
                      min="0.5"
                      step="0.5"
                      value={goal.durationHours}
                      onChange={(e) => updateGoal(goal.id, 'durationHours', Number(e.target.value))}
                      className="sp-goal-duration"
                      title="Duration (Hours)"
                    />
                    <select
                      value={goal.priority}
                      onChange={(e) => updateGoal(goal.id, 'priority', e.target.value)}
                      className="sp-goal-priority"
                    >
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                    <button className="sp-remove-goal" onClick={() => removeGoal(goal.id)}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
              <button className="sp-add-goal" onClick={addGoal}>
                <Plus size={16} /> Add Goal
              </button>
            </div>

            <button 
              className="btn-primary sp-generate-btn" 
              onClick={handleGenerate}
              disabled={isLoading || goals.length === 0}
            >
              {isLoading && !generatedTasks ? 'Generating...' : 'Generate Plan'}
            </button>
          </div>

          {/* RIGHT: Preview */}
          <div className="sp-preview">
            <h3>Preview Schedule</h3>
            {generatedTasks ? (
              generatedTasks.length > 0 ? (
                <div className="sp-preview-list">
                  {generatedTasks.map((task, idx) => (
                    <div key={idx} className={`sp-preview-item priority-${task.priority.toLowerCase()}`}>
                      <div className="sp-preview-time">
                        {task.startTime} - {task.endTime}
                      </div>
                      <div className="sp-preview-title">{task.title}</div>
                      <div className="sp-preview-badge">{task.priority}</div>
                    </div>
                  ))}
                  <button 
                    className="btn-success sp-accept-btn" 
                    onClick={handleAccept}
                    disabled={isLoading}
                  >
                    {isLoading ? 'Saving...' : 'Accept & Save Schedule'}
                  </button>
                </div>
              ) : (
                <div className="sp-empty-preview">
                  No time slots available to fit your goals.
                </div>
              )
            ) : (
              <div className="sp-empty-preview">
                Configure your goals and click "Generate Plan" to see suggestions.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SmartPlannerModal;
