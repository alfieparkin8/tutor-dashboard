import { useState } from 'react';
import GoogleClassroomImport from './GoogleClassroomImport';

const subjectsList = [
  'Mathematics',
  'Further Mathematics', 
  'Physics',
  'Chemistry',
  'Spanish',
  'French',
  'Biology',
  'English',
  'History',
  'Geography',
  'Other'
];

const yearGroups = [
  'Year 1', 'Year 2', 'Year 3', 'Year 4', 'Year 5', 'Year 6',
  'Year 7', 'Year 8', 'Year 9', 'Year 10', 'Year 11',
  'Year 12', 'Year 13',
  'University Year 1', 'University Year 2', 'University Year 3', 'University Year 4',
  'Adult'
];

function formatDate(dateString) {
  if (!dateString) return 'Not set';
  const [year, month, day] = dateString.split('-');
  return `${day}/${month}/${year}`;
}

function Students({ data, updateData, updateMultiple }) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showSessionForm, setShowSessionForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    subjects: [],
    level: '',
    email: '',
    yearGroup: '',
    examBoard: '',
    notes: ''
  });
  const [sessionData, setSessionData] = useState({
    date: new Date().toISOString().split('T')[0],
    time: '',
    duration: 60,
    topics: '',
    wentWell: '',
    struggles: '',
    homework: '',
    homeworkDue: '',
    nextFocus: '',
    notes: ''
  });

  const toggleSubject = (subject) => {
    setFormData(prev => ({
      ...prev,
      subjects: prev.subjects.includes(subject)
        ? prev.subjects.filter(s => s !== subject)
        : [...prev.subjects, subject]
    }));
  };

  const handleAddStudent = (e) => {
    e.preventDefault();
    const newStudent = {
      id: Date.now().toString(),
      name: formData.name,
      subjects: formData.subjects,
      level: formData.level,
      email: formData.email,
      yearGroup: formData.yearGroup,
      examBoard: formData.examBoard,
      notes: formData.notes,
      rate: '20',
      status: 'active',
      createdAt: new Date().toISOString()
    };
    updateData('students', prev => [...prev, newStudent]);
    resetForm();
    setShowAddForm(false);
  };

  const handleEditStudent = (e) => {
    e.preventDefault();
    updateData('students', prev => prev.map(s => {
      if (s.id === selectedStudent.id) {
        return {
          ...s,
          name: formData.name,
          subjects: formData.subjects,
          level: formData.level,
          email: formData.email,
          yearGroup: formData.yearGroup,
          examBoard: formData.examBoard,
          notes: formData.notes
        };
      }
      return s;
    }));
    setShowEditForm(false);
    setSelectedStudent(null);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      subjects: [],
      level: '',
      email: '',
      yearGroup: '',
      examBoard: '',
      notes: ''
    });
  };

  const startEdit = (student) => {
    setFormData({
      name: student.name,
      subjects: student.subjects || [],
      level: student.level || '',
      email: student.email || '',
      yearGroup: student.yearGroup || '',
      examBoard: student.examBoard || '',
      notes: student.notes || ''
    });
    setShowEditForm(true);
  };

  const deleteStudent = async (studentId) => {
    if (confirm('Are you sure you want to delete this student? This will also remove all their sessions and homework.')) {
      await updateMultiple({
        students: prev => prev.filter(s => s.id !== studentId),
        sessions: prev => prev.filter(s => s.studentId !== studentId),
        homework: prev => prev.filter(h => h.studentId !== studentId)
      });
      setSelectedStudent(null);
    }
  };

  const handleLogSession = (e) => {
    e.preventDefault();
    const newSession = {
      id: Date.now().toString(),
      studentId: selectedStudent.id,
      ...sessionData,
      hourlyRate: 20
    };
    updateData('sessions', prev => [...prev, newSession]);
    
    if (sessionData.homework) {
      const newHomework = {
        id: Date.now().toString() + 'h',
        studentId: selectedStudent.id,
        studentName: selectedStudent.name,
        task: sessionData.homework,
        setDate: sessionData.date,
        dueDate: sessionData.homeworkDue,
        status: 'pending'
      };
      updateData('homework', prev => [...prev, newHomework]);
    }

    setSessionData({
      date: new Date().toISOString().split('T')[0],
      time: '',
      duration: 60,
      topics: '',
      wentWell: '',
      struggles: '',
      homework: '',
      homeworkDue: '',
      nextFocus: '',
      notes: ''
    });
    setShowSessionForm(false);
  };

  const getStudentSessions = (studentId) => {
    return data.sessions
      .filter(s => s.studentId === studentId)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  };

  const getLastSession = (studentId) => {
    const sessions = getStudentSessions(studentId);
    return sessions[0];
  };

  if (showSessionForm && selectedStudent) {
    return (
      <div className="students">
        <div className="section-header">
          <h2>📝 Log Session - {selectedStudent.name}</h2>
          <button className="btn btn-secondary" onClick={() => setShowSessionForm(false)}>← Back</button>
        </div>
        
        <form onSubmit={handleLogSession} className="form">
          <div className="form-row">
            <div className="form-group">
              <label>Date</label>
              <input type="date" value={sessionData.date} onChange={e => setSessionData({...sessionData, date: e.target.value})} required />
            </div>
            <div className="form-group">
              <label>Time</label>
              <input type="time" value={sessionData.time} onChange={e => setSessionData({...sessionData, time: e.target.value})} />
            </div>
            <div className="form-group">
              <label>Duration (mins)</label>
              <input type="number" value={sessionData.duration} onChange={e => setSessionData({...sessionData, duration: parseInt(e.target.value)})} />
            </div>
          </div>

          <div className="pay-preview">
            <strong>Session Pay:</strong> £{((sessionData.duration / 60) * 20).toFixed(2)}
          </div>

          <div className="form-group">
            <label>Topics Covered</label>
            <textarea value={sessionData.topics} onChange={e => setSessionData({...sessionData, topics: e.target.value})} rows="2" />
          </div>

          <div className="form-group">
            <label>What Went Well</label>
            <textarea value={sessionData.wentWell} onChange={e => setSessionData({...sessionData, wentWell: e.target.value})} rows="2" />
          </div>

          <div className="form-group">
            <label>Struggles/Challenges</label>
            <textarea value={sessionData.struggles} onChange={e => setSessionData({...sessionData, struggles: e.target.value})} rows="2" />
          </div>

          <div className="form-row">
            <div className="form-group" style={{flex: 2}}>
              <label>Homework Set</label>
              <input type="text" value={sessionData.homework} onChange={e => setSessionData({...sessionData, homework: e.target.value})} placeholder="e.g., Complete past paper questions 1-10" />
            </div>
            <div className="form-group">
              <label>Due Date</label>
              <input type="date" value={sessionData.homeworkDue} onChange={e => setSessionData({...sessionData, homeworkDue: e.target.value})} />
            </div>
          </div>

          <div className="form-group">
            <label>Next Session Focus</label>
            <input type="text" value={sessionData.nextFocus} onChange={e => setSessionData({...sessionData, nextFocus: e.target.value})} />
          </div>

          <div className="form-group">
            <label>Additional Notes</label>
            <textarea value={sessionData.notes} onChange={e => setSessionData({...sessionData, notes: e.target.value})} rows="2" />
          </div>

          <button type="submit" className="btn btn-primary">Save Session</button>
        </form>
      </div>
    );
  }

  if (showEditForm && selectedStudent) {
    return (
      <div className="students">
        <div className="section-header">
          <h2>✏️ Edit Student - {selectedStudent.name}</h2>
          <button className="btn btn-secondary" onClick={() => setShowEditForm(false)}>← Cancel</button>
        </div>
        
        <form onSubmit={handleEditStudent} className="form card">
          <div className="form-row">
            <div className="form-group">
              <label>Name *</label>
              <input type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
            </div>
          </div>

          <div className="form-group">
            <label>Subjects *</label>
            <div className="subject-checkboxes">
              {subjectsList.map(subject => (
                <label key={subject} className="subject-checkbox">
                  <input 
                    type="checkbox" 
                    checked={formData.subjects.includes(subject)}
                    onChange={() => toggleSubject(subject)}
                  />
                  <span>{subject}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Level</label>
              <select value={formData.level} onChange={e => setFormData({...formData, level: e.target.value})}>
                <option value="">Select...</option>
                <option value="Primary">Primary</option>
                <option value="KS3">KS3</option>
                <option value="GCSE">GCSE</option>
                <option value="A-Level">A-Level</option>
                <option value="University">University</option>
                <option value="Adult">Adult</option>
              </select>
            </div>
            <div className="form-group">
              <label>Year Group</label>
              <select value={formData.yearGroup} onChange={e => setFormData({...formData, yearGroup: e.target.value})}>
                <option value="">Select...</option>
                {yearGroups.map(year => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Exam Board</label>
              <select value={formData.examBoard} onChange={e => setFormData({...formData, examBoard: e.target.value})}>
                <option value="">Select...</option>
                <option value="AQA">AQA</option>
                <option value="Edexcel">Edexcel</option>
                <option value="OCR">OCR</option>
                <option value="WJEC">WJEC</option>
                <option value="CIE">CIE</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label>Notes</label>
            <textarea value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} rows="2" placeholder="Learning style, interests, goals..." />
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary">Save Changes</button>
            <button type="button" className="btn btn-secondary" onClick={() => setShowEditForm(false)}>Cancel</button>
          </div>
        </form>
      </div>
    );
  }

  if (selectedStudent) {
    const sessions = getStudentSessions(selectedStudent.id);
    const lastSession = sessions[0];

    return (
      <div className="students">
        <div className="section-header">
          <h2>👤 {selectedStudent.name}</h2>
          <div>
            <button className="btn btn-primary" onClick={() => setShowSessionForm(true)}>📝 Log Session</button>
            <button className="btn btn-secondary" onClick={() => startEdit(selectedStudent)}>✏️ Edit</button>
            <button className="btn btn-secondary" onClick={() => setSelectedStudent(null)}>← Back</button>
          </div>
        </div>

        <div className="student-detail-grid">
          <div className="detail-card">
            <h3>📋 Info</h3>
            <p><strong>Subjects:</strong> {selectedStudent.subjects?.join(', ') || 'Not set'}</p>
            <p><strong>Level:</strong> {selectedStudent.level || 'Not set'}</p>
            <p><strong>Year:</strong> {selectedStudent.yearGroup || 'Not set'}</p>
            <p><strong>Exam Board:</strong> {selectedStudent.examBoard || 'Not set'}</p>
            <p><strong>Rate:</strong> £20/hour</p>
          </div>

          <div className="detail-card">
            <h3>📞 Contact</h3>
            <p><strong>Email:</strong> {selectedStudent.email || 'Not set'}</p>
          </div>

          <div className="detail-card full-width">
            <h3>📝 Recent Sessions ({sessions.length} total)</h3>
            {sessions.length === 0 ? (
              <p className="empty-state">No sessions recorded yet</p>
            ) : (
              <div className="session-history">
                {sessions.map(session => (
                  <div key={session.id} className="session-entry">
                    <div className="session-header">
                      <strong>{formatDate(session.date)}</strong>
                      <span>{session.time} • {session.duration} mins • £{((session.duration / 60) * 20).toFixed(2)}</span>
                    </div>
                    <div className="session-content">
                      <p><strong>Topics:</strong> {session.topics || 'Not recorded'}</p>
                      {session.wentWell && <p><strong>Went well:</strong> {session.wentWell}</p>}
                      {session.struggles && <p><strong>Challenges:</strong> {session.struggles}</p>}
                      {session.homework && <p><strong>Homework:</strong> {session.homework} (Due: {formatDate(session.homeworkDue)})</p>}
                      {session.nextFocus && <p><strong>Next focus:</strong> {session.nextFocus}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {selectedStudent.notes && (
            <div className="detail-card full-width">
              <h3>💡 Notes</h3>
              <p>{selectedStudent.notes}</p>
            </div>
          )}

          <div className="detail-card full-width">
            <button className="btn btn-danger" onClick={() => deleteStudent(selectedStudent.id)}>
              🗑️ Delete Student
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="students">
      <div className="section-header">
        <h2>👥 Students ({data.students.length})</h2>
        <button className="btn btn-primary" onClick={() => setShowAddForm(true)}>+ Add Student</button>
      </div>

      <GoogleClassroomImport data={data} updateData={updateData} importType="students" />

      {showAddForm && (
        <form onSubmit={handleAddStudent} className="form card">
          <h3>Add New Student</h3>
          <div className="form-row">
            <div className="form-group">
              <label>Name *</label>
              <input type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
            </div>
          </div>

          <div className="form-group">
            <label>Subjects *</label>
            <div className="subject-checkboxes">
              {subjectsList.map(subject => (
                <label key={subject} className="subject-checkbox">
                  <input 
                    type="checkbox" 
                    checked={formData.subjects.includes(subject)}
                    onChange={() => toggleSubject(subject)}
                  />
                  <span>{subject}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Level</label>
              <select value={formData.level} onChange={e => setFormData({...formData, level: e.target.value})}>
                <option value="">Select...</option>
                <option value="Primary">Primary</option>
                <option value="KS3">KS3</option>
                <option value="GCSE">GCSE</option>
                <option value="A-Level">A-Level</option>
                <option value="University">University</option>
                <option value="Adult">Adult</option>
              </select>
            </div>
            <div className="form-group">
              <label>Year Group</label>
              <select value={formData.yearGroup} onChange={e => setFormData({...formData, yearGroup: e.target.value})}>
                <option value="">Select...</option>
                {yearGroups.map(year => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Exam Board</label>
              <select value={formData.examBoard} onChange={e => setFormData({...formData, examBoard: e.target.value})}>
                <option value="">Select...</option>
                <option value="AQA">AQA</option>
                <option value="Edexcel">Edexcel</option>
                <option value="OCR">OCR</option>
                <option value="WJEC">WJEC</option>
                <option value="CIE">CIE</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label>Notes</label>
            <textarea value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} rows="2" placeholder="Learning style, interests, goals..." />
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary">Add Student</button>
            <button type="button" className="btn btn-secondary" onClick={() => { resetForm(); setShowAddForm(false); }}>Cancel</button>
          </div>
        </form>
      )}

      <div className="student-list">
        {data.students.length === 0 ? (
          <div className="empty-state">
            <p>No students yet. Add your first student to get started!</p>
          </div>
        ) : (
          [...data.students].sort((a, b) => a.name.localeCompare(b.name)).map(student => {
            const lastSession = getLastSession(student.id);
            return (
              <div key={student.id} className="student-card" onClick={() => setSelectedStudent(student)}>
                <div className="student-header">
                  <h3>{student.name}</h3>
                  <span className={`status-badge ${student.status}`}>{student.status}</span>
                </div>
                <div className="student-meta">
                  <span>{student.subjects?.join(', ') || 'No subjects'}</span>
                  <span>•</span>
                  <span>{student.level || 'No level'}</span>
                </div>
                <div className="student-footer">
                  <small>
                    {lastSession 
                      ? `Last session: ${formatDate(lastSession.date)}`
                      : 'No sessions yet'
                    }
                  </small>
                  <small>{data.sessions.filter(s => s.studentId === student.id).length} sessions</small>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default Students;
