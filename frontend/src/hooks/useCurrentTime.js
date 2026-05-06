import { useState, useEffect } from 'react';

/**
 * Returns the current Date, updated every 30 seconds.
 * Consumed by TimelineView (needle) and ReminderEngine (status polling).
 */
const useCurrentTime = () => {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(interval);
  }, []);

  return now;
};

export default useCurrentTime;
