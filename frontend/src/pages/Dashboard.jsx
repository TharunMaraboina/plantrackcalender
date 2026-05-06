import React, { useState, useEffect, useCallback } from 'react';
import { format, addMonths, subMonths } from 'date-fns';
import { ChevronLeft, ChevronRight, LayoutList, Clock } from 'lucide-react';
import api from '../services/api';
import CalendarGrid from '../components/CalendarGrid';
import DayViewModal from '../components/DayViewModal';
import TimelineView from '../components/TimelineView';
import ReminderEngine from '../components/ReminderEngine';
import YesterdaySummaryBanner from '../components/YesterdaySummaryBanner';
import './Dashboard.css';

const Dashboard = () => {
  const [currentDate, setCurrentDate]       = useState(new Date());
  const [selectedDate, setSelectedDate]     = useState(null);
  const [tasks, setTasks]                   = useState([]);
  const [dayTasks, setDayTasks]             = useState([]);
  const [viewMode, setViewMode]             = useState('modal'); // 'modal' | 'timeline'
  const [isModalOpen, setIsModalOpen]       = useState(false);
  const [isTimelineOpen, setIsTimelineOpen] = useState(false);
  const [loading, setLoading]               = useState(false);

  const fetchMonthTasks = useCallback(async (date) => {
    setLoading(true);
    try {
      const yearMonth = format(date, 'yyyy-MM');
      const { data } = await api.get(`/tasks/calendar/${yearMonth}`);
      setTasks(data);
    } catch (error) {
      console.error('Failed to fetch tasks', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchDayTasks = useCallback(async (date) => {
    try {
      const dateStr = format(date, 'yyyy-MM-dd');
      const { data } = await api.get(`/tasks/day/${dateStr}`);
      setDayTasks(data);
    } catch (error) {
      console.error('Failed to fetch day tasks', error);
    }
  }, []);

  useEffect(() => {
    fetchMonthTasks(currentDate);
  }, [currentDate, fetchMonthTasks]);

  const nextMonth = () => setCurrentDate(addMonths(currentDate, 1));
  const prevMonth = () => setCurrentDate(subMonths(currentDate, 1));

  const onDateClick = async (day) => {
    setSelectedDate(day);
    if (viewMode === 'timeline') {
      await fetchDayTasks(day);
      setIsTimelineOpen(true);
    } else {
      setIsModalOpen(true);
    }
  };

  const handleTaskUpdate = () => {
    fetchMonthTasks(currentDate);
    if (selectedDate) fetchDayTasks(selectedDate);
  };

  return (
    <div className="dashboard-container">
      {/* Reminder engine — runs in background, renders nothing */}
      <ReminderEngine onStatusChange={handleTaskUpdate} />

      <YesterdaySummaryBanner />

      <header className="dashboard-header">
        <div className="month-navigation">
          <button onClick={prevMonth} className="nav-btn glass">
            <ChevronLeft size={24} />
          </button>
          <h2>{format(currentDate, 'MMMM yyyy')}</h2>
          <button onClick={nextMonth} className="nav-btn glass">
            <ChevronRight size={24} />
          </button>
        </div>

        <div className="view-toggle glass">
          <button
            className={`view-toggle-btn ${viewMode === 'modal' ? 'active' : ''}`}
            onClick={() => setViewMode('modal')}
            title="List View"
          >
            <LayoutList size={18} /> List
          </button>
          <button
            className={`view-toggle-btn ${viewMode === 'timeline' ? 'active' : ''}`}
            onClick={() => setViewMode('timeline')}
            title="Timeline View"
          >
            <Clock size={18} /> Timeline
          </button>
        </div>

        <div className="stats-summary glass">
          <div className="stat-item">
            <span className="stat-indicator green"></span> Completed
          </div>
          <div className="stat-item">
            <span className="stat-indicator yellow"></span> In Progress
          </div>
          <div className="stat-item">
            <span className="stat-indicator red"></span> Missed
          </div>
          <div className="stat-item">
            <span className="stat-indicator blue"></span> Upcoming
          </div>
        </div>
      </header>

      <main className="calendar-wrapper glass">
        {loading ? (
          <div className="loading-spinner">Loading calendar...</div>
        ) : (
          <CalendarGrid
            currentDate={currentDate}
            tasks={tasks}
            onDateClick={onDateClick}
          />
        )}
      </main>

      {/* List / modal view */}
      {isModalOpen && selectedDate && (
        <DayViewModal
          date={selectedDate}
          onClose={() => setIsModalOpen(false)}
          onTaskUpdate={handleTaskUpdate}
        />
      )}

      {/* Timeline view */}
      {isTimelineOpen && selectedDate && (
        <TimelineView
          date={selectedDate}
          tasks={dayTasks}
          onClose={() => setIsTimelineOpen(false)}
          onTaskUpdate={handleTaskUpdate}
        />
      )}
    </div>
  );
};

export default Dashboard;
