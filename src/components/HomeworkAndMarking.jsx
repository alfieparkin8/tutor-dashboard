import { useState, useEffect } from 'react';
import GoogleClassroomImport from './GoogleClassroomImport';
import { sortStudentsAlphabetically, getToday } from '../utils/helpers';

function formatDate(dateString) {
  if (!dateString) return 'Not set';
  const [year, month, day] = dateString.split('-');
  return `${day}/${month}/${year}`;
}

function HomeworkAndMarking({ data, updateData, initialSession = null, onComplete }) {
  const [showAddForm, setShowAddForm] = useState(!!initialSession);
  const [activeSubject, setActiveSubject] = useState('all');
  const [formData, setFormData] = useState({
    studentId: '',
    task: '',
    setDate: getToday(),
    dueDate: '',
    linkedSessionId: null
  });

  // Initialize form when initialSession is provided (from Sessions page)
  useEffect(() => {
    if (initialSession) {
      setFormData({
        studentId: initialSession.studentId || '',
        task: '',
        setDate: initialSession.date || getToday(),
        dueDate: '',
        linkedSessionId: initialSession.id || null
      });
      setShowAddForm(true);
    }
  }, [initialSession]);

  const handleAddHomework = (e) => {
    e.preventDefault();
    const student = data.students.find(s => s.id === formData.studentId);
    const newHomework = {
      id: Date.now().toString(),
      ...formData,
      studentName: student?.name || 'Unknown',
      status: 'pending'
    };
    updateData('homework', prev => [...prev, newHomework]);
    
    // Reset form
    setFormData({ 
      studentId: '', 
      task: '', 
      setDate: getToday(), 
      dueDate: '',
      linkedSessionId: null 
    });
    setShowAddForm(false);
    
    if (onComplete) onComplete();
  };

  const updateStatus = (id, newStatus) => {
    updateData('homework', prev => prev.map(h => h.id === id ? { ...h, status: newStatus } : h));
  };

  const deleteHomework = (id) => {
    updateData('homework', prev => prev.filter(h => h.id !== id));
  };

  // Get unique subjects from students
  const subjects = [...new Set(data.students.flatMap(s => s.subjects || []))].filter(Boolean);
  
  // Filter homework by subject
  const filteredHomework = activeSubject === 'all' 
    ? data.homework 
    : data.homework.filter(h => {
        const student = data.students.find(s => s.id === h.studentId);
        return student?.subjects?.includes(activeSubject);
      });

  const pending = filteredHomework.filter(h => h.status === 'pending').sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
  const submitted = filteredHomework.filter(h => h.status === 'submitted');
  const marked = filteredHomework.filter(h => h.status === 'marked').slice(0, 10);

  const today = new Date().toISOString().split('T')[0];
  const overdue = submitted.filter(h => new Date(h.dueDate) < new Date(today));

  // Get linked session info for display
  const getLinkedSession = (homework) => {
    if (!homework.linkedSessionId) return null;
    return data.sessions.find(s => s.id === homework.linkedSessionId);
  };

  return (
    <div className="homework-marking">
      <div className="section-header">
        <h2>📝 Homework & Marking</h2>
        <button className="btn btn-primary" onClick={() => setShowAddForm(true)}>+ Set Homework</button>
      </div>

      <GoogleClassroomImport data={data} updateData={updateData} importType="homework" />

      {showAddForm && (
        <form onSubmit={handleAddHomework} className="form card">
          <h3>{initialSession ? `Add Homework for ${initialSession.studentName}` : 'Set New Homework'}</h3>
          
          {initialSession && (
            <div className="linked-session-info">
              <p>🔗 Linked to session on {formatDate(initialSession.date)}</p>
              <p>Topics: {initialSession.topics || 'Not recorded'}</p>
            </div>
          )}
          
          <div className="form-row">
            <div className="form-group">
              <label>Student</label>
              <select 
                value={formData.studentId} 
                onChange={e => setFormData({...formData, studentId: e.target.value})}
                required
                disabled={!!initialSession}
              >
                <option value="">Select student...</option>
                {sortStudentsAlphabetically(data.students).map(s => (
                  <option key={s.id} value={s.id}>{s.name} {s.subjects?.length ? `(${s.subjects.join(', ')})` : ''}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Set Date</label>
              <input type="date" value={formData.setDate} onChange={e => setFormData({...formData, setDate: e.target.value})} required />
            </div>
            <div className="form-group">
              <label>Due Date</label>
              <input type="date" value={formData.dueDate} onChange={e => setFormData({...formData, dueDate: e.target.value})} required />
            </div>
          </div>
          <div className="form-group">
            <label>Task</label>
            <textarea 
              value={formData.task} 
              onChange={e => setFormData({...formData, task: e.target.value})} 
              rows="2" 
              required 
              placeholder="Describe the homework task..."
            />
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary">Set Homework</button>
            <button 
              type="button" 
              className="btn btn-secondary" 
              onClick={() => { 
                setShowAddForm(false); 
                if (onComplete) onComplete();
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="class-filters">
        <button 
          className={`filter-tab ${activeSubject === 'all' ? 'active' : ''}`}
          onClick={() => setActiveSubject('all')}
        >
          All Subjects
        </button>
        {subjects.map(subject => (
          <button 
            key={subject}
            className={`filter-tab ${activeSubject === subject ? 'active' : ''}`}
            onClick={() => setActiveSubject(subject)}
          >
            {subject}
          </button>
        ))}
      </div>

      <div className="homework-sections">
        {/* Overdue Marking */}
        {overdue.length > 0 && (
          <div className="section">
            <h3>🔴 Overdue for Marking ({overdue.length})</h3>
            <div className="homework-list">
              {overdue.map(h => (
                <div key={h.id} className="homework-card overdue">
                  <div className="homework-main">
                    <strong>{h.studentName}</strong>
                    <p>{h.task}</p>
                    {getLinkedSession(h) && (
                      <small className="linked-session">🔗 Linked to session on {formatDate(getLinkedSession(h).date)}</small>
                    )}
                    <small>Was due: {formatDate(h.dueDate)}</small>
                  </div>
                  <div className="homework-actions">
                    <button className="btn btn-sm btn-success" onClick={() => updateStatus(h.id, 'marked')}>✓ Marked</button>
                    <button className="btn btn-sm btn-danger" onClick={() => deleteHomework(h.id)}>Delete</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="section">
          <h3>⏳ Pending Submission ({pending.length})</h3>
          {pending.length === 0 ? (
            <p className="empty-state">No pending homework!</p>
          ) : (
            <div className="homework-list">
              {pending.map(h => {
                const daysUntil = Math.ceil((new Date(h.dueDate) - new Date()) / (1000 * 60 * 60 * 24));
                const isOverdue = daysUntil < 0;
                return (
                  <div key={h.id} className={`homework-card ${isOverdue ? 'overdue' : ''}`}>
                    <div className="homework-main">
                      <strong>{h.studentName}</strong>
                      <p>{h.task}</p>
                      {getLinkedSession(h) && (
                        <small className="linked-session">🔗 From session on {formatDate(getLinkedSession(h).date)}</small>
                      )}
                    </div>
                    <div className="homework-meta">
                      <span className={isOverdue ? 'text-danger' : daysUntil <= 2 ? 'text-warning' : ''}>
                        {isOverdue ? `Overdue by ${Math.abs(daysUntil)} days` : `${daysUntil} days left`}
                      </span>
                      <span>Due: {formatDate(h.dueDate)}</span>
                    </div>
                    <div className="homework-actions">
                      <button className="btn btn-sm btn-success" onClick={() => updateStatus(h.id, 'submitted')}>Mark Submitted</button>
                      <button className="btn btn-sm btn-danger" onClick={() => deleteHomework(h.id)}>Delete</button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="section">
          <h3>📥 To Mark ({submitted.filter(h => new Date(h.dueDate) >= new Date(today)).length})</h3>
          {submitted.filter(h => new Date(h.dueDate) >= new Date(today)).length === 0 ? (
            <p className="empty-state">Nothing waiting to be marked</p>
          ) : (
            <div className="homework-list">
              {submitted.filter(h => new Date(h.dueDate) >= new Date(today)).map(h => (
                <div key={h.id} className="homework-card submitted">
                  <div className="homework-main">
                    <strong>{h.studentName}</strong>
                    <p>{h.task}</p>
                    {getLinkedSession(h) && (
                      <small className="linked-session">🔗 From session on {formatDate(getLinkedSession(h).date)}</small>
                    )}
                  </div>
                  <div className="homework-actions">
                    <button className="btn btn-sm btn-success" onClick={() => updateStatus(h.id, 'marked')}>✓ Marked</button>
                    <button className="btn btn-sm btn-danger" onClick={() => deleteHomework(h.id)}>Delete</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="section">
          <h3>✅ Recently Marked ({marked.length})</h3>
          {marked.length === 0 ? (
            <p className="empty-state">No recently marked homework</p>
          ) : (
            <div className="homework-list">
              {marked.map(h => (
                <div key={h.id} className="homework-card marked">
                  <div className="homework-main">
                    <strong>{h.studentName}</strong>
                    <p>{h.task}</p>
                    {getLinkedSession(h) && (
                      <small className="linked-session">🔗 From session on {formatDate(getLinkedSession(h).date)}</small>
                    )}
                  </div>
                  <span className="badge badge-success">Marked</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sessions Without Homework */}
        {(() => {
          const sevenDaysAgo = new Date();
          sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
          const sevenDaysAgoStr = sevenDaysAgo.toISOString().split('T')[0];
          
          const sessionsWithoutHomework = data.sessions.filter(s => {
            if (s.date < sevenDaysAgoStr) return false;
            const hasHomework = data.homework.some(h => 
              h.studentId === s.studentId && h.setDate === s.date
            );
            return !hasHomework;
          }).slice(0, 10);
          
          if (sessionsWithoutHomework.length === 0) return null;
          
          return (
            <div className="section">
              <h3>⚠️ Sessions Without Homework ({sessionsWithoutHomework.length})</h3>
              <p className="hint">Click a session to add homework</p>
              <div className="homework-list">
                {sessionsWithoutHomework.map(s => (
                  <div 
                    key={s.id} 
                    className="homework-card no-homework"
                    onClick={() => {
                      // Find the full session with all details
                      const fullSession = data.sessions.find(session => session.id === s.id);
                      if (onComplete && fullSession) {
                        // Use the onComplete callback to trigger homework form in parent
                        onComplete(fullSession);
                      } else {
                        // Fallback: set form data directly
                        setFormData({
                          studentId: s.studentId,
                          task: '',
                          setDate: s.date,
                          dueDate: '',
                          linkedSessionId: s.id
                        });
                        setShowAddForm(true);
                      }
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className="homework-main">
                      <strong>{s.studentName}</strong>
                      <p>{s.topics || 'No topic recorded'}</p>
                    </div>
                    <div className="homework-meta">
                      <span>{formatDate(s.date)}</span>
                      <span className="add-hw-link">+ Add Homework</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}

export default HomeworkAndMarking;
