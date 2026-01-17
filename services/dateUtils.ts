
import { DateTime } from 'luxon';

// Default system timezone if no office is selected
export const SYSTEM_TIMEZONE = 'local'; // Uses browser's timezone

// 1. Create Operation: Form Input (Wall Time) + Zone -> UTC
export const toUTC = (dateStr: string, timeStr: string, zone: string = SYSTEM_TIMEZONE): string => {
  // Combine date and time, interpret in the specific zone, then convert to UTC
  return DateTime.fromISO(`${dateStr}T${timeStr}`, { zone }).toUTC().toISO() || '';
};

// 2. Read Operation: UTC -> Wall Time for Display
export const toWallTime = (isoString: string, zone: string = SYSTEM_TIMEZONE) => {
  const dt = DateTime.fromISO(isoString).setZone(zone);
  return {
    date: dt.toISODate(), // YYYY-MM-DD
    time: dt.toFormat('HH:mm'), // HH:MM (24h)
    displayTime: dt.toLocaleString(DateTime.TIME_SIMPLE), // 9:00 AM
    displayDate: dt.toLocaleString(DateTime.DATE_SHORT), // 10/25/2023
    minutesFromMidnight: dt.hour * 60 + dt.minute,
    dayOfWeek: dt.weekday === 7 ? 0 : dt.weekday, // Normalize Luxon (1-7) to JS (0-6) where 0 is Sun
    obj: dt
  };
};

// 3. Billing Operation: Get the "Date of Service" in the location's timezone
export const getServiceDate = (isoString: string, zone: string = SYSTEM_TIMEZONE): string => {
  return DateTime.fromISO(isoString).setZone(zone).toISODate() || ''; 
};

// 4. Recurrence: Generate a series of UTC timestamps respecting Wall Time
export const generateRecurringSessions = (
  startISO: string, 
  zone: string, 
  count: number,
  frequency: 'DAILY' | 'WEEKLY',
  daysOfWeek: number[] = [] // 0=Sun, 1=Mon...
): string[] => {
  const startDt = DateTime.fromISO(startISO).setZone(zone);
  const results: string[] = [];
  
  let current = startDt;
  let generated = 0;
  let safety = 0;

  // For weekly recurrence, we might not start on a matching day, 
  // but usually the UI enforces start date matches pattern. 
  // We'll increment daily and check match.

  while (generated < count && safety < 365) {
    let isMatch = false;

    if (frequency === 'DAILY') {
        isMatch = true;
    } else if (frequency === 'WEEKLY') {
        // Luxon weekday: 1=Mon...7=Sun. JS: 0=Sun...6=Sat.
        const currentJsDay = current.weekday === 7 ? 0 : current.weekday;
        
        // If specific days selected, match them. Else match start day.
        if (daysOfWeek.length > 0) {
            isMatch = daysOfWeek.includes(currentJsDay);
        } else {
            const startJsDay = startDt.weekday === 7 ? 0 : startDt.weekday;
            isMatch = currentJsDay === startJsDay;
        }
    }

    if (isMatch) {
        // Important: .toUTC() converts the exact moment. 
        // Since we are iterating 'current' in the Target Zone, 
        // DST shifts are automatically handled (9am stays 9am).
        results.push(current.toUTC().toISO() || '');
        generated++;
    }

    // Advance 1 day in the Target Zone
    current = current.plus({ days: 1 });
    
    // Safety break
    safety++;
  }

  return results;
};
