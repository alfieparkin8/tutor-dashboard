import { useState } from 'react';
import GoogleClassroomImport from './GoogleClassroomImport';

function formatDate(dateString) {
  if (!dateString) return 'Not set';
  if (!dateString) return 'Not set';
  const [year, month, day] = dateString.split('-');
  return `${day}/${month}/${year}`;
}

function Progress({ data, updateData }) {
  const [timeRange, setTimeRange] = useState('month');
  const [showEmailTemplate, setShowEmailTemplate] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);

  const stats = {
    totalSessions: data.sessions.length,
    totalHours: data.sessions.reduce((sum, s) => sum + (parseInt(s.duration) || 0), 0) / 60,
    homeworkAssigned: data.homework.length,
    homeworkCompletionRate: data.homework.length > 0 
      ? Math.round((data.homework.filter(h => h.status === 'marked').length / data.homework.length) * 100)
      : 0,
    activeStudents: data.students.filter(s => s.status === 'active').length
  };

  // Calculate total pay across all sessions
  const totalPay = data.sessions.reduce((sum, s) => sum + ((parseInt(s.duration) || 0) / 60 * 20), 0);

  // Homework stats by subject
  const homeworkBySubject = {};
  data.homework.forEach(h => {
    const student = data.students.find(s => s.id === h.studentId);
    const subjects = student?.subjects || ['Unknown'];
    subjects.forEach(subject => {
      if (!homeworkBySubject[subject]) {
        homeworkBySubject[subject] = { assigned: 0, completed: 0, pending: 0 };
      }
      homeworkBySubject[subject].assigned++;
      if (h.status === 'marked') homeworkBySubject[subject].completed++;
      else if (h.status === 'pending') homeworkBySubject[subject].pending++;
    });
  });

  const sessionsByMonth = data.sessions.reduce((acc, session) => {
    const month = session.date.substring(0, 7);
    acc[month] = (acc[month] || 0) + 1;
    return acc;
  }, {});

  const sessionsByStudent = data.students.map(student => ({
    name: student.name,
    subjects: student.subjects,
    sessions: data.sessions.filter(s => s.studentId === student.id).length,
    lastSession: data.sessions
      .filter(s => s.studentId === student.id)
      .sort((a, b) => new Date(b.date) - new Date(a.date))[0]
  })).sort((a, b) => b.sessions - a.sessions);

  const generateEmailContent = (student) => {
    const sessions = data.sessions.filter(s => s.studentId === student.id).slice(0, 5);
    const homework = data.homework.filter(h => h.studentId === student.id);
    
    return `Hi ${student.name}'s parent,

I wanted to give you a quick update on ${student.name}'s progress.

Recent Sessions:
${sessions.map(s => `- ${formatDate(s.date)}: ${s.topics || 'General work'}`).join('\n')}

Homework Status:
- Assigned: ${homework.length}
- Completed: ${homework.filter(h => h.status === 'marked').length}
- Pending: ${homework.filter(h => h.status === 'pending').length}

${student.notes ? `Notes: ${student.notes}` : ''}

Please let me know if you have any questions.

Best regards`;
  };

  return (
    <div className="progress">
      <div className="section-header">
        <h2>📈 Progress Overview</h2>
        <select value={timeRange} onChange={e => setTimeRange(e.target.value)}>
          <option value="week">This Week</option>
          <option value="month">This Month</option>
          <option value="term">This Term</option>
          <option value="all">All Time</option>
        </select>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{stats.totalSessions}</div>
          <div className="stat-label">Total Sessions</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.totalHours.toFixed(1)}</div>
          <div className="stat-label">Hours Taught</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.homeworkAssigned}</div>
          <div className="stat-label">Homework Assigned</div>
        </div>
        <div className="stat-card highlight">
          <div className="stat-value">£{totalPay.toFixed(2)}</div>
          <div className="stat-label">Total Earnings</div>
        </div>
      </div>

      <div className="progress-sections">
        {/* Homework by Subject */}
        <div className="section">
          <h3>📝 Homework by Subject</h3>
          {Object.keys(homeworkBySubject).length === 0 ? (
            <p className="empty-state">No homework data yet</p>
          ) : (
            <div className="homework-stats-table">
              <table>
                <thead>
                  <tr>
                    <th>Subject</th>
                    <th>Assigned</th>
                    <th>Completed</th>
                    <th>Pending</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(homeworkBySubject).map(([subject, stats]) => (
                    <tr key={subject}>
                      <td>{subject}</td>
                      <td>{stats.assigned}</td>
                      <td>{stats.completed}</td>
                      <td>{stats.pending}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="section">
          <h3>👥 Student Activity</h3>
          {sessionsByStudent.length === 0 ? (
            <p className="empty-state">No session data yet</p>
          ) : (
            <div className="activity-table">
              <table>
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Subjects</th>
                    <th>Sessions</th>
                    <th>Last Session</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {sessionsByStudent.map(student => (
                    <tr key={student.name}>
                      <td>{student.name}</td>
                      <td>{student.subjects?.join(', ') || '-'}</td>
                      <td>{student.sessions}</td>
                      <td>{student.lastSession ? formatDate(student.lastSession.date) : 'Never'}</td>
                      <td>
                        <button 
                          className="btn btn-sm btn-secondary"
                          onClick={() => {
                            const studentData = data.students.find(s => s.name === student.name);
                            setSelectedStudent(studentData);
                            setShowEmailTemplate(true);
                          }}
                        >
                          Share Update
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="section">
          <h3>📅 Sessions by Month</h3>
          {Object.keys(sessionsByMonth).length === 0 ? (
            <p className="empty-state">No monthly data yet</p>
          ) : (
            <div className="monthly-stats">
              {Object.entries(sessionsByMonth)
                .sort((a, b) => b[0].localeCompare(a[0]))
                .map(([month, count]) => (
                  <div key={month} className="month-bar">
                    <span className="month-label">{month}</span>
                    <div className="bar-container">
                      <div 
                        className="bar" 
                        style={{width: `${Math.min((count / Math.max(...Object.values(sessionsByMonth))) * 100, 100)}%`}}
                      ></div>
                    </div>
                    <span className="month-value">{count}</span>
                  </div>
                ))}
            </div>
          )}
        </div>

        <div className="section">
          <h3>💰 Payment Summary</h3>
          {data.payments.length === 0 ? (
            <p className="empty-state">No payment records yet</p>
          ) : (
            <div className="payment-summary">
              <div className="summary-row">
                <span>Total Income</span>
                <strong>£{data.payments
                  .filter(p => p.status === 'paid')
                  .reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0)
                  .toFixed(2)}</strong>
              </div>
              <div className="summary-row">
                <span>Outstanding</span>
                <strong className="text-warning">£{data.payments
                  .filter(p => p.status === 'due')
                  .reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0)
                  .toFixed(2)}</strong>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Email Template Modal */}
      {showEmailTemplate && selectedStudent && (
        <div className="modal-overlay" onClick={() => setShowEmailTemplate(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <h3>📧 Share Progress Update - {selectedStudent.name}</h3>
            <textarea 
              className="email-template"
              rows="15"
              defaultValue={generateEmailContent(selectedStudent)}
              readOnly
            />
            <div className="modal-actions">
              <button 
                className="btn btn-primary"
                onClick={() => {
                  navigator.clipboard.writeText(generateEmailContent(selectedStudent));
                  alert('Email copied to clipboard!');
                }}
              >
                Copy to Clipboard
              </button>
              <button className="btn btn-secondary" onClick={() => setShowEmailTemplate(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Progress;
