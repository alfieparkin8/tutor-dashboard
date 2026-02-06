import { useState, useMemo } from 'react';

const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const subjectColors = {
  'Mathematics': '#3b82f6',
  'Further Mathematics': '#8b5cf6',
  'Physics': '#1e40af',
  'Chemistry': '#06b6d4',
  'Spanish': '#ef4444',
  'French': '#f97316',
  'Biology': '#22c55e',
  'English': '#6366f1',
  'History': '#a855f7',
  'Geography': '#14b8a6',
  'Other': '#6b7280'
};

function getSubjectColor(subjects) {
  if (!subjects || subjects.length === 0) return subjectColors['Other'];
  return subjectColors[subjects[0]] || subjectColors['Other'];
}

function Calendar({ data, updateData, onLogSession, onEditClass }) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);
  const [showQuickLog, setShowQuickLog] = useState(null);
  const [showSkipModal, setShowSkipModal] = useState(null);
  const [skipNote, setSkipNote] = useState('');
  const [showAddOneOff, setShowAddOneOff] = useState(false);
  const [showRescheduleModal, setShowRescheduleModal] = useState(null);
  const [rescheduleForm, setRescheduleForm] = useState({ time: '', duration: 60, note: '' });
  const [oneOffForm, setOneOffForm] = useState({ studentId: '', className: '', time: '', duration: 60, note: '' });
  const [showEditSession, setShowEditSession] = useState(null);
  const [editSessionForm, setEditSessionForm] = useState({ topics: '', wentWell: '', struggles: '', homework: '', homeworkDue: '', notes: '' });
  const [showDayView, setShowDayView] = useState(null);

  const scheduleExceptions = useMemo(() => data.scheduleExceptions || {}, [data.scheduleExceptions]);
  const oneOffSessions = useMemo(() => data.oneOffSessions || [], [data.oneOffSessions]);

  const classSessions = useMemo(() => {
    const sessions = [];
    data.classes.forEach(cls => {
      if (cls.schedules) {
        cls.schedules.forEach(schedule => {
          sessions.push({
            id: `class-${cls.id}-${schedule.id}`,
            type: 'class',
            classId: cls.id,
            className: cls.name,
            subjects: cls.subjects,
            day: schedule.day,
            startTime: schedule.startTime,
            durationMinutes: schedule.durationMinutes,
            students: cls.students?.length || 0,
            studentIds: cls.students || []
          });
        });
      }
    });
    return sessions;
  }, [data.classes]);

  const individualSessions = useMemo(() => {
    return data.sessions.filter(s => {
      const sessionDate = new Date(s.date);
      return sessionDate.getMonth() === currentDate.getMonth() && sessionDate.getFullYear() === currentDate.getFullYear();
    });
  }, [data.sessions, currentDate]);

  const oneOffSessionsForMonth = useMemo(() => {
    return oneOffSessions.filter(s => {
      const sessionDate = new Date(s.date);
      return sessionDate.getMonth() === currentDate.getMonth() && sessionDate.getFullYear() === currentDate.getFullYear();
    });
  }, [oneOffSessions, currentDate]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  const isSessionSkipped = (session, date) => {
    const dateStr = date.toISOString().split('T')[0];
    const exceptionKey = `${session.classId}-${dateStr}`;
    return scheduleExceptions[exceptionKey];
  };

  const getSkipReason = (session, date) => {
    const dateStr = date.toISOString().split('T')[0];
    const exceptionKey = `${session.classId}-${dateStr}`;
    return scheduleExceptions[exceptionKey]?.note || '';
  };

  const getClassSessionsForDay = (dayOfWeek) => classSessions.filter(s => s.day === daysOfWeek[dayOfWeek]);
  const getOneOffSessionsForDate = (date) => oneOffSessionsForMonth.filter(s => s.date === date.toISOString().split('T')[0]);
  const getIndividualSessionsForDate = (date) => individualSessions.filter(s => s.date === date.toISOString().split('T')[0]);
  const isClassSessionLogged = (classSession, date) => {
    const dateStr = date.toISOString().split('T')[0];
    return individualSessions.some(s => s.date === dateStr && s.classId === classSession.classId);
  };

  const formatTime = (timeStr) => {
    if (!timeStr) return '';
    const [hours, minutes] = timeStr.split(':');
    return `${hours}:${minutes}`;
  };

  const formatDuration = (minutes) => {
    if (minutes < 60) return `${minutes}m`;
    const hrs = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
  };

  const handleQuickLog = (session, date) => {
    if (isSessionSkipped(session, date)) {
      alert(`Skipped: ${getSkipReason(session, date)}`);
      return;
    }
    setShowQuickLog({ session, date });
  };

  // ---------------------------------------------
  // FIXED: BATCH SAVE FOR CALENDAR
  // ---------------------------------------------
  const confirmQuickLog = async () => {
    if (!showQuickLog) return;
    
    const { session, date } = showQuickLog;
    const dateStr = date.toISOString().split('T')[0];
    
    // Check students count
    const studentCount = session.studentIds.length;
    const isGroup = studentCount > 1; // Strict 1 vs Group check
    const totalPay = (session.durationMinutes / 60) * 20;
    const payPerStudent = isGroup ? totalPay / studentCount : totalPay;
    
    // Create ALL objects in memory first
    const newSessions = session.studentIds.map(studentId => ({
      id: Date.now().toString() + Math.random().toString(),
      studentId: studentId,
      studentName: data.students.find(s => s.id === studentId)?.name || 'Unknown',
      date: dateStr,
      time: session.startTime,
      duration: session.durationMinutes,
      topics: `${session.className} - Regular session`,
      classId: session.classId,
      hourlyRate: 20,
      pay: payPerStudent,
      isGroupLesson: isGroup
    }));

    // BATCH SAVE: Send one array to be appended
    await updateData('sessions', prev => [...prev, ...newSessions]);

    setShowQuickLog(null);
    alert(`Logged ${newSessions.length} student${newSessions.length > 1 ? 's' : ''} for ${session.className}`);
  };

  const handleSkipSession = async () => {
    if (!showSkipModal) return;
    const { session, date } = showSkipModal;
    const dateStr = date.toISOString().split('T')[0];
    const exceptionKey = `${session.classId}-${dateStr}`;
    const exceptions = {
      ...scheduleExceptions,
      [exceptionKey]: { classId: session.classId, date: dateStr, note: skipNote || 'Skipped', createdAt: new Date().toISOString() }
    };
    await updateData('scheduleExceptions', exceptions);
    setShowSkipModal(null);
    setSkipNote('');
  };

  const deleteSkipException = async (session, date) => {
    if (!confirm('Remove this skip marking?')) return;
    const dateStr = date.toISOString().split('T')[0];
    const exceptionKey = `${session.classId}-${dateStr}`;
    const exceptions = { ...scheduleExceptions };
    delete exceptions[exceptionKey];
    await updateData('scheduleExceptions', exceptions);
  };

  const deleteOneOffSession = async (sessionId) => {
    if (!confirm('Delete this extra session?')) return;
    await updateData('oneOffSessions', oneOffSessions.filter(s => s.id !== sessionId));
  };

  const handleAddOneOff = async (e) => {
    e.preventDefault();
    if (!selectedDate) return;
    const newOneOff = {
      id: Date.now().toString(),
      date: selectedDate.toISOString().split('T')[0],
      studentId: oneOffForm.studentId,
      studentName: data.students.find(s => s.id === oneOffForm.studentId)?.name || 'Unknown',
      className: oneOffForm.className,
      time: oneOffForm.time,
      duration: oneOffForm.duration,
      note: oneOffForm.note,
      createdAt: new Date().toISOString()
    };
    await updateData('oneOffSessions', [...oneOffSessions, newOneOff]);
    setShowAddOneOff(false);
    setOneOffForm({ studentId: '', className: '', time: '', duration: 60, note: '' });
  };

  const handleReschedule = async () => {
    if (!showRescheduleModal) return;
    const { session, date } = showRescheduleModal;
    const dateStr = date.toISOString().split('T')[0];
    const exceptionKey = `${session.classId}-${dateStr}`;
    const exceptions = {
      ...scheduleExceptions,
      [exceptionKey]: { classId: session.classId, date: dateStr, note: rescheduleForm.note || `Rescheduled`, createdAt: new Date().toISOString() }
    };
    await updateData('scheduleExceptions', exceptions);
    
    const rescheduledSession = {
      id: Date.now().toString(),
      date: dateStr,
      classId: session.classId,
      className: `${session.className} (Rescheduled)`,
      time: rescheduleForm.time,
      duration: rescheduleForm.duration,
      note: rescheduleForm.note || `Rescheduled from ${session.startTime}`,
      createdAt: new Date().toISOString()
    };
    await updateData('oneOffSessions', [...oneOffSessions, rescheduledSession]);
    setShowRescheduleModal(null);
  };

  const openEditSession = (session) => {
    setEditSessionForm({
      topics: session.topics || '',
      wentWell: session.wentWell || '',
      struggles: session.struggles || '',
      homework: session.homework || '',
      homeworkDue: session.homeworkDue || '',
      notes: session.notes || ''
    });
    setShowEditSession(session);
  };

  const saveEditSession = async () => {
    if (!showEditSession) return;
    await updateData('sessions', data.sessions.map(s => s.id === showEditSession.id ? { ...s, ...editSessionForm } : s));
    setShowEditSession(null);
  };

  const openRescheduleModal = (session, date) => {
    setRescheduleForm({ time: session.startTime, duration: session.durationMinutes || 60, note: '' });
    setShowRescheduleModal({ session, date });
  };

  const handleLogFromCalendar = (session, date) => {
    const dateStr = date.toISOString().split('T')[0];
    const prePopulatedData = {
      date: dateStr,
      time: session.startTime || '',
      duration: session.durationMinutes || 60,
      topics: session.className ? `${session.className} session` : '',
      classId: session.classId || null,
      studentIds: session.studentIds || [], 
      isGroup: session.studentIds && session.studentIds.length >= 2
    };
    if (session.type === 'class') {
      prePopulatedData.classId = session.classId;
      prePopulatedData.className = session.className;
    }
    onLogSession(prePopulatedData);
  };

  return (
    <div className="calendar">
      <div className="section-header">
        <h2>📅 Calendar</h2>
        <div className="calendar-nav">
          <button className="btn btn-secondary" onClick={prevMonth}>← Previous</button>
          <h3>{months[month]} {year}</h3>
          <button className="btn btn-secondary" onClick={nextMonth}>Next →</button>
        </div>
      </div>
      
      {/* Grid rendering logic - simplified for brevity since logic is same */}
      <div className="calendar-grid">
        {daysOfWeek.map(day => <div key={day} className="calendar-day-header">{day.slice(0, 3)}</div>)}
        {Array.from({ length: firstDayOfMonth }, (_, i) => <div key={`empty-${i}`} className="calendar-day empty"></div>)}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const day = i + 1;
          const date = new Date(year, month, day);
          const isToday = new Date().toDateString() === date.toDateString();
          const isSelected = selectedDate?.toDateString() === date.toDateString();
          const recurringSessions = getClassSessionsForDay(date.getDay());
          const oneOffForDay = getOneOffSessionsForDate(date);
          const individualSessionsForDay = getIndividualSessionsForDate(date);

          return (
            <div key={day} className={`calendar-day ${isToday ? 'today' : ''}`} onClick={() => { setSelectedDate(date); setShowDayView(date); }}>
              <span className="day-number">{day}</span>
              {recurringSessions.map((session, idx) => {
                const isLogged = isClassSessionLogged(session, date);
                const isSkipped = isSessionSkipped(session, date);
                const color = getSubjectColor(session.subjects);
                return (
                  <div key={idx} className={`calendar-session ${isLogged ? 'logged' : ''} ${isSkipped ? 'skipped' : ''}`}
                    style={{ backgroundColor: isSkipped ? '#fee2e2' : isLogged ? '#dcfce7' : color + '20', border: `2px solid ${isSkipped ? '#ef4444' : color}` }}
                    onClick={(e) => { e.stopPropagation(); !isLogged && !isSkipped ? handleQuickLog(session, date) : null; }}>
                    <span className="session-name">{session.className}</span>
                    {isLogged && <span className="logged-check">✓</span>}
                    {isSkipped && <span className="skipped-label">SKIP</span>}
                  </div>
                );
              })}
              {oneOffForDay.map((s, idx) => (
                 <div key={idx} className="calendar-session one-off" style={{background:'#fef3c7'}}>
                    <span>{s.className}</span>
                 </div>
              ))}
              {/* Individual sessions only shown in day view, not on calendar grid */}
            </div>
          );
        })}
      </div>

      {showQuickLog && (
        <div className="modal-overlay" onClick={() => setShowQuickLog(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <h3>Quick Log Session</h3>
            <p><strong>{showQuickLog.session.className}</strong> ({showQuickLog.session.studentIds.length} students)</p>
            <div className="modal-actions">
              <button className="btn btn-primary" onClick={confirmQuickLog}>✓ Log All Students</button>
              <button className="btn btn-secondary" onClick={() => handleLogFromCalendar(showQuickLog.session, showQuickLog.date)}>✏️ Detailed Log</button>
              <button className="btn btn-warning" onClick={() => { setShowQuickLog(null); setShowRescheduleModal(showQuickLog); }}>📅 Reschedule</button>
              <button className="btn btn-secondary" onClick={() => setShowQuickLog(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Reschedule Modal */}
      {showRescheduleModal && (
        <div className="modal-overlay" onClick={() => setShowRescheduleModal(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <h3>📅 Reschedule Session</h3>
            <p><strong>{showRescheduleModal.session.className}</strong></p>
            <p>Original: {showRescheduleModal.session.startTime} ({showRescheduleModal.session.durationMinutes} mins)</p>
            <div className="form-group">
              <label>New Time *</label>
              <input type="time" value={rescheduleForm.time} onChange={e => setRescheduleForm({...rescheduleForm, time: e.target.value})} required />
            </div>
            <div className="form-group">
              <label>Duration (minutes)</label>
              <input type="number" value={rescheduleForm.duration} onChange={e => setRescheduleForm({...rescheduleForm, duration: parseInt(e.target.value) || 60})} min="15" step="5" />
            </div>
            <div className="form-group">
              <label>Note (optional)</label>
              <input type="text" value={rescheduleForm.note} onChange={e => setRescheduleForm({...rescheduleForm, note: e.target.value})} placeholder="e.g., Parent requested later time" />
            </div>
            <div className="modal-actions">
              <button className="btn btn-primary" onClick={handleReschedule} disabled={!rescheduleForm.time}>Reschedule</button>
              <button className="btn btn-secondary" onClick={() => setShowRescheduleModal(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Day View Modal */}
      {showDayView && (
        <div className="modal-overlay" onClick={() => setShowDayView(null)}>
          <div className="modal-content day-view-modal" onClick={e => e.stopPropagation()}>
            {(() => {
              const dateStr = showDayView.toISOString().split('T')[0];
              const dayOfWeek = showDayView.getDay();
              const dayName = daysOfWeek[dayOfWeek];
              const dayNum = String(showDayView.getDate()).padStart(2, '0');
              const monthNum = String(showDayView.getMonth() + 1).padStart(2, '0');
              const year = showDayView.getFullYear();
              
              // Get scheduled classes for this day
              const scheduledClasses = classSessions.filter(s => s.day === daysOfWeek[dayOfWeek]);
              
              // Get logged sessions for this day
              const loggedSessions = data.sessions.filter(s => s.date === dateStr);
              
              // Group logged sessions
              const loggedGroups = {};
              loggedSessions.forEach(s => {
                const key = s.classId ? `${s.time}-${s.classId}` : s.id;
                if (!loggedGroups[key]) {
                  loggedGroups[key] = {
                    isGroup: !!s.classId,
                    classId: s.classId,
                    className: s.classId ? data.classes.find(c => c.id === s.classId)?.name : null,
                    time: s.time,
                    duration: s.duration,
                    students: [],
                    totalPay: 0
                  };
                }
                loggedGroups[key].students.push(s);
                loggedGroups[key].totalPay += parseFloat(s.pay) || ((s.duration / 60) * 20);
              });
              
              // Get one-off sessions
              const oneOff = oneOffSessions.filter(s => s.date === dateStr);
              
              return (
                <>
                  <h3>📅 {dayName} {dayNum}/{monthNum}/{year}</h3>
                  
                  <div className="day-view-actions">
                    <button className="btn btn-primary" onClick={() => { setShowDayView(null); onLogSession({ date: dateStr }); }}>+ Log Session</button>
                    <button className="btn btn-secondary" onClick={() => { setShowDayView(null); setShowAddOneOff(true); }}>+ Extra Session</button>
                  </div>

                  {/* Scheduled Classes */}
                  {scheduledClasses.length > 0 && (
                    <div className="day-view-section">
                      <h4>📚 Scheduled Classes</h4>
                      {scheduledClasses.map((s, idx) => {
                        const color = getSubjectColor(s.subjects);
                        const isLogged = loggedSessions.some(ls => ls.classId === s.classId);
                        const isSkipped = scheduleExceptions[`${s.classId}-${dateStr}`];
                        
                        return (
                          <div key={idx} className="day-item" style={{ borderLeftColor: color }}>
                            <div className="day-item-info">
                              <strong>{s.className}</strong>
                              <span>{s.startTime} - {s.durationMinutes} mins</span>
                              <span>{s.subjects?.join(', ')}</span>
                            </div>
                            <div className="day-item-actions">
                              {isSkipped ? (
                                <span className="skipped-badge">⏭️ Skipped</span>
                              ) : isLogged ? (
                                <span className="logged-badge">✓ Logged</span>
                              ) : (
                                <>
                                  <button className="btn btn-sm btn-success" onClick={() => { setShowDayView(null); handleQuickLog(s, showDayView); }}>Quick Log</button>
                                  <button className="btn btn-sm btn-warning" onClick={() => { setShowDayView(null); setShowRescheduleModal({ session: s, date: showDayView }); }}>Reschedule</button>
                                  <button className="btn btn-sm btn-secondary" onClick={() => { setShowDayView(null); handleLogFromCalendar(s, showDayView); }}>Detailed</button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Logged Sessions */}
                  {Object.values(loggedGroups).length > 0 && (
                    <div className="day-view-section">
                      <h4>✓ Logged Sessions ({Object.values(loggedGroups).length})</h4>
                      {Object.values(loggedGroups).map((group, idx) => {
                        // Check if has linked homework
                        const hasHomework = data.homework?.some(h => 
                          group.students.some(s => h.linkedSessionId === s.id)
                        );
                        
                        return (
                          <div key={idx} className="day-item logged">
                            <div className="day-item-info">
                              {group.isGroup ? (
                                <>
                                  <strong>👥 {group.className}</strong>
                                  <span>{group.time} - {group.duration} mins ({group.students.length} students)</span>
                                  <div className="student-list">
                                    {group.students.map((s, i) => (
                                      <span key={i} className="student-tag">{s.studentName}</span>
                                    ))}
                                  </div>
                                </>
                              ) : (
                                <>
                                  <strong>{group.students[0]?.studentName}</strong>
                                  <span>{group.time} - {group.duration} mins</span>
                                </>
                              )}
                              <span className="pay-amount">£{group.totalPay.toFixed(2)}</span>
                            </div>
                            <div className="day-item-actions">
                              {!hasHomework && (
                                <button className="btn btn-sm btn-primary" onClick={() => { setShowDayView(null); onLogSession({ ...group.students[0], addHomework: true }); }}>+ Homework</button>
                              )}
                              {hasHomework && <span className="badge badge-success">📝 Homework Set</span>}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* One-off Sessions */}
                  {oneOff.length > 0 && (
                    <div className="day-view-section">
                      <h4>📌 Extra Sessions</h4>
                      {oneOff.map((s, idx) => (
                        <div key={idx} className="day-item one-off">
                          <div className="day-item-info">
                            <strong>{s.className || s.studentName}</strong>
                            <span>{s.time} - {s.duration} mins</span>
                            {s.note && <span className="note">{s.note}</span>}
                          </div>
                          <div className="day-item-actions">
                            <button className="btn btn-sm btn-primary" onClick={() => { setShowDayView(null); onLogSession({ date: s.date, time: s.time, duration: s.duration, topics: s.note || s.className }); }}>Log Now</button>
                            <button className="btn btn-sm btn-danger" onClick={() => deleteOneOffSession(s.id)}>Delete</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Empty State */}
                  {scheduledClasses.length === 0 && Object.values(loggedGroups).length === 0 && oneOff.length === 0 && (
                    <p className="empty-state">No sessions scheduled or logged for this day.</p>
                  )}

                  <div className="modal-actions">
                    <button className="btn btn-secondary" onClick={() => setShowDayView(null)}>Close</button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}

export default Calendar;
