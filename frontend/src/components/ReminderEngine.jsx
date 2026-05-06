import { useEffect, useRef } from 'react';
import { format } from 'date-fns';
import api from '../services/api';
import useCurrentTime from '../hooks/useCurrentTime';

// Plays a short chime using the Web Audio API
const playChime = () => {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(880, ctx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.5);
    gainNode.gain.setValueAtTime(0.4, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + 0.8);
  } catch (_) {
    // AudioContext not supported — silently ignore
  }
};

// Request browser notification permission once
const requestNotificationPermission = () => {
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
  }
};

const sendNotification = (title, body) => {
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(title, { body, icon: '/favicon.ico' });
  }
};

/**
 * ReminderEngine — mounts invisibly in Dashboard.
 * Every 30 seconds it:
 *   1. Fetches today's timed tasks
 *   2. Fires 5-min warning and start-time notifications
 *   3. Auto-marks tasks as "missed" or "in-progress" based on wall clock
 */
const ReminderEngine = ({ onStatusChange }) => {
  const now = useCurrentTime();
  const firedRef = useRef(new Set()); // track which alerts already fired this session

  useEffect(() => {
    requestNotificationPermission();
  }, []);

  useEffect(() => {
    const today = format(now, 'yyyy-MM-dd');
    const nowMinutes = now.getHours() * 60 + now.getMinutes();

    const processTasks = async () => {
      try {
        const { data: tasks } = await api.get(`/tasks/day/${today}`);
        const timedTasks = tasks.filter(t => t.startTime && t.endTime);

        for (const task of timedTasks) {
          const [sh, sm] = task.startTime.split(':').map(Number);
          const [eh, em] = task.endTime.split(':').map(Number);
          const startMinutes = sh * 60 + sm;
          const endMinutes   = eh * 60 + em;

          const key5min  = `${task._id}-5min`;
          const keyStart = `${task._id}-start`;

          // 5-minute warning
          const minsUntilStart = startMinutes - nowMinutes;
          if (minsUntilStart >= 0 && minsUntilStart <= 5 && !firedRef.current.has(key5min)) {
            firedRef.current.add(key5min);
            sendNotification(
              `⏰ Starting soon: ${task.title}`,
              `Starts at ${task.startTime} — get ready!`
            );
          }

          // At start time
          if (minsUntilStart <= 0 && minsUntilStart > -2 && !firedRef.current.has(keyStart)) {
            firedRef.current.add(keyStart);
            playChime();
            sendNotification(
              `🚀 Task started: ${task.title}`,
              `Your scheduled task is starting now!`
            );
          }

          // Auto-status: in-progress
          if (
            nowMinutes >= startMinutes &&
            nowMinutes <= endMinutes &&
            task.status === 'incomplete'
          ) {
            await api.patch(`/tasks/${task._id}/status`, { status: 'in-progress' });
            if (onStatusChange) onStatusChange();
          }

          // Auto-status: missed
          if (nowMinutes > endMinutes && !['completed', 'missed'].includes(task.status)) {
            await api.patch(`/tasks/${task._id}/status`, { status: 'missed' });
            if (onStatusChange) onStatusChange();
          }
        }
      } catch (_) {
        // Swallow errors — reminder engine should never crash the app
      }
    };

    processTasks();
  }, [now]);

  return null; // Renders nothing
};

export default ReminderEngine;
