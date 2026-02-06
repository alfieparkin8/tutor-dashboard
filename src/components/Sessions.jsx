import { useState, useEffect, useMemo } from 'react';

function Sessions({ data, updateData, initialData = null }) {
  const [showAddForm, setShowAddForm] = useState(!!initialData);
  const [showEditForm, setShowEditForm] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState(null);
  
  // NEW: Tracks all sibling IDs when editing a group so we update them all
  const [editingGroupIds, setEditingGroupIds] = useState([]);

  const [viewMode, setViewMode] = useState('monthly'); // 'monthly', 'all', 'student', 'analytics'
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [selectedStudentFilter, setSelectedStudentFilter] = useState('');
  const [selectedClassFilter, setSelectedClassFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateRange, setDateRange] = useState({ from: '', to: '' });
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [isGroupLesson, setIsGroupLesson] = useState(false);
  const [sortBy, setSortBy] = useState('date-desc');
  const [selectedSessions, setSelectedSessions] = useState([]);
  
  const [formData, setFormData] = useState({
    studentId: '',
    date: new Date().toISOString().split('T')[0],
    time: '',
    duration: 60,
    topics: '',
    wentWell: '',
    struggles: '',
    homework: '',
    homeworkDue: '',
    notes: ''
  });

  const HOURLY_RATE = 20;

  // Populate form with initial data if provided
  useEffect(() => {
    if (initialData) {
      setFormData(prev => ({
        ...prev,
        date: initialData.date || prev.date,
        time: initialData.time || prev.time,
        duration: initialData.duration || prev.duration,
        topics: initialData.topics || prev.topics,
        classId: initialData.classId || null
      }));
      
      if (initialData.classId) {
        setSelectedClass(initialData.classId);
        const cls = data.classes.find(c => c.id === initialData.classId);
        
        // If studentIds passed from calendar, use those
        if (initialData.studentIds && initialData.studentIds.length > 0) {
          setSelectedStudents(initialData.studentIds);
          setIsGroupLesson(initialData.studentIds.length >= 2);
        } else if (cls && cls.students && cls.students.length > 0) {
          setSelectedStudents(cls.students);
          setIsGroupLesson(cls.students.length >= 2);
        }
      }
      
      setShowAddForm(true);
    }
  }, [initialData, data.classes]);

  const handleClassSelect = (classId) => {
    setSelectedClass(classId);
    const cls = data.classes.find(c => c.id === classId);
    
    if (cls) {
      if (cls.students && cls.students.length > 0) {
        setSelectedStudents(cls.students);
        if (cls.students.length > 1) {
          setIsGroupLesson(true);
        }
      }
      
      if (cls.schedules && cls.schedules.length > 0) {
        const schedule = cls.schedules[0];
        setFormData(prev => ({
          ...prev,
          duration: schedule.durationMinutes || 60,
          topics: `${cls.name} session`,
          time: schedule.startTime || prev.time
        }));
      }
    }
  };

  const resetForm = () => {
    setFormData({
      studentId: '',
      date: new Date().toISOString().split('T')[0],
      time: '',
      duration: 60,
      topics: '',
      wentWell: '',
      struggles: '',
      homework: '',
      homeworkDue: '',
      notes: ''
    });
    setSelectedClass('');
    setSelectedStudents([]);
    setIsGroupLesson(false);
    setEditingSessionId(null);
    setEditingGroupIds([]);
  };

  const toggleStudentSelection = (studentId) => {
    setSelectedStudents(prev => 
      prev.includes(studentId)
        ? prev.filter(id => id !== studentId)
        : [...prev, studentId]
    );
  };

  // FIXED: Batches updates to prevent overwriting previous students in the loop
  const handleAddSession = async (e) => {
    e.preventDefault();
    
    const isActuallyGroup = isGroupLesson && selectedStudents.length >= 2;
    const studentsToLog = isActuallyGroup && selectedStudents.length > 0 
      ? selectedStudents 
      : [formData.studentId];
    
    // Calculate pay
    const totalPay = (formData.duration / 60) * HOURLY_RATE;
    const payPerStudent = isActuallyGroup && studentsToLog.length > 0
      ? totalPay / studentsToLog.length
      : totalPay;
    
    const newSessions = [];
    const newHomeworks = [];

    // Create all objects first
    for (const studentId of studentsToLog) {
      if (!studentId) continue;
      
      const student = data.students.find(s => s.id === studentId);
      const newSessionId = Date.now().toString() + Math.random().toString();
      
      const newSession = {
        id: newSessionId,
        ...formData,
        studentId: studentId,
        studentName: student?.name || 'Unknown',
        hourlyRate: HOURLY_RATE,
        pay: payPerStudent,
        classId: selectedClass || null,
        isGroupLesson: isActuallyGroup
      };
      
      newSessions.push(newSession);
      
      if (formData.homework) {
        newHomeworks.push({
          id: Date.now().toString() + Math.random().toString(),
          studentId: studentId,
          studentName: student?.name || 'Unknown',
          task: formData.homework,
          setDate: formData.date,
          dueDate: formData.homeworkDue,
          status: 'pending',
          linkedSessionId: newSessionId
        });
      }
    }

    // Save strictly once to avoid race conditions
    if (newSessions.length > 0) {
      await updateData('sessions', prev => [...prev, ...newSessions]);
    }

    if (newHomeworks.length > 0) {
       // Small delay to ensure clean separate write if backend is file-based
       setTimeout(() => {
          updateData('homework', prev => [...prev, ...newHomeworks]);
       }, 50);
    }

    resetForm();
    setShowAddForm(false);
  };

  // FIXED: Updates all students in the group, not just the single clicked ID
  const handleEditSession = async (e) => {
    e.preventDefault();
    
    const totalPay = (formData.duration / 60) * HOURLY_RATE;
    const isGroup = isGroupLesson && editingGroupIds.length >= 2;
    const payPerStudent = isGroup ? totalPay / editingGroupIds.length : totalPay;

    await updateData('sessions', prev => prev.map(s => {
      // Determine if this session should be updated
      const shouldUpdate = editingGroupIds.length > 0 
        ? editingGroupIds.includes(s.id) 
        : s.id === editingSessionId;

      if (shouldUpdate) {
        // Keep original student ID/Name for group members
        // Only update the SHARED details (date, time, topics, etc)
        const targetStudentId = isGroup ? s.studentId : formData.studentId;
        const student = data.students.find(st => st.id === targetStudentId);
        
        return {
          ...s,
          studentId: targetStudentId,
          studentName: student?.name || s.studentName,
          date: formData.date,
          time: formData.time,
          duration: formData.duration,
          topics: formData.topics,
          wentWell: formData.wentWell,
          struggles: formData.struggles,
          homework: formData.homework,
          homeworkDue: formData.homeworkDue,
          notes: formData.notes,
          classId: selectedClass || s.classId,
          pay: payPerStudent,
          isGroupLesson: isGroup
        };
      }
      return s;
    }));

    resetForm();
    setShowEditForm(false);
  };

  // FIXED: Detects sibling sessions to enable Group Editing
  const startEdit = (session) => {
    // Find siblings: same class, date, time OR same time/date marked as group
    const siblings = data.sessions.filter(s => 
       s.id === session.id || 
       (s.classId && s.classId === session.classId && s.date === session.date && s.time === session.time) ||
       (!s.classId && session.isGroupLesson && s.isGroupLesson && s.date === session.date && s.time === session.time)
    );

    const isGroup = siblings.length > 1 || session.isGroupLesson;
    
    setFormData({
      studentId: session.studentId,
      date: session.date,
      time: session.time || '',
      duration: session.duration,
      topics: session.topics || '',
      wentWell: session.wentWell || '',
      struggles: session.struggles || '',
      homework: session.homework || '',
      homeworkDue: session.homeworkDue || '',
      notes: session.notes || ''
    });
    
    setSelectedClass(session.classId || '');
    setEditingSessionId(session.id);
    
    // Critical: Save the IDs of everyone in this group
    setEditingGroupIds(siblings.map(s => s.id));
    setSelectedStudents(siblings.map(s => s.studentId));
    setIsGroupLesson(isGroup);

    setShowEditForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const deleteSession = (sessionId) => {
    if (confirm('Are you sure you want to delete this session?')) {
      updateData('sessions', prev => prev.filter(s => s.id !== sessionId));
      setSelectedSessions(prev => prev.filter(id => id !== sessionId));
    }
  };

  const deleteMultipleSessions = () => {
    if (confirm(`Delete ${selectedSessions.length} selected sessions?`)) {
      updateData('sessions', prev => prev.filter(s => !selectedSessions.includes(s.id)));
      setSelectedSessions([]);
    }
  };

  const markSelectedAsPaid = () => {
    updateData('sessions', prev => prev.map(s => 
      selectedSessions.includes(s.id) ? { ...s, paid: true, paidDate: new Date().toISOString().split('T')[0] } : s
    ));
    setSelectedSessions([]);
  };

  // Filter and sort sessions
  const filteredSessions = useMemo(() => {
    let sessions = [...data.sessions];

    // View mode filter
    if (viewMode === 'monthly') {
      sessions = sessions.filter(s => s.date.startsWith(selectedMonth));
    } else if (viewMode === 'daterange' && dateRange.from && dateRange.to) {
      sessions = sessions.filter(s => s.date >= dateRange.from && s.date <= dateRange.to);
    }

    // Student filter
    if (selectedStudentFilter) {
      sessions = sessions.filter(s => s.studentId === selectedStudentFilter);
    }

    // Class filter
    if (selectedClassFilter) {
      sessions = sessions.filter(s => s.classId === selectedClassFilter);
    }

    // Search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      sessions = sessions.filter(s => 
        s.studentName?.toLowerCase().includes(query) ||
        s.topics?.toLowerCase().includes(query) ||
        s.notes?.toLowerCase().includes(query) ||
        s.wentWell?.toLowerCase().includes(query) ||
        s.struggles?.toLowerCase().includes(query)
      );
    }

    // Sort
    sessions.sort((a, b) => {
      switch (sortBy) {
        case 'date-desc': return new Date(b.date) - new Date(a.date);
        case 'date-asc': return new Date(a.date) - new Date(b.date);
        case 'student': return (a.studentName || '').localeCompare(b.studentName || '');
        case 'duration': return (b.duration || 0) - (a.duration || 0);
        case 'pay': return (b.pay || 0) - (a.pay || 0);
        default: return 0;
      }
    });

    return sessions;
  }, [data.sessions, viewMode, selectedMonth, dateRange, selectedStudentFilter, selectedClassFilter, searchQuery, sortBy]);

  // Calculate totals
  const totalHours = filteredSessions.reduce((sum, s) => sum + (parseInt(s.duration) || 0), 0) / 60;
  const totalPay = filteredSessions.reduce((sum, s) => sum + (parseFloat(s.pay) || ((parseInt(s.duration) || 0) / 60 * HOURLY_RATE)), 0);
  const paidAmount = filteredSessions.filter(s => s.paid).reduce((sum, s) => sum + (parseFloat(s.pay) || ((parseInt(s.duration) || 0) / 60 * HOURLY_RATE)), 0);
  const unpaidAmount = totalPay - paidAmount;

  // Analytics data
  const analytics = useMemo(() => {
    const byStudent = {};
    const byMonth = {};
    const bySubject = {};
    const weeklyHours = {};

    data.sessions.forEach(session => {
      // By student
      if (!byStudent[session.studentId]) {
        byStudent[session.studentId] = { name: session.studentName, sessions: 0, hours: 0, pay: 0 };
      }
      byStudent[session.studentId].sessions++;
      byStudent[session.studentId].hours += (session.duration || 0) / 60;
      byStudent[session.studentId].pay += parseFloat(session.pay) || ((session.duration || 0) / 60 * HOURLY_RATE);

      // By month
      const month = session.date.slice(0, 7);
      if (!byMonth[month]) byMonth[month] = { sessions: 0, hours: 0, pay: 0 };
      byMonth[month].sessions++;
      byMonth[month].hours += (session.duration || 0) / 60;
      byMonth[month].pay += parseFloat(session.pay) || ((session.duration || 0) / 60 * HOURLY_RATE);
    });

    return { byStudent, byMonth, bySubject, weeklyHours };
  }, [data.sessions]);

  // Get all months with sessions
  const months = [...new Set(data.sessions.map(s => s.date.slice(0, 7)))].sort().reverse();
  if (months.length === 0) months.push(new Date().toISOString().slice(0, 7));

  const formatDate = (dateStr) => {
    const [year, month, day] = dateStr.split('-');
    return `${day}/${month}/${year}`;
  };
  const formatTime = (timeStr) => timeStr ? timeStr.slice(0, 5) : '';

  // FIXED: Group sessions by date+time+classId OR by date+time (for ad-hoc groups)
  const groupedSessions = useMemo(() => {
    const groups = {};
    
    filteredSessions.forEach(session => {
      // Determine unique group key
      const groupKey = session.classId 
        ? `${session.date}-${session.time}-${session.classId}`
        : (session.isGroupLesson ? `${session.date}-${session.time}-adhoc` : session.id);
      
      if (!groups[groupKey]) {
        groups[groupKey] = {
          id: groupKey,
          isGroup: session.isGroupLesson,
          date: session.date,
          time: session.time,
          duration: session.duration,
          classId: session.classId,
          className: session.classId ? data.classes.find(c => c.id === session.classId)?.name : 'Ad-hoc Group',
          topics: session.topics,
          sessions: [],
          totalPay: 0,
          allPaid: true,
          anyPaid: false
        };
      }
      
      groups[groupKey].sessions.push(session);
      groups[groupKey].totalPay += parseFloat(session.pay) || ((session.duration || 0) / 60 * HOURLY_RATE);
      if (session.paid) groups[groupKey].anyPaid = true;
      else groups[groupKey].allPaid = false;
    });
    
    return Object.values(groups).sort((a, b) => {
      switch (sortBy) {
        case 'date-desc': return new Date(b.date) - new Date(a.date);
        case 'date-asc': return new Date(a.date) - new Date(b.date);
        case 'duration': return (b.duration || 0) - (a.duration || 0);
        case 'pay': return (b.totalPay || 0) - (a.totalPay || 0);
        default: return 0;
      }
    });
  }, [filteredSessions, data.classes, sortBy]);

  // Edit Form
  if (showEditForm && editingSessionId) {
    return (
      <div className="sessions">
        <div className="section-header">
          <h2>✏️ Edit {isGroupLesson ? 'Group' : 'Individual'} Session</h2>
          <button className="btn btn-secondary" onClick={() => { setShowEditForm(false); resetForm(); }}>← Cancel</button>
        </div>
        <form onSubmit={handleEditSession} className="form card">
          {/* Group vs Individual UI */}
          {isGroupLesson ? (
             <>
              <div className="form-group">
                <label>Class / Group</label>
                <div style={{padding:'10px', background:'#f8fafc', borderRadius:'4px', border:'1px solid #e2e8f0'}}>
                  <strong>{selectedClass ? data.classes.find(c => c.id === selectedClass)?.name : 'Ad-hoc Group'}</strong>
                  <div style={{display:'flex', gap:'5px', flexWrap:'wrap', marginTop:'5px'}}>
                    {selectedStudents.map(sId => {
                        const st = data.students.find(s => s.id === sId);
                        return <span key={sId} className="badge badge-primary">{st?.name}</span>
                    })}
                  </div>
                </div>
                <small style={{color: '#64748b', display:'block', marginTop:'5px'}}>
                  Editing shared details for all students. To change students, delete and recreate.
                </small>
              </div>
             </>
          ) : (
            <div className="form-row">
              <div className="form-group">
                <label>Student *</label>
                <select value={formData.studentId} onChange={e => setFormData({...formData, studentId: e.target.value})} required>
                  <option value="">Select student...</option>
                  {[...data.students].sort((a, b) => a.name.localeCompare(b.name)).map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="form-row">
            <div className="form-group">
              <label>Date *</label>
              <input type="date" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} required />
            </div>
            <div className="form-group">
              <label>Time</label>
              <input type="time" value={formData.time} onChange={e => setFormData({...formData, time: e.target.value})} />
            </div>
             <div className="form-group">
              <label>Duration (minutes) *</label>
              <input type="number" value={formData.duration} onChange={e => setFormData({...formData, duration: parseInt(e.target.value)})} min="15" step="5" required />
            </div>
          </div>

          <div className="form-group">
            <label>Session Pay</label>
            <div className="pay-display">
              <strong>£{((formData.duration / 60) * HOURLY_RATE).toFixed(2)}</strong>
              {isGroupLesson && <small style={{fontWeight:'normal', marginLeft:'5px'}}> total (split between {selectedStudents.length} students)</small>}
            </div>
          </div>
          <div className="form-group"><label>Topics Covered</label><textarea value={formData.topics} onChange={e => setFormData({...formData, topics: e.target.value})} rows="2" /></div>
          <div className="form-group"><label>What Went Well</label><textarea value={formData.wentWell} onChange={e => setFormData({...formData, wentWell: e.target.value})} rows="2" /></div>
          <div className="form-group"><label>Struggles/Challenges</label><textarea value={formData.struggles} onChange={e => setFormData({...formData, struggles: e.target.value})} rows="2" /></div>
          <div className="form-row">
            <div className="form-group" style={{flex: 2}}>
              <label>Homework Set</label>
              <input type="text" value={formData.homework} onChange={e => setFormData({...formData, homework: e.target.value})} />
            </div>
            <div className="form-group">
              <label>Due Date</label>
              <input type="date" value={formData.homeworkDue} onChange={e => setFormData({...formData, homeworkDue: e.target.value})} />
            </div>
          </div>
          <div className="form-group"><label>Notes</label><textarea value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} rows="2" /></div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary">Save Changes</button>
            <button type="button" className="btn btn-secondary" onClick={() => { setShowEditForm(false); resetForm(); }}>Cancel</button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="sessions">
      <div className="section-header">
        <h2>📅 Session Log</h2>
        <button className="btn btn-primary" onClick={() => setShowAddForm(!showAddForm)}>
          {showAddForm ? '− Cancel' : '+ Log Session'}
        </button>
      </div>

      {showAddForm && (
        <form onSubmit={handleAddSession} className="form card">
          <h3>Log New Session</h3>
          <div className="form-group">
            <label>Session Type</label>
            <div className="session-type-toggle">
              <button type="button" className={`btn ${!isGroupLesson ? 'btn-primary' : 'btn-secondary'}`} onClick={() => { setIsGroupLesson(false); setSelectedClass(''); setSelectedStudents([]); }}>Individual</button>
              <button type="button" className={`btn ${isGroupLesson ? 'btn-primary' : 'btn-secondary'}`} onClick={() => { setIsGroupLesson(true); }}>Group</button>
            </div>
          </div>
          {isGroupLesson && (
            <div className="form-group">
              <label>Select Class</label>
              <select value={selectedClass} onChange={e => handleClassSelect(e.target.value)}>
                <option value="">Select a class...</option>
                {data.classes.map(cls => (
                  <option key={cls.id} value={cls.id}>{cls.name} ({cls.students?.length || 0} students)</option>
                ))}
              </select>
            </div>
          )}
          {isGroupLesson && data.classes.find(c => c.id === selectedClass)?.students?.length > 0 && (
            <div className="student-selection-section">
              <h4>Select Students</h4>
              <div className="student-checkboxes">
                {data.classes.find(c => c.id === selectedClass)?.students.map(studentId => {
                  const student = data.students.find(s => s.id === studentId);
                  if (!student) return null;
                  return (
                    <label key={studentId} className="student-checkbox">
                      <input type="checkbox" checked={selectedStudents.includes(studentId)} onChange={() => toggleStudentSelection(studentId)} />
                      <span>{student.name}</span>
                    </label>
                  );
                })}
              </div>
              <p className="selected-count">{selectedStudents.length} selected</p>
            </div>
          )}
          {!isGroupLesson && (
            <div className="form-group">
              <label>Student *</label>
              <select value={formData.studentId} onChange={e => setFormData({...formData, studentId: e.target.value})} required={!isGroupLesson}>
                <option value="">Select student...</option>
                {[...data.students].sort((a, b) => a.name.localeCompare(b.name)).map(s => (<option key={s.id} value={s.id}>{s.name}</option>))}
              </select>
            </div>
          )}
          <div className="form-row">
            <div className="form-group"><label>Date *</label><input type="date" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} required /></div>
            <div className="form-group"><label>Time</label><input type="time" value={formData.time} onChange={e => setFormData({...formData, time: e.target.value})} /></div>
            <div className="form-group"><label>Duration (min) *</label><input type="number" value={formData.duration} onChange={e => setFormData({...formData, duration: parseInt(e.target.value)})} min="15" step="5" required /></div>
          </div>
          <div className="form-group"><label>Pay Preview</label><div className="pay-display"><strong>£{((formData.duration / 60) * HOURLY_RATE).toFixed(2)}</strong>{isGroupLesson && selectedStudents.length > 0 && <span> total (£{((formData.duration / 60) * HOURLY_RATE / selectedStudents.length).toFixed(2)} each for {selectedStudents.length} students)</span>}</div></div>
          <div className="form-group"><label>Topics</label><textarea value={formData.topics} onChange={e => setFormData({...formData, topics: e.target.value})} rows="2" /></div>
          <div className="form-group"><label>What Went Well</label><textarea value={formData.wentWell} onChange={e => setFormData({...formData, wentWell: e.target.value})} rows="2" /></div>
          <div className="form-group"><label>Struggles</label><textarea value={formData.struggles} onChange={e => setFormData({...formData, struggles: e.target.value})} rows="2" /></div>
          <div className="form-row">
            <div className="form-group" style={{flex: 2}}><label>Homework</label><input type="text" value={formData.homework} onChange={e => setFormData({...formData, homework: e.target.value})} /></div>
            <div className="form-group"><label>Due Date</label><input type="date" value={formData.homeworkDue} onChange={e => setFormData({...formData, homeworkDue: e.target.value})} /></div>
          </div>
          <div className="form-group"><label>Notes</label><textarea value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} rows="2" /></div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={isGroupLesson && selectedStudents.length < 2}>
              {isGroupLesson && selectedStudents.length >= 2 ? `Log ${selectedStudents.length} Students (£${((formData.duration / 60) * HOURLY_RATE).toFixed(2)} total)` : 'Save Session'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => { resetForm(); setShowAddForm(false); }}>Cancel</button>
          </div>
        </form>
      )}

      {/* View Mode Tabs */}
      <div className="view-tabs">
        <button className={`btn ${viewMode === 'monthly' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setViewMode('monthly')}>Monthly</button>
        <button className={`btn ${viewMode === 'all' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setViewMode('all')}>All Sessions</button>
        <button className={`btn ${viewMode === 'daterange' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setViewMode('daterange')}>Date Range</button>
        <button className={`btn ${viewMode === 'analytics' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setViewMode('analytics')}>📊 Analytics</button>
      </div>

      {/* Filters */}
      <div className="filters-row">
        {viewMode === 'monthly' && (
          <div className="filter-group">
            <label>Month</label>
            <select value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)}>
              {months.map(m => (<option key={m} value={m}>{(() => { const [y, mo] = m.split('-'); const months = ['January','February','March','April','May','June','July','August','September','October','November','December']; return `${months[parseInt(mo)-1]} ${y}`; })()}</option>))}
            </select>
          </div>
        )}
        {viewMode === 'daterange' && (
          <>
            <div className="filter-group"><label>From</label><input type="date" value={dateRange.from} onChange={e => setDateRange({...dateRange, from: e.target.value})} /></div>
            <div className="filter-group"><label>To</label><input type="date" value={dateRange.to} onChange={e => setDateRange({...dateRange, to: e.target.value})} /></div>
          </>
        )}
        <div className="filter-group">
          <label>Student</label>
          <select value={selectedStudentFilter} onChange={e => setSelectedStudentFilter(e.target.value)}>
            <option value="">All Students</option>
            {[...data.students].sort((a, b) => a.name.localeCompare(b.name)).map(s => (<option key={s.id} value={s.id}>{s.name}</option>))}
          </select>
        </div>
        <div className="filter-group">
          <label>Class</label>
          <select value={selectedClassFilter} onChange={e => setSelectedClassFilter(e.target.value)}>
            <option value="">All Classes</option>
            {data.classes.map(c => (<option key={c.id} value={c.id}>{c.name}</option>))}
          </select>
        </div>
        <div className="filter-group">
          <label>Sort By</label>
          <select value={sortBy} onChange={e => setSortBy(e.target.value)}>
            <option value="date-desc">Date (newest)</option>
            <option value="date-asc">Date (oldest)</option>
            <option value="student">Student</option>
            <option value="duration">Duration</option>
            <option value="pay">Pay</option>
          </select>
        </div>
      </div>

      {/* Search */}
      <div className="search-row">
        <input type="text" placeholder="Search sessions (topics, notes, student...)" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="search-input" />
      </div>

      {/* Analytics View */}
      {viewMode === 'analytics' && (
        <div className="analytics-section">
          <div className="analytics-grid">
            <div className="analytics-card">
              <h4>Total Sessions</h4>
              <div className="analytics-value">{data.sessions.length}</div>
            </div>
            <div className="analytics-card">
              <h4>Total Hours</h4>
              <div className="analytics-value">{(data.sessions.reduce((sum, s) => sum + (s.duration || 0), 0) / 60).toFixed(1)}</div>
            </div>
            <div className="analytics-card">
              <h4>Total Earnings</h4>
              <div className="analytics-value">£{data.sessions.reduce((sum, s) => sum + (parseFloat(s.pay) || ((s.duration || 0) / 60 * HOURLY_RATE)), 0).toFixed(2)}</div>
            </div>
            <div className="analytics-card">
              <h4>Avg Session</h4>
              <div className="analytics-value">{(data.sessions.reduce((sum, s) => sum + (s.duration || 0), 0) / (data.sessions.length || 1)).toFixed(0)} min</div>
            </div>
          </div>

          <div className="analytics-tables">
            <div className="analytics-table">
              <h4>By Student</h4>
              <table>
                <thead><tr><th>Student</th><th>Sessions</th><th>Hours</th><th>Earnings</th></tr></thead>
                <tbody>
                  {Object.entries(analytics.byStudent).sort((a, b) => b[1].pay - a[1].pay).map(([id, stats]) => (
                    <tr key={id}><td>{stats.name}</td><td>{stats.sessions}</td><td>{stats.hours.toFixed(1)}</td><td>£{stats.pay.toFixed(2)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="analytics-table">
              <h4>By Month</h4>
              <table>
                <thead><tr><th>Month</th><th>Sessions</th><th>Hours</th><th>Earnings</th></tr></thead>
                <tbody>
                  {Object.entries(analytics.byMonth).sort().reverse().map(([month, stats]) => (
                    <tr key={month}><td>{(() => { const [y, mo] = month.split('-'); const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']; return `${months[parseInt(mo)-1]} ${y}`; })()}</td><td>{stats.sessions}</td><td>{stats.hours.toFixed(1)}</td><td>£{stats.pay.toFixed(2)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Session List */}
      {viewMode !== 'analytics' && (
        <>
          {/* Summary Cards */}
          <div className="pay-summary">
            <div className="pay-card"><div className="pay-value">{filteredSessions.length}</div><div className="pay-label">Sessions</div></div>
            <div className="pay-card"><div className="pay-value">{totalHours.toFixed(1)}h</div><div className="pay-label">Hours</div></div>
            <div className="pay-card"><div className="pay-value">£{paidAmount.toFixed(2)}</div><div className="pay-label">Paid</div></div>
            <div className="pay-card" style={{background: '#fef3c7'}}><div className="pay-value">£{unpaidAmount.toFixed(2)}</div><div className="pay-label">Unpaid</div></div>
            <div className="pay-card highlight"><div className="pay-value">£{totalPay.toFixed(2)}</div><div className="pay-label">Total</div></div>
          </div>

          {/* Bulk Actions */}
          {selectedSessions.length > 0 && (
            <div className="bulk-actions">
              <span>{selectedSessions.length} selected</span>
              <button className="btn btn-success btn-sm" onClick={markSelectedAsPaid}>✓ Mark Paid</button>
              <button className="btn btn-danger btn-sm" onClick={deleteMultipleSessions}>Delete Selected</button>
              <button className="btn btn-secondary btn-sm" onClick={() => setSelectedSessions([])}>Clear</button>
            </div>
          )}

          {/* Sessions Table */}
          <div className="section">
            <div className="table-header">
              <h3>Session History ({groupedSessions.length} groups, {filteredSessions.length} students)</h3>
            </div>
            {groupedSessions.length === 0 ? (
              <p className="empty-state">No sessions found</p>
            ) : (
              <div className="session-table-wrapper">
                <table className="session-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Type</th>
                      <th>Time</th>
                      <th>Duration</th>
                      <th>Topics</th>
                      <th>Total Pay</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {groupedSessions.map(group => (
                      <tr key={group.id} className={`${group.isGroup ? 'group-session' : ''}`}>
                        <td>{formatDate(group.date)}</td>
                        <td>
                          {group.isGroup ? (
                            <div className="group-indicator">
                              <strong>👥 Group</strong>
                              <small>{group.className} ({group.sessions.length} students)</small>
                            </div>
                          ) : (
                            <strong>{group.sessions[0]?.studentName}</strong>
                          )}
                        </td>
                        <td>{formatTime(group.time)}</td>
                        <td>{group.duration} min</td>
                        <td className="topics-cell" title={group.topics}>{group.topics?.length > 30 ? group.topics.slice(0, 30) + '...' : group.topics}</td>
                        <td><strong>£{group.totalPay.toFixed(2)}</strong></td>
                        <td>
                          {group.allPaid ? (
                            <span className="badge badge-success">✓ All Paid</span>
                          ) : group.anyPaid ? (
                            <span className="badge badge-warning">Partial</span>
                          ) : (
                            <span className="badge badge-secondary">Unpaid</span>
                          )}
                        </td>
                        <td className="actions-cell">
                          <button className="btn btn-sm btn-secondary" onClick={() => startEdit(group.sessions[0])}>Edit</button>
                          <button className="btn btn-sm btn-danger" onClick={() => {
                            if (confirm(`Delete ${group.isGroup ? 'group' : 'session'}?`)) {
                              group.sessions.forEach(s => deleteSession(s.id));
                            }
                          }}>Delete</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default Sessions;
