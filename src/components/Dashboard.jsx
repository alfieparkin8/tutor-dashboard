function Dashboard({ data, updateData, setActiveTab }) {
  const today = new Date().toISOString().split('T')[0];
  
  const todaysSessions = data.sessions.filter(s => s.date === today);
  const pendingHomework = data.homework.filter(h => h.status === 'pending');
  const submittedHomework = data.homework.filter(h => h.status === 'submitted');
  
  // Homework due today
  const homeworkDueToday = pendingHomework.filter(h => h.dueDate === today);
  
  // Overdue for marking (submitted but past due date)
  const overdueForMarking = submittedHomework.filter(h => new Date(h.dueDate) < new Date(today));

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const [year, month, day] = dateStr.split('-');
  return `${day}/${month}/${year}`;
  };

  const stats = {
    totalStudents: data.students.length,
    activeStudents: data.students.filter(s => s.status === 'active').length,
    sessionsThisWeek: data.sessions.filter(s => {
      const sessionDate = new Date(s.date);
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      return sessionDate >= weekAgo;
    }).length,
    homeworkPending: pendingHomework.length,
    homeworkToMark: submittedHomework.length,
    paymentsOutstanding: data.payments.filter(p => p.status === 'due').reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0)
  };

  // Recent homework activity
  const recentHomework = [...data.homework]
    .sort((a, b) => new Date(b.setDate) - new Date(a.setDate))
    .slice(0, 5);

  return (
    <div className="dashboard">
      <h2>📊 Dashboard - {(() => { const d = new Date(); const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']; const months = ['January','February','March','April','May','June','July','August','September','October','November','December']; return `${days[d.getDay()]} ${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`; })()}</h2>
      
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{stats.totalStudents}</div>
          <div className="stat-label">Total Students</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.sessionsThisWeek}</div>
          <div className="stat-label">Sessions This Week</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.homeworkPending}</div>
          <div className="stat-label">Pending Homework</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.homeworkToMark}</div>
          <div className="stat-label">To Mark</div>
        </div>
      </div>

      <div className="dashboard-sections">
        <div className="section">
          <h3>📅 Today's Sessions</h3>
          {todaysSessions.length === 0 ? (
            <p className="empty-state">No sessions scheduled for today</p>
          ) : (
            <div className="session-list">
              {todaysSessions.map(session => {
                const student = data.students.find(s => s.id === session.studentId);
                return (
                  <div key={session.id} className="session-card">
                    <div className="session-time">{session.time || 'Time not set'}</div>
                    <div className="session-info">
                      <strong>{student?.name || 'Unknown'}</strong>
                      <span>{student?.subjects?.join(', ')} • {session.duration} mins</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <button className="btn btn-secondary" onClick={() => setActiveTab('sessions')}>
            + Log Session
          </button>
        </div>

        <div className="section">
          <h3>📝 Homework Status</h3>
          {recentHomework.length === 0 ? (
            <p className="empty-state">No homework set yet</p>
          ) : (
            <div className="homework-mini-list">
              {recentHomework.map(h => {
                const student = data.students.find(s => s.id === h.studentId);
                const daysLeft = h.dueDate ? Math.ceil((new Date(h.dueDate) - new Date()) / (1000 * 60 * 60 * 24)) : null;
                return (
                  <div key={h.id} className={`homework-mini-item ${h.status}`}>
                    <div className="homework-info">
                      <strong>{student?.name || 'Unknown'}</strong>
                      <span className="homework-task">{h.task.substring(0, 40)}{h.task.length > 40 ? '...' : ''}</span>
                    </div>
                    <div className="homework-status">
                      {h.status === 'pending' && daysLeft !== null && (
                        <span className={daysLeft < 0 ? 'overdue' : daysLeft <= 2 ? 'due-soon' : ''}>
                          {daysLeft < 0 ? `${Math.abs(daysLeft)}d overdue` : `${daysLeft}d left`}
                        </span>
                      )}
                      {h.status === 'submitted' && <span className="to-mark">To mark</span>}
                      {h.status === 'marked' && <span className="marked">✓</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="section">
          <h3>🔔 Urgent</h3>
          <div className="urgent-list">
            {homeworkDueToday.length > 0 && (
              <div className="urgent-item warning">
                <span>⚠️ {homeworkDueToday.length} homework due today</span>
              </div>
            )}
            {overdueForMarking.length > 0 && (
              <div className="urgent-item alert">
                <span>🚨 {overdueForMarking.length} homework overdue for marking</span>
              </div>
            )}
            {homeworkDueToday.length === 0 && overdueForMarking.length === 0 && (
              <p className="empty-state">Nothing urgent! You're all caught up.</p>
            )}
          </div>
        </div>

        <div className="section">
          <h3>🎯 Quick Actions</h3>
          <div className="quick-actions">
            <button className="action-btn" onClick={() => setActiveTab('sessions')}>
              Log a Session
            </button>
            <button className="action-btn" onClick={() => setActiveTab('homework')}>
              Set Homework
            </button>
            <button className="action-btn" onClick={() => setActiveTab('homework')}>
              Do Marking
            </button>
            <button className="action-btn" onClick={() => setActiveTab('students')}>
              Add New Student
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
