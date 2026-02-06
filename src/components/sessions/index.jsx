import { useState, useEffect, useMemo } from 'react';
import { Button, SectionHeader, Card } from '../common';
import HomeworkAndMarking from '../HomeworkAndMarking';
import { 
  formatDateUK, 
  formatTime,
  formatCurrency,
  calculatePay,
  toHours,
  sortStudentsAlphabetically,
  getToday
} from '../../utils/helpers';
import { ViewTabs, SessionFilters } from './SessionFilters';
import { SessionTable, SessionStats } from './SessionTable';
import { SessionAnalytics } from './SessionAnalytics';
import { DEFAULT_HOURLY_RATE } from '../../utils/constants';

// ============================================
// SESSION DATA MODEL
// ============================================
// A "Session Group" represents one teaching slot (date + time + class)
// It can have multiple student records if it's a group lesson
// 
// Individual Lesson: 1 session record, 1 student, isGroupLesson: false
// Group Lesson: N session records (1 per student), same date/time/class, isGroupLesson: true
//
// Pay Structure:
// - Individual: Student pays full rate (£20/hour)
// - Group: Total is £20/hour, split equally among students
// ============================================

function Sessions({ data, updateData, initialData = null }) {
  // UI State
  const [showAddForm, setShowAddForm] = useState(!!initialData);
  const [showEditForm, setShowEditForm] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState(null);
  const [viewMode, setViewMode] = useState('monthly');
  
  // Filter State
  const [selectedMonth, setSelectedMonth] = useState(getToday().slice(0, 7));
  const [selectedDate, setSelectedDate] = useState(getToday());
  const [dateRange, setDateRange] = useState({ from: '', to: '' });
  const [selectedStudentFilter, setSelectedStudentFilter] = useState('');
  const [selectedClassFilter, setSelectedClassFilter] = useState('');
  const [sortBy, setSortBy] = useState('date-desc');
  const [searchQuery, setSearchQuery] = useState('');

  // Homework form state
  const [showHomeworkForm, setShowHomeworkForm] = useState(false);
  const [homeworkSession, setHomeworkSession] = useState(null);

  // Form State for Add/Edit
  const [formData, setFormData] = useState({
    studentId: '',
    date: getToday(),
    time: '',
    duration: 60,
    topics: '',
    wentWell: '',
    struggles: '',
    homework: '',
    homeworkDue: '',
    notes: ''
  });
  
  // Group lesson state
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [lessonMode, setLessonMode] = useState('individual'); // 'individual' | 'group'

  // Initialize form when initialData provided (from calendar)
  useEffect(() => {
    if (initialData) {
      // Check if this is a request to add homework to an existing session
      if (initialData.addHomework && initialData.id) {
        setHomeworkSession(initialData);
        setShowHomeworkForm(true);
        return;
      }
      
      setFormData(prev => ({
        ...prev,
        date: initialData.date || prev.date,
        time: initialData.time || prev.time,
        duration: initialData.duration || prev.duration,
        topics: initialData.topics || prev.topics
      }));
      
      if (initialData.classId) {
        setSelectedClass(initialData.classId);
        const cls = data.classes.find(c => c.id === initialData.classId);
        
        if (initialData.studentIds && initialData.studentIds.length > 0) {
          // From calendar with explicit student list
          setSelectedStudents(initialData.studentIds);
          setLessonMode(initialData.studentIds.length >= 2 ? 'group' : 'individual');
        } else if (cls && cls.students) {
          // From calendar - use all class students
          setSelectedStudents(cls.students);
          setLessonMode(cls.students.length >= 2 ? 'group' : 'individual');
        }
      }
      
      setShowAddForm(true);
    }
  }, [initialData, data.classes]);

  // Get all months with sessions
  const months = useMemo(() => {
    const uniqueMonths = [...new Set(data.sessions.map(s => s.date.slice(0, 7)))].sort().reverse();
    return uniqueMonths.length > 0 ? uniqueMonths : [getToday().slice(0, 7)];
  }, [data.sessions]);

  // ============================================
  // FILTER LOGIC
  // ============================================
  const filteredSessions = useMemo(() => {
    let sessions = [...data.sessions];
    
    // View mode filter
    if (viewMode === 'monthly') {
      sessions = sessions.filter(s => s.date.startsWith(selectedMonth));
    } else if (viewMode === 'date') {
      sessions = sessions.filter(s => s.date === selectedDate);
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
        s.notes?.toLowerCase().includes(query)
      );
    }
    
    return sessions;
  }, [data.sessions, viewMode, selectedMonth, selectedDate, dateRange, selectedStudentFilter, selectedClassFilter, searchQuery]);

  // ============================================
  // GROUPING LOGIC - THIS IS THE KEY FIX
  // ============================================
  // Groups are identified by: date + time + classId
  // Individual sessions (no classId) are their own group
  const groupedSessions = useMemo(() => {
    const groups = new Map();
    
    filteredSessions.forEach(session => {
      // Create a unique key for this session slot
      // For group lessons: date + time + classId
      // For individual: just use the session ID (each is its own group)
      const groupKey = session.classId 
        ? `${session.date}|${session.time || 'no-time'}|${session.classId}`
        : `individual|${session.id}`;
      
      if (!groups.has(groupKey)) {
        // Look up class info if this is a group
        const classInfo = session.classId 
          ? data.classes.find(c => c.id === session.classId)
          : null;
        
        groups.set(groupKey, {
          key: groupKey,
          isGroup: !!session.classId,
          classId: session.classId,
          className: classInfo?.name || null,
          date: session.date,
          time: session.time,
          duration: session.duration,
          topics: session.topics,
          studentRecords: [], // Array of individual session records
          totalPay: 0,
          allPaid: true,
          anyPaid: false
        });
      }
      
      const group = groups.get(groupKey);
      group.studentRecords.push(session);
      group.totalPay += parseFloat(session.pay) || calculatePay(session.duration, DEFAULT_HOURLY_RATE);
      
      if (session.paid) {
        group.anyPaid = true;
      } else {
        group.allPaid = false;
      }
    });
    
    // Convert to array and sort
    const sortedGroups = Array.from(groups.values()).sort((a, b) => {
      switch (sortBy) {
        case 'date-desc': 
          return new Date(b.date) - new Date(a.date);
        case 'date-asc': 
          return new Date(a.date) - new Date(b.date);
        case 'duration': 
          return (b.duration || 0) - (a.duration || 0);
        case 'pay': 
          return (b.totalPay || 0) - (a.totalPay || 0);
        default: 
          return 0;
      }
    });
    
    return sortedGroups;
  }, [filteredSessions, data.classes, sortBy]);

  // ============================================
  // STATS CALCULATION
  // ============================================
  const stats = useMemo(() => {
    const totalHours = filteredSessions.reduce((sum, s) => sum + toHours(s.duration), 0);
    const totalPay = filteredSessions.reduce((sum, s) => 
      sum + (parseFloat(s.pay) || calculatePay(s.duration, DEFAULT_HOURLY_RATE)), 0
    );
    const paidAmount = filteredSessions
      .filter(s => s.paid)
      .reduce((sum, s) => sum + (parseFloat(s.pay) || calculatePay(s.duration, DEFAULT_HOURLY_RATE)), 0);
    
    return {
      totalSessions: filteredSessions.length,
      totalHours,
      totalPay,
      paidAmount,
      unpaidAmount: totalPay - paidAmount
    };
  }, [filteredSessions]);

  // ============================================
  // ADD SESSION - COMPLETELY REWRITTEN
  // ============================================
  const handleAddSession = async (e) => {
    e.preventDefault();
    
    const isGroup = lessonMode === 'group' && selectedStudents.length >= 2;
    const studentIdsToLog = isGroup ? selectedStudents : [formData.studentId];
    
    // Calculate pay
    const totalSessionPay = calculatePay(formData.duration, DEFAULT_HOURLY_RATE);
    const payPerStudent = isGroup && studentIdsToLog.length > 0
      ? totalSessionPay / studentIdsToLog.length
      : totalSessionPay;
    
    // Create a session record for EACH student
    const newSessions = studentIdsToLog.map(studentId => {
      const student = data.students.find(s => s.id === studentId);
      
      return {
        id: Date.now().toString() + Math.random().toString().slice(2, 8),
        studentId: studentId,
        studentName: student?.name || 'Unknown',
        date: formData.date,
        time: formData.time,
        duration: parseInt(formData.duration) || 60,
        topics: formData.topics,
        wentWell: formData.wentWell,
        struggles: formData.struggles,
        homework: formData.homework,
        homeworkDue: formData.homeworkDue,
        notes: formData.notes,
        classId: isGroup ? selectedClass : null,
        isGroupLesson: isGroup,
        hourlyRate: DEFAULT_HOURLY_RATE,
        pay: payPerStudent,
        paid: false,
        paidDate: null,
        createdAt: new Date().toISOString()
      };
    });
    
    // Add all sessions at once
    await updateData('sessions', [...data.sessions, ...newSessions]);
    
    // Create homework for each student if set
    if (formData.homework) {
      const newHomework = newSessions.map(session => ({
        id: Date.now().toString() + Math.random().toString().slice(2, 8),
        studentId: session.studentId,
        studentName: session.studentName,
        task: formData.homework,
        setDate: formData.date,
        dueDate: formData.homeworkDue,
        status: 'pending',
        linkedSessionId: session.id
      }));
      
      await updateData('homework', [...data.homework, ...newHomework]);
    }
    
    // Reset form
    setFormData({
      studentId: '',
      date: getToday(),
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
    setLessonMode('individual');
    setShowAddForm(false);
    
    // Show success message
    const msg = isGroup 
      ? `Logged ${newSessions.length} students for group session (£${totalSessionPay.toFixed(2)} total)`
      : 'Session saved';
    alert(msg);
  };

  // ============================================
  // EDIT SESSION
  // ============================================
  const startEdit = (session) => {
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
    
    if (session.classId) {
      setSelectedClass(session.classId);
      setLessonMode('group');
      // Find all students in this group session
      const groupStudents = data.sessions
        .filter(s => s.date === session.date && s.time === session.time && s.classId === session.classId)
        .map(s => s.studentId);
      setSelectedStudents([...new Set(groupStudents)]);
    } else {
      setSelectedClass('');
      setLessonMode('individual');
      setSelectedStudents([]);
    }
    
    setEditingSessionId(session.id);
    setShowEditForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEditSession = async (e) => {
    e.preventDefault();
    
    await updateData('sessions', data.sessions.map(s => {
      if (s.id === editingSessionId) {
        return {
          ...s,
          studentId: formData.studentId,
          studentName: data.students.find(st => st.id === formData.studentId)?.name || s.studentName,
          date: formData.date,
          time: formData.time,
          duration: parseInt(formData.duration) || 60,
          topics: formData.topics,
          wentWell: formData.wentWell,
          struggles: formData.struggles,
          homework: formData.homework,
          homeworkDue: formData.homeworkDue,
          notes: formData.notes,
          pay: calculatePay(formData.duration, DEFAULT_HOURLY_RATE)
        };
      }
      return s;
    }));
    
    setShowEditForm(false);
    setEditingSessionId(null);
  };

  // ============================================
  // DELETE SESSION
  // ============================================
  const deleteSession = (sessionId) => {
    if (confirm('Are you sure you want to delete this session?')) {
      updateData('sessions', data.sessions.filter(s => s.id !== sessionId));
    }
  };

  const deleteGroup = (group) => {
    // Find ALL sessions in this group from the FULL data (not filtered)
    const allGroupSessions = data.sessions.filter(s => 
      s.date === group.date && 
      s.time === group.time && 
      s.classId === group.classId
    );
    const studentCount = allGroupSessions.length;
    
    if (confirm(`Delete this ${group.isGroup ? 'group session' : 'session'}? (${studentCount} student record${studentCount > 1 ? 's' : ''})`)) {
      const idsToDelete = new Set(allGroupSessions.map(s => s.id));
      updateData('sessions', data.sessions.filter(s => !idsToDelete.has(s.id)));
    }
  };

  // ============================================
  // TOGGLE PAID STATUS
  // ============================================
  const togglePaidStatus = (sessionId) => {
    updateData('sessions', data.sessions.map(s => 
      s.id === sessionId 
        ? { ...s, paid: !s.paid, paidDate: !s.paid ? getToday() : null }
        : s
    ));
  };

  const handleAddHomework = (session) => {
    setHomeworkSession(session);
    setShowHomeworkForm(true);
  };

  const markGroupAsPaid = (group) => {
    // Find ALL sessions in this group from the FULL data (not filtered)
    // This ensures we mark all students as paid even when filters are applied
    const allGroupSessionIds = data.sessions
      .filter(s => 
        s.date === group.date && 
        s.time === group.time && 
        s.classId === group.classId
      )
      .map(s => s.id);
    
    const idsToUpdate = new Set(allGroupSessionIds);
    
    updateData('sessions', data.sessions.map(s => 
      idsToUpdate.has(s.id)
        ? { ...s, paid: true, paidDate: getToday() }
        : s
    ));
  };

  // ============================================
  // HELPER FUNCTIONS
  // ============================================
  const handleClassSelect = (classId) => {
    setSelectedClass(classId);
    const cls = data.classes.find(c => c.id === classId);
    
    if (cls && cls.students && cls.students.length > 0) {
      setSelectedStudents(cls.students);
      // Auto-switch to group mode if class has 2+ students
      if (cls.students.length >= 2) {
        setLessonMode('group');
      }
      
      // Auto-fill from class schedule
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

  const toggleStudentSelection = (studentId) => {
    setSelectedStudents(prev => {
      const isSelected = prev.includes(studentId);
      const newSelection = isSelected
        ? prev.filter(id => id !== studentId)
        : [...prev, studentId];
      
      // Auto-switch mode based on selection count
      if (newSelection.length >= 2) {
        setLessonMode('group');
      } else if (newSelection.length === 1) {
        setLessonMode('individual');
      }
      
      return newSelection;
    });
  };

  const getSelectedClassStudents = () => {
    if (!selectedClass) return [];
    const cls = data.classes.find(c => c.id === selectedClass);
    if (!cls || !cls.students) return [];
    
    return sortStudentsAlphabetically(
      cls.students.map(id => data.students.find(s => s.id === id)).filter(Boolean)
    );
  };

  // ============================================
  // RENDER - EDIT FORM
  // ============================================
  if (showEditForm && editingSessionId) {
    return (
      <div className="sessions">
        <SectionHeader title="✏️ Edit Session">
          <Button variant="secondary" onClick={() => setShowEditForm(false)}>
            ← Cancel
          </Button>
        </SectionHeader>
        
        <Card>
          <h3>Edit Session</h3>
          <form onSubmit={handleEditSession}>
            <div className="form-row">
              <div className="form-group">
                <label>Student *</label>
                <select 
                  value={formData.studentId} 
                  onChange={e => setFormData({...formData, studentId: e.target.value})}
                  required
                >
                  <option value="">Select student...</option>
                  {sortStudentsAlphabetically(data.students).map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Date *</label>
                <input 
                  type="date" 
                  value={formData.date}
                  onChange={e => setFormData({...formData, date: e.target.value})}
                  required
                />
              </div>
              <div className="form-group">
                <label>Time</label>
                <input 
                  type="time" 
                  value={formData.time}
                  onChange={e => setFormData({...formData, time: e.target.value})}
                />
              </div>
            </div>
            
            <div className="form-row">
              <div className="form-group">
                <label>Duration (minutes) *</label>
                <input 
                  type="number" 
                  value={formData.duration}
                  onChange={e => setFormData({...formData, duration: parseInt(e.target.value)})}
                  min="15"
                  step="5"
                  required
                />
              </div>
              <div className="form-group">
                <label>Session Pay</label>
                <div className="pay-display">
                  <strong>{formatCurrency(calculatePay(formData.duration, DEFAULT_HOURLY_RATE))}</strong>
                </div>
              </div>
            </div>
            
            <div className="form-group">
              <label>Topics Covered</label>
              <textarea 
                value={formData.topics}
                onChange={e => setFormData({...formData, topics: e.target.value})}
                rows="2"
              />
            </div>
            
            <div className="form-group">
              <label>What Went Well</label>
              <textarea 
                value={formData.wentWell}
                onChange={e => setFormData({...formData, wentWell: e.target.value})}
                rows="2"
              />
            </div>
            
            <div className="form-group">
              <label>Struggles/Challenges</label>
              <textarea 
                value={formData.struggles}
                onChange={e => setFormData({...formData, struggles: e.target.value})}
                rows="2"
              />
            </div>
            
            <div className="form-row">
              <div className="form-group" style={{flex: 2}}>
                <label>Homework Set</label>
                <input 
                  type="text" 
                  value={formData.homework}
                  onChange={e => setFormData({...formData, homework: e.target.value})}
                />
              </div>
              <div className="form-group">
                <label>Due Date</label>
                <input 
                  type="date" 
                  value={formData.homeworkDue}
                  onChange={e => setFormData({...formData, homeworkDue: e.target.value})}
                />
              </div>
            </div>
            
            <div className="form-group">
              <label>Notes</label>
              <textarea 
                value={formData.notes}
                onChange={e => setFormData({...formData, notes: e.target.value})}
                rows="2"
              />
            </div>
            
            <div className="form-actions">
              <Button type="submit" variant="primary">Save Changes</Button>
              <Button type="button" variant="secondary" onClick={() => setShowEditForm(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      </div>
    );
  }

  // ============================================
  // RENDER - MAIN VIEW
  // ============================================
  return (
    <div className="sessions">
      <SectionHeader title="📅 Session Log">
        <Button 
          variant="primary" 
          onClick={() => setShowAddForm(!showAddForm)}
        >
          {showAddForm ? '− Cancel' : '+ Log Session'}
        </Button>
      </SectionHeader>

      {/* ADD SESSION FORM */}
      {showAddForm && (
        <Card>
          <h3>Log New Session</h3>
          <form onSubmit={handleAddSession}>
            
            {/* Lesson Mode Toggle */}
            <div className="form-group">
              <label>Lesson Type</label>
              <div className="session-type-toggle">
                <Button 
                  type="button"
                  variant={lessonMode === 'individual' ? 'primary' : 'secondary'}
                  onClick={() => { 
                    setLessonMode('individual'); 
                    setSelectedClass(''); 
                    setSelectedStudents([]); 
                  }}
                >
                  Individual Lesson
                </Button>
                <Button 
                  type="button"
                  variant={lessonMode === 'group' ? 'primary' : 'secondary'}
                  onClick={() => { 
                    setLessonMode('group'); 
                  }}
                >
                  Group Lesson
                </Button>
              </div>
              <small>
                {lessonMode === 'group' 
                  ? 'Group lessons charge £20 total, split equally among students' 
                  : 'Individual lessons charge the full hourly rate'}
              </small>
            </div>

            {/* Class Selection (for group mode) */}
            {lessonMode === 'group' && (
              <div className="form-group">
                <label>Select Class *</label>
                <select 
                  value={selectedClass}
                  onChange={e => handleClassSelect(e.target.value)}
                  required={lessonMode === 'group'}
                >
                  <option value="">Select a class...</option>
                  {data.classes.map(cls => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name} ({cls.students?.length || 0} students)
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Student Selection for Groups */}
            {lessonMode === 'group' && selectedClass && getSelectedClassStudents().length > 0 && (
              <div className="student-selection-section">
                <h4>Select Students for This Session</h4>
                <div className="student-checkboxes">
                  {getSelectedClassStudents().map(student => (
                    <label key={student.id} className="student-checkbox">
                      <input 
                        type="checkbox" 
                        checked={selectedStudents.includes(student.id)}
                        onChange={() => toggleStudentSelection(student.id)}
                      />
                      <span>{student.name}</span>
                    </label>
                  ))}
                </div>
                <p className="selected-count">
                  {selectedStudents.length} student{selectedStudents.length !== 1 ? 's' : ''} selected
                  {selectedStudents.length >= 2 && ' (Group session)'}
                  {selectedStudents.length === 1 && ' (Will be individual session)'}
                </p>
              </div>
            )}

            {/* Individual Student Selection */}
            {lessonMode === 'individual' && (
              <div className="form-group">
                <label>Student *</label>
                <select 
                  value={formData.studentId}
                  onChange={e => setFormData({...formData, studentId: e.target.value})}
                  required={lessonMode === 'individual'}
                >
                  <option value="">Select student...</option>
                  {sortStudentsAlphabetically(data.students).map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Date, Time, Duration */}
            <div className="form-row">
              <div className="form-group">
                <label>Date *</label>
                <input 
                  type="date"
                  value={formData.date}
                  onChange={e => setFormData({...formData, date: e.target.value})}
                  required
                />
              </div>
              <div className="form-group">
                <label>Time</label>
                <input 
                  type="time"
                  value={formData.time}
                  onChange={e => setFormData({...formData, time: e.target.value})}
                />
              </div>
              <div className="form-group">
                <label>Duration (min) *</label>
                <input 
                  type="number"
                  value={formData.duration}
                  onChange={e => setFormData({...formData, duration: parseInt(e.target.value)})}
                  min="15"
                  step="5"
                  required
                />
              </div>
            </div>

            {/* Pay Preview */}
            <div className="form-group">
              <label>Pay Preview</label>
              <div className="pay-display">
                {lessonMode === 'group' && selectedStudents.length >= 2 ? (
                  <>
                    <strong>{formatCurrency(calculatePay(formData.duration, DEFAULT_HOURLY_RATE))}</strong>
                    <span> total</span>
                    <br />
                    <small>
                      ({formatCurrency(calculatePay(formData.duration, DEFAULT_HOURLY_RATE) / selectedStudents.length)} per student × {selectedStudents.length} students)
                    </small>
                  </>
                ) : (
                  <strong>{formatCurrency(calculatePay(formData.duration, DEFAULT_HOURLY_RATE))}</strong>
                )}
              </div>
            </div>

            {/* Session Details */}
            <div className="form-group">
              <label>Topics Covered</label>
              <textarea 
                value={formData.topics}
                onChange={e => setFormData({...formData, topics: e.target.value})}
                rows="2"
                placeholder="What was covered in this session?"
              />
            </div>

            <div className="form-group">
              <label>What Went Well</label>
              <textarea 
                value={formData.wentWell}
                onChange={e => setFormData({...formData, wentWell: e.target.value})}
                rows="2"
              />
            </div>

            <div className="form-group">
              <label>Struggles/Challenges</label>
              <textarea 
                value={formData.struggles}
                onChange={e => setFormData({...formData, struggles: e.target.value})}
                rows="2"
              />
            </div>

            {/* Homework */}
            <div className="form-row">
              <div className="form-group" style={{flex: 2}}>
                <label>Homework Set</label>
                <input 
                  type="text"
                  value={formData.homework}
                  onChange={e => setFormData({...formData, homework: e.target.value})}
                  placeholder="e.g., Complete past paper questions 1-10"
                />
              </div>
              <div className="form-group">
                <label>Due Date</label>
                <input 
                  type="date"
                  value={formData.homeworkDue}
                  onChange={e => setFormData({...formData, homeworkDue: e.target.value})}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Notes</label>
              <textarea 
                value={formData.notes}
                onChange={e => setFormData({...formData, notes: e.target.value})}
                rows="2"
                placeholder="Any additional notes..."
              />
            </div>

            {/* Submit */}
            <div className="form-actions">
              <Button 
                type="submit" 
                variant="primary"
                disabled={lessonMode === 'group' && selectedStudents.length < 2}
              >
                {lessonMode === 'group' && selectedStudents.length >= 2
                  ? `Log ${selectedStudents.length} Students (${formatCurrency(calculatePay(formData.duration, DEFAULT_HOURLY_RATE))} total)`
                  : 'Save Session'
                }
              </Button>
              <Button 
                type="button" 
                variant="secondary" 
                onClick={() => { setShowAddForm(false); }}
              >
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* VIEW TABS */}
      <ViewTabs viewMode={viewMode} onChange={setViewMode} />

      {/* FILTERS (non-analytics views) */}
      {viewMode !== 'analytics' && (
        <SessionFilters
          viewMode={viewMode}
          selectedMonth={selectedMonth}
          onMonthChange={setSelectedMonth}
          selectedDate={selectedDate}
          onDateChange={setSelectedDate}
          dateRange={dateRange}
          onDateRangeChange={setDateRange}
          selectedStudent={selectedStudentFilter}
          onStudentChange={setSelectedStudentFilter}
          selectedClass={selectedClassFilter}
          onClassChange={setSelectedClassFilter}
          sortBy={sortBy}
          onSortChange={setSortBy}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          students={data.students}
          classes={data.classes}
          months={months}
        />
      )}

      {/* ANALYTICS VIEW */}
      {viewMode === 'analytics' ? (
        <SessionAnalytics 
          sessions={data.sessions}
          students={data.students}
          hourlyRate={DEFAULT_HOURLY_RATE}
        />
      ) : (
        <>
          {/* STATS */}
          <SessionStats {...stats} />
          
          {/* SESSION TABLE */}
          <div className="section">
            <div className="table-header">
              <h3>
                Session History ({groupedSessions.length} groups, {filteredSessions.length} student records)
              </h3>
            </div>
            <SessionTable
              groupedSessions={groupedSessions}
              classes={data.classes}
              homework={data.homework}
              onEdit={startEdit}
              onDelete={deleteSession}
              onDeleteGroup={deleteGroup}
              onTogglePaid={togglePaidStatus}
              onMarkGroupPaid={markGroupAsPaid}
              onAddHomework={handleAddHomework}
            />
            
            {/* Inline Homework Form */}
            {showHomeworkForm && homeworkSession && (
              <div className="homework-form-overlay" style={{ marginTop: '20px' }}>
                <HomeworkAndMarking
                  data={data}
                  updateData={updateData}
                  initialSession={homeworkSession}
                  onComplete={() => {
                    setShowHomeworkForm(false);
                    setHomeworkSession(null);
                  }}
                />
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default Sessions;
