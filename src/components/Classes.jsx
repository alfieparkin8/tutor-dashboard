import { useState, useEffect } from 'react';
import GoogleClassroomImport from './GoogleClassroomImport';

const durationOptions = [
  { value: 30, label: '30 minutes' },
  { value: 45, label: '45 minutes' },
  { value: 60, label: '1 hour' },
  { value: 90, label: '1 hour 30 minutes' },
  { value: 120, label: '2 hours' },
  { value: 'custom', label: 'Custom...' }
];

const daysOfWeek = [
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'
];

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

function formatDuration(minutes) {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (mins === 0) return `${hours} hour${hours > 1 ? 's' : ''}`;
  return `${hours}h ${mins}m`;
}

function formatSchedule(schedules) {
  if (!schedules || schedules.length === 0) return 'Not set';
  return schedules.map(s => `${s.day}s at ${s.startTime} (${formatDuration(s.durationMinutes)})`).join(', ');
}

function Classes({ data, updateData, initialClassId, onEditComplete }) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [selectedClass, setSelectedClass] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    subjects: [],
    level: '',
    schedules: [],
    selectedStudents: []
  });
  const [newSchedule, setNewSchedule] = useState({
    day: '',
    startTime: '',
    duration: 60,
    customDuration: ''
  });

  const resetForm = () => {
    setFormData({
      name: '',
      subjects: [],
      level: '',
      schedules: [],
      selectedStudents: []
    });
    setNewSchedule({
      day: '',
      startTime: '',
      duration: 60,
      customDuration: ''
    });
  };

  // Handle initialClassId from Calendar
  useEffect(() => {
    if (initialClassId) {
      const cls = data.classes.find(c => c.id === initialClassId);
      if (cls) {
        setFormData({
          name: cls.name,
          subjects: cls.subjects || [],
          level: cls.level || '',
          schedules: cls.schedules || [],
          selectedStudents: cls.students || []
        });
        setSelectedClass(cls);
        setShowEditForm(true);
        if (onEditComplete) onEditComplete();
      }
    }
  }, [initialClassId, data.classes]);

  const toggleSubject = (subject) => {
    setFormData(prev => ({
      ...prev,
      subjects: prev.subjects.includes(subject)
        ? prev.subjects.filter(s => s !== subject)
        : [...prev.subjects, subject]
    }));
  };

  const handleAddSchedule = () => {
    if (!newSchedule.day || !newSchedule.startTime) return;
    
    const durationMinutes = newSchedule.duration === 'custom' 
      ? parseInt(newSchedule.customDuration) || 60 
      : newSchedule.duration;
    
    const scheduleToAdd = {
      id: Date.now().toString(),
      day: newSchedule.day,
      startTime: newSchedule.startTime,
      duration: newSchedule.duration,
      durationMinutes
    };
    
    setFormData(prev => ({
      ...prev,
      schedules: [...prev.schedules, scheduleToAdd]
    }));
    
    setNewSchedule({
      day: '',
      startTime: '',
      duration: 60,
      customDuration: ''
    });
  };

  const removeSchedule = (scheduleId) => {
    setFormData(prev => ({
      ...prev,
      schedules: prev.schedules.filter(s => s.id !== scheduleId)
    }));
  };

  const handleAddClass = (e) => {
    e.preventDefault();
    
    const newClass = {
      id: Date.now().toString(),
      name: formData.name,
      subjects: formData.subjects,
      level: formData.level,
      schedules: formData.schedules,
      students: formData.selectedStudents,
      createdAt: new Date().toISOString()
    };
    updateData('classes', prev => [...prev, newClass]);
    resetForm();
    setShowAddForm(false);
  };

  const handleEditClass = (e) => {
    e.preventDefault();
    
    updateData('classes', prev => prev.map(c => {
      if (c.id === selectedClass.id) {
        return {
          ...c,
          name: formData.name,
          subjects: formData.subjects,
          level: formData.level,
          schedules: formData.schedules,
          students: formData.selectedStudents
        };
      }
      return c;
    }));
    
    resetForm();
    setShowEditForm(false);
    setSelectedClass(null);
  };

  const startEdit = (cls) => {
    setFormData({
      name: cls.name,
      subjects: cls.subjects || [],
      level: cls.level || '',
      schedules: cls.schedules || [],
      selectedStudents: cls.students || []
    });
    setShowEditForm(true);
  };

  const deleteClass = (classId) => {
    if (confirm('Are you sure you want to delete this class?')) {
      updateData('classes', prev => prev.filter(c => c.id !== classId));
      setSelectedClass(null);
    }
  };

  const addStudentToClass = (classId, studentId) => {
    updateData('classes', prev => prev.map(c => {
      if (c.id === classId && !c.students.includes(studentId)) {
        return { ...c, students: [...c.students, studentId] };
      }
      return c;
    }));
  };

  const removeStudentFromClass = (classId, studentId) => {
    updateData('classes', prev => prev.map(c => {
      if (c.id === classId) {
        return { ...c, students: c.students.filter(id => id !== studentId) };
      }
      return c;
    }));
  };

  const toggleStudentSelection = (studentId) => {
    setFormData(prev => ({
      ...prev,
      selectedStudents: prev.selectedStudents.includes(studentId)
        ? prev.selectedStudents.filter(id => id !== studentId)
        : [...prev.selectedStudents, studentId]
    }));
  };

  // Edit Form
  if (showEditForm && selectedClass) {
    return (
      <div className="classes">
        <div className="section-header">
          <h2>✏️ Edit Class - {selectedClass.name}</h2>
          <button className="btn btn-secondary" onClick={() => { setShowEditForm(false); setSelectedClass(null); resetForm(); }}>← Cancel</button>
        </div>

        <form onSubmit={handleEditClass} className="form card">
          <h3>Edit Class Details</h3>
          <div className="form-row">
            <div className="form-group">
              <label>Class Name *</label>
              <input type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
            </div>
            <div className="form-group">
              <label>Level</label>
              <select value={formData.level} onChange={e => setFormData({...formData, level: e.target.value})}>
                <option value="">Select...</option>
                <option value="Primary">Primary</option>
                <option value="KS3">KS3</option>
                <option value="GCSE">GCSE</option>
                <option value="A-Level">A-Level</option>
                <option value="University">University</option>
              </select>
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

          <div className="schedule-section">
            <h4>📅 Schedule</h4>
            
            {formData.schedules.length > 0 && (
              <div className="schedule-list">
                {formData.schedules.map(schedule => (
                  <div key={schedule.id} className="schedule-item">
                    <span>{schedule.day}s at {schedule.startTime} ({formatDuration(schedule.durationMinutes)})</span>
                    <button type="button" className="btn btn-sm btn-danger" onClick={() => removeSchedule(schedule.id)}>Remove</button>
                  </div>
                ))}
              </div>
            )}

            <div className="add-schedule-row">
              <div className="form-row">
                <div className="form-group">
                  <label>Day</label>
                  <select value={newSchedule.day} onChange={e => setNewSchedule({...newSchedule, day: e.target.value})}>
                    <option value="">Select day...</option>
                    {daysOfWeek.map(day => (
                      <option key={day} value={day}>{day}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Start Time</label>
                  <input type="time" value={newSchedule.startTime} onChange={e => setNewSchedule({...newSchedule, startTime: e.target.value})} />
                </div>
                <div className="form-group">
                  <label>Duration</label>
                  <select value={newSchedule.duration} onChange={e => setNewSchedule({...newSchedule, duration: e.target.value === 'custom' ? 'custom' : parseInt(e.target.value)})}>
                    {durationOptions.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {newSchedule.duration === 'custom' && (
                <div className="form-group">
                  <label>Custom Duration (minutes)</label>
                  <input type="number" value={newSchedule.customDuration} onChange={e => setNewSchedule({...newSchedule, customDuration: e.target.value})} placeholder="e.g., 75" min="15" step="5" />
                </div>
              )}

              <button type="button" className="btn btn-secondary" onClick={handleAddSchedule}>
                + Add Time Slot
              </button>
            </div>
          </div>

          <div className="student-selection-section">
            <h4>👥 Students in This Class</h4>
            {data.students.length === 0 ? (
              <p className="empty-state">No students available.</p>
            ) : (
              <div className="student-checkboxes">
                {[...data.students].sort((a, b) => a.name.localeCompare(b.name)).map(student => (
                  <label key={student.id} className="student-checkbox">
                    <input 
                      type="checkbox" 
                      checked={formData.selectedStudents.includes(student.id)}
                      onChange={() => toggleStudentSelection(student.id)}
                    />
                    <span>{student.name} {student.subjects?.length ? `(${student.subjects.join(', ')})` : ''}</span>
                  </label>
                ))}
              </div>
            )}
            <p className="selected-count">{formData.selectedStudents.length} students selected</p>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary">Save Changes</button>
            <button type="button" className="btn btn-secondary" onClick={() => { setShowEditForm(false); setSelectedClass(null); resetForm(); }}>Cancel</button>
          </div>
        </form>
      </div>
    );
  }

  // Class Detail View
  if (selectedClass) {
    const classStudents = data.students
      .filter(s => selectedClass.students?.includes(s.id))
      .sort((a, b) => a.name.localeCompare(b.name));
    const availableStudents = data.students
      .filter(s => !selectedClass.students?.includes(s.id))
      .sort((a, b) => a.name.localeCompare(b.name));

    return (
      <div className="classes">
        <div className="section-header">
          <h2>🎓 {selectedClass.name}</h2>
          <div>
            <button className="btn btn-primary" onClick={() => startEdit(selectedClass)}>✏️ Edit Class</button>
            <button className="btn btn-secondary" onClick={() => setSelectedClass(null)}>← Back</button>
          </div>
        </div>

        <div className="class-detail">
          <div className="detail-card">
            <h3>📋 Details</h3>
            <p><strong>Subjects:</strong> {selectedClass.subjects?.join(', ') || 'Not set'}</p>
            <p><strong>Level:</strong> {selectedClass.level || 'Not set'}</p>
            <p><strong>Schedule:</strong> {formatSchedule(selectedClass.schedules)}</p>
            <p><strong>Students:</strong> {classStudents.length}</p>
          </div>

          <div className="detail-card full-width">
            <h3>👥 Enrolled Students</h3>
            {classStudents.length === 0 ? (
              <p className="empty-state">No students enrolled yet</p>
            ) : (
              <div className="enrolled-list">
                {classStudents.map(student => (
                  <div key={student.id} className="enrolled-item">
                    <span>{student.name}</span>
                    <button className="btn btn-sm btn-danger" onClick={() => removeStudentFromClass(selectedClass.id, student.id)}>Remove</button>
                  </div>
                ))}
              </div>
            )}

            {availableStudents.length > 0 && (
              <div className="add-student-section">
                <h4>Add Student</h4>
                <select onChange={(e) => {
                  if (e.target.value) {
                    addStudentToClass(selectedClass.id, e.target.value);
                    e.target.value = '';
                  }
                }}>
                  <option value="">Select student...</option>
                  {availableStudents.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="detail-card full-width">
            <button className="btn btn-danger" onClick={() => deleteClass(selectedClass.id)}>
              🗑️ Delete Class
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="classes">
      <div className="section-header">
        <h2>🎓 Classes ({data.classes.length})</h2>
        <button className="btn btn-primary" onClick={() => setShowAddForm(true)}>+ Add Class</button>
      </div>

      <GoogleClassroomImport data={data} updateData={updateData} importType="classes" />

      {showAddForm && (
        <form onSubmit={handleAddClass} className="form card">
          <h3>Add New Class</h3>
          <div className="form-row">
            <div className="form-group">
              <label>Class Name *</label>
              <input type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
            </div>
            <div className="form-group">
              <label>Level</label>
              <select value={formData.level} onChange={e => setFormData({...formData, level: e.target.value})}>
                <option value="">Select...</option>
                <option value="Primary">Primary</option>
                <option value="KS3">KS3</option>
                <option value="GCSE">GCSE</option>
                <option value="A-Level">A-Level</option>
                <option value="University">University</option>
              </select>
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

          <div className="schedule-section">
            <h4>📅 Schedule (add one or more time slots)</h4>
            
            {formData.schedules.length > 0 && (
              <div className="schedule-list">
                {formData.schedules.map(schedule => (
                  <div key={schedule.id} className="schedule-item">
                    <span>{schedule.day}s at {schedule.startTime} ({formatDuration(schedule.durationMinutes)})</span>
                    <button type="button" className="btn btn-sm btn-danger" onClick={() => removeSchedule(schedule.id)}>Remove</button>
                  </div>
                ))}
              </div>
            )}

            <div className="add-schedule-row">
              <div className="form-row">
                <div className="form-group">
                  <label>Day</label>
                  <select value={newSchedule.day} onChange={e => setNewSchedule({...newSchedule, day: e.target.value})}>
                    <option value="">Select day...</option>
                    {daysOfWeek.map(day => (
                      <option key={day} value={day}>{day}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Start Time</label>
                  <input type="time" value={newSchedule.startTime} onChange={e => setNewSchedule({...newSchedule, startTime: e.target.value})} />
                </div>
                <div className="form-group">
                  <label>Duration</label>
                  <select value={newSchedule.duration} onChange={e => setNewSchedule({...newSchedule, duration: e.target.value === 'custom' ? 'custom' : parseInt(e.target.value)})}>
                    {durationOptions.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {newSchedule.duration === 'custom' && (
                <div className="form-group">
                  <label>Custom Duration (minutes)</label>
                  <input type="number" value={newSchedule.customDuration} onChange={e => setNewSchedule({...newSchedule, customDuration: e.target.value})} placeholder="e.g., 75" min="15" step="5" />
                </div>
              )}

              <button type="button" className="btn btn-secondary" onClick={handleAddSchedule}>
                + Add This Time Slot
              </button>
            </div>
          </div>

          <div className="student-selection-section">
            <h4>👥 Select Students for This Class</h4>
            {data.students.length === 0 ? (
              <p className="empty-state">No students available. Add students first.</p>
            ) : (
              <div className="student-checkboxes">
                {[...data.students].sort((a, b) => a.name.localeCompare(b.name)).map(student => (
                  <label key={student.id} className="student-checkbox">
                    <input 
                      type="checkbox" 
                      checked={formData.selectedStudents.includes(student.id)}
                      onChange={() => toggleStudentSelection(student.id)}
                    />
                    <span>{student.name} {student.subjects?.length ? `(${student.subjects.join(', ')})` : ''}</span>
                  </label>
                ))}
              </div>
            )}
            <p className="selected-count">{formData.selectedStudents.length} students selected</p>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary">Add Class</button>
            <button type="button" className="btn btn-secondary" onClick={() => { resetForm(); setShowAddForm(false); }}>Cancel</button>
          </div>
        </form>
      )}

      <div className="class-list">
        {data.classes.length === 0 ? (
          <div className="empty-state">
            <p>No classes yet. Add your first class!</p>
          </div>
        ) : (
          data.classes.map(cls => (
            <div key={cls.id} className="class-card" onClick={() => setSelectedClass(cls)}>
              <div className="class-header">
                <h3>{cls.name}</h3>
                <span className="student-count">{cls.students?.length || 0} students</span>
              </div>
              <div className="class-meta">
                <span>{cls.subjects?.join(', ') || 'No subjects'}</span>
                <span>•</span>
                <span>{cls.level || 'No level'}</span>
              </div>
              <div className="class-schedule">
                {formatSchedule(cls.schedules)}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default Classes;
