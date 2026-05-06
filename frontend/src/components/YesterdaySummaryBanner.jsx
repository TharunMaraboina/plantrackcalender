import React, { useState, useEffect } from 'react';
import { format, subDays } from 'date-fns';
import { BarChart2, X } from 'lucide-react';
import api from '../services/api';
import './YesterdaySummaryBanner.css';

const CATEGORY_COLORS = {
  Work: '#3b82f6',          // Blue
  Study: '#8b5cf6',         // Purple
  Workout: '#ef4444',       // Red
  Sleep: '#6366f1',         // Indigo
  Entertainment: '#10b981', // Emerald
  Custom: '#f59e0b',        // Amber
};

const YesterdaySummaryBanner = () => {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const yesterday = subDays(new Date(), 1);
        const dateStr = format(yesterday, 'yyyy-MM-dd');
        
        const { data } = await api.get(`/analytics/daily-summary?date=${dateStr}`);
        setSummary(data);
      } catch (error) {
        console.error('Failed to fetch daily summary', error);
      } finally {
        setLoading(false);
      }
    };

    fetchSummary();
  }, []);

  if (loading || !visible || !summary || summary.totalHours === 0) {
    return null; // Don't show if loading, dismissed, or no data
  }

  const { totalHours, categories } = summary;

  return (
    <div className="ys-banner glass">
      <button className="ys-close-btn" onClick={() => setVisible(false)} title="Dismiss">
        <X size={16} />
      </button>
      
      <div className="ys-header">
        <div className="ys-icon-wrap">
          <BarChart2 size={20} />
        </div>
        <div className="ys-title-area">
          <h3 className="ys-title">Yesterday you spent {totalHours}h on tracked activities</h3>
          <p className="ys-subtitle">Time investment breakdown for completed tasks</p>
        </div>
      </div>

      <div className="ys-content">
        <div className="ys-progress-bar-container">
          {Object.entries(categories).map(([category, hours]) => {
            const percentage = (hours / totalHours) * 100;
            const color = CATEGORY_COLORS[category] || CATEGORY_COLORS.Custom;
            
            return (
              <div 
                key={category}
                className="ys-progress-segment"
                style={{ width: `${percentage}%`, backgroundColor: color }}
                title={`${category}: ${hours}h (${Math.round(percentage)}%)`}
              />
            );
          })}
        </div>
        
        <div className="ys-legend">
          {Object.entries(categories).map(([category, hours]) => {
            const color = CATEGORY_COLORS[category] || CATEGORY_COLORS.Custom;
            return (
              <div key={category} className="ys-legend-item">
                <div className="ys-legend-dot" style={{ backgroundColor: color }} />
                <span className="ys-legend-label">{category}</span>
                <span className="ys-legend-value">{hours}h</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default YesterdaySummaryBanner;
