// Date formatting utilities - All DD/MM/YYYY for UK

export function formatDateUK(dateString) {
  if (!dateString) return 'Not set';
  const [year, month, day] = dateString.split('-');
  return `${day}/${month}/${year}`;
}

export function formatDateTimeUK(date) {
  if (!date) return '';
  const d = new Date(date);
  return `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`;
}

export function formatTime(timeStr) {
  if (!timeStr) return '';
  return timeStr.slice(0, 5);
}

export function formatDuration(minutes) {
  if (!minutes) return '0m';
  if (minutes < 60) return `${minutes}m`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

export function formatCurrency(amount, currency = '£') {
  return `${currency}${parseFloat(amount).toFixed(2)}`;
}

export function getMonthName(monthNum) {
  const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  return months[parseInt(monthNum) - 1] || '';
}

export function getShortMonthName(monthNum) {
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return months[parseInt(monthNum) - 1] || '';
}

export function getDayName(dayNum) {
  const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  return days[parseInt(dayNum)] || '';
}

// Get today's date as YYYY-MM-DD
export function getToday() {
  return new Date().toISOString().split('T')[0];
}

// Calculate duration in hours from minutes
export function toHours(minutes) {
  return (parseInt(minutes) || 0) / 60;
}

// Calculate pay from duration and rate
export function calculatePay(durationMinutes, hourlyRate = 20) {
  return (parseInt(durationMinutes) || 0) / 60 * hourlyRate;
}

// Sort students alphabetically
export function sortStudentsAlphabetically(students) {
  return [...students].sort((a, b) => a.name.localeCompare(b.name));
}

// Group sessions by date+time+classId
export function groupSessions(sessions) {
  const groups = {};
  
  sessions.forEach(session => {
    const key = session.classId 
      ? `${session.date}-${session.time}-${session.classId}`
      : session.id;
    
    if (!groups[key]) {
      groups[key] = {
        id: key,
        isGroup: !!session.classId,
        date: session.date,
        time: session.time,
        duration: session.duration,
        classId: session.classId,
        sessions: [],
        totalPay: 0,
        allPaid: true,
        anyPaid: false
      };
    }
    
    groups[key].sessions.push(session);
    groups[key].totalPay += parseFloat(session.pay) || calculatePay(session.duration);
    if (session.paid) groups[key].anyPaid = true;
    else groups[key].allPaid = false;
  });
  
  return Object.values(groups);
}

// Filter sessions by month
export function filterSessionsByMonth(sessions, monthStr) {
  return sessions.filter(s => s.date.startsWith(monthStr));
}

// Filter sessions by date range
export function filterSessionsByDateRange(sessions, from, to) {
  return sessions.filter(s => s.date >= from && s.date <= to);
}

// Calculate analytics from sessions
export function calculateAnalytics(sessions) {
  const byStudent = {};
  const byMonth = {};
  
  sessions.forEach(session => {
    // By student
    if (!byStudent[session.studentId]) {
      byStudent[session.studentId] = {
        name: session.studentName,
        sessions: 0,
        hours: 0,
        pay: 0
      };
    }
    byStudent[session.studentId].sessions++;
    byStudent[session.studentId].hours += toHours(session.duration);
    byStudent[session.studentId].pay += parseFloat(session.pay) || calculatePay(session.duration);
    
    // By month
    const month = session.date.slice(0, 7);
    if (!byMonth[month]) {
      byMonth[month] = { sessions: 0, hours: 0, pay: 0 };
    }
    byMonth[month].sessions++;
    byMonth[month].hours += toHours(session.duration);
    byMonth[month].pay += parseFloat(session.pay) || calculatePay(session.duration);
  });
  
  return { byStudent, byMonth };
}
