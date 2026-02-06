import { Card } from '../common';
import { formatCurrency, toHours, getShortMonthName } from '../../utils/helpers';

// Analytics dashboard for sessions
export function SessionAnalytics({ sessions, students, hourlyRate }) {
  // Calculate analytics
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
    byStudent[session.studentId].pay += parseFloat(session.pay) || calculatePay(session.duration, hourlyRate);
    
    // By month
    const month = session.date.slice(0, 7);
    if (!byMonth[month]) {
      byMonth[month] = { sessions: 0, hours: 0, pay: 0 };
    }
    byMonth[month].sessions++;
    byMonth[month].hours += toHours(session.duration);
    byMonth[month].pay += parseFloat(session.pay) || calculatePay(session.duration, hourlyRate);
  });
  
  const totalSessions = sessions.length;
  const totalHours = sessions.reduce((sum, s) => sum + toHours(s.duration), 0);
  const totalEarnings = sessions.reduce((sum, s) => sum + (parseFloat(s.pay) || calculatePay(s.duration, hourlyRate)), 0);
  const avgDuration = totalSessions > 0 
    ? sessions.reduce((sum, s) => sum + (parseInt(s.duration) || 0), 0) / totalSessions 
    : 0;

  return (
    <div className="analytics-section">
      {/* Overview Cards */}
      <div className="analytics-grid">
        <Card className="analytics-card">
          <h4>Total Sessions</h4>
          <div className="analytics-value">{totalSessions}</div>
        </Card>
        <Card className="analytics-card">
          <h4>Total Hours</h4>
          <div className="analytics-value">{totalHours.toFixed(1)}</div>
        </Card>
        <Card className="analytics-card">
          <h4>Total Earnings</h4>
          <div className="analytics-value">{formatCurrency(totalEarnings)}</div>
        </Card>
        <Card className="analytics-card">
          <h4>Avg Session</h4>
          <div className="analytics-value">{avgDuration.toFixed(0)} min</div>
        </Card>
      </div>

      {/* Tables */}
      <div className="analytics-tables">
        <Card className="analytics-table">
          <h4>By Student</h4>
          <table>
            <thead>
              <tr>
                <th>Student</th>
                <th>Sessions</th>
                <th>Hours</th>
                <th>Earnings</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(byStudent)
                .sort((a, b) => b[1].pay - a[1].pay)
                .map(([id, stats]) => (
                  <tr key={id}>
                    <td>{stats.name}</td>
                    <td>{stats.sessions}</td>
                    <td>{stats.hours.toFixed(1)}</td>
                    <td>{formatCurrency(stats.pay)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </Card>

        <Card className="analytics-table">
          <h4>By Month</h4>
          <table>
            <thead>
              <tr>
                <th>Month</th>
                <th>Sessions</th>
                <th>Hours</th>
                <th>Earnings</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(byMonth)
                .sort()
                .reverse()
                .map(([month, stats]) => {
                  const [y, mo] = month.split('-');
                  return (
                    <tr key={month}>
                      <td>{getShortMonthName(mo)} {y}</td>
                      <td>{stats.sessions}</td>
                      <td>{stats.hours.toFixed(1)}</td>
                      <td>{formatCurrency(stats.pay)}</td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </Card>
      </div>
    </div>
  );
}

function calculatePay(durationMinutes, hourlyRate) {
  return (parseInt(durationMinutes) || 0) / 60 * hourlyRate;
}
