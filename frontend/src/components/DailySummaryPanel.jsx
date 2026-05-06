import React, { useMemo } from 'react';
import './DailySummaryPanel.css';

const DailySummaryPanel = ({ tasks }) => {
  const stats = useMemo(() => {
    const timed = tasks.filter(t => t.startTime && t.endTime);
    const completed  = timed.filter(t => t.status === 'completed').length;
    const missed     = timed.filter(t => t.status === 'missed').length;
    const inProgress = timed.filter(t => t.status === 'in-progress').length;
    const upcoming   = timed.filter(t => t.status === 'incomplete').length;
    const total      = timed.length;
    const score      = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { completed, missed, inProgress, upcoming, total, score };
  }, [tasks]);

  if (stats.total === 0) return null;

  const getScoreColor = (score) => {
    if (score >= 80) return 'var(--success-color)';
    if (score >= 50) return 'var(--warning-color)';
    return 'var(--danger-color)';
  };

  return (
    <div className="dsp-container glass">
      <h4 className="dsp-title">📊 Daily Summary</h4>
      <div className="dsp-stats">
        <div className="dsp-stat dsp-completed">
          <span className="dsp-count">{stats.completed}</span>
          <span className="dsp-label">Completed</span>
        </div>
        <div className="dsp-stat dsp-inprogress">
          <span className="dsp-count">{stats.inProgress}</span>
          <span className="dsp-label">In Progress</span>
        </div>
        <div className="dsp-stat dsp-missed">
          <span className="dsp-count">{stats.missed}</span>
          <span className="dsp-label">Missed</span>
        </div>
        <div className="dsp-stat dsp-upcoming">
          <span className="dsp-count">{stats.upcoming}</span>
          <span className="dsp-label">Upcoming</span>
        </div>
      </div>

      {/* Productivity score */}
      <div className="dsp-score-row">
        <span className="dsp-score-label">Productivity Score</span>
        <span className="dsp-score-value" style={{ color: getScoreColor(stats.score) }}>
          {stats.score}%
        </span>
      </div>
      <div className="dsp-progress-bar">
        <div
          className="dsp-progress-fill"
          style={{
            width: `${stats.score}%`,
            background: getScoreColor(stats.score),
          }}
        />
      </div>
      <p className="dsp-hint">
        {stats.score === 100
          ? '🎉 Perfect day! All tasks completed.'
          : stats.score >= 80
          ? '🔥 Great work! Keep it up.'
          : stats.score >= 50
          ? '👍 Good progress. Push for more!'
          : '💪 Stay focused — you can do this!'}
      </p>
    </div>
  );
};

export default DailySummaryPanel;
