import { useState, useEffect } from 'react';
import { Button, FormInput, FormSelect, FormTextarea, Card } from '../common';
import { formatDateUK, calculatePay, sortStudentsAlphabetically } from '../../utils/helpers';
import { DEFAULT_HOURLY_RATE } from '../../utils/constants';

// Session form for adding/editing sessions
export function SessionForm({ 
  initialData, 
  students, 
  classes, 
  onSubmit, 
  onCancel, 
  isEdit = false 
}) {
  const [isGroupLesson, setIsGroupLesson] = useState(false);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedStudents, setSelectedStudents] = useState([]);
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

  // Initialize form with data if editing or from calendar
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
        const cls = classes.find(c => c.id === initialData.classId);
        
        if (initialData.studentIds && initialData.studentIds.length > 0) {
          setSelectedStudents(initialData.studentIds);
          setIsGroupLesson(initialData.studentIds.length >= 2);
        } else if (cls && cls.students && cls.students.length > 0) {
          setSelectedStudents(cls.students);
          setIsGroupLesson(cls.students.length >= 2);
        }
      }
    }
  }, [initialData, classes]);

  const handleClassSelect = (classId) => {
    setSelectedClass(classId);
    const cls = classes.find(c => c.id === classId);
    
    if (cls) {
      if (cls.students && cls.students.length > 0) {
        setSelectedStudents(cls.students);
        setIsGroupLesson(cls.students.length >= 2);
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

  const toggleStudentSelection = (studentId) => {
    setSelectedStudents(prev => 
      prev.includes(studentId)
        ? prev.filter(id => id !== studentId)
        : [...prev, studentId]
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    const isActuallyGroup = isGroupLesson && selectedStudents.length >= 2;
    const studentsToLog = isActuallyGroup && selectedStudents.length > 0 
      ? selectedStudents 
      : [formData.studentId];
    
    onSubmit({
      ...formData,
      studentsToLog,
      isGroup: isActuallyGroup,
      selectedClass
    });
  };

  const getClassStudents = () => {
    if (!selectedClass) return [];
    const cls = classes.find(c => c.id === selectedClass);
    return sortStudentsAlphabetically(
      (cls?.students || []).map(id => students.find(s => s.id === id)).filter(Boolean)
    );
  };

  const totalPay = calculatePay(formData.duration, DEFAULT_HOURLY_RATE);
  const payPerStudent = isGroupLesson && selectedStudents.length > 0
    ? totalPay / selectedStudents.length
    : totalPay;

  return (
    <Card>
      <h3>{isEdit ? 'Edit Session' : 'Log New Session'}</h3>
      
      {/* Session Type Toggle */}
      <div className="form-group">
        <label>Session Type</label>
        <div className="session-type-toggle">
          <Button 
            type="button"
            variant={!isGroupLesson ? 'primary' : 'secondary'}
            onClick={() => { setIsGroupLesson(false); setSelectedClass(''); setSelectedStudents([]); }}
          >
            Individual
          </Button>
          <Button 
            type="button"
            variant={isGroupLesson ? 'primary' : 'secondary'}
            onClick={() => { setIsGroupLesson(true); }}
          >
            Group
          </Button>
        </div>
      </div>

      {/* Class Selection for Group */}
      {isGroupLesson && (
        <FormSelect
          label="Select Class"
          value={selectedClass}
          onChange={e => handleClassSelect(e.target.value)}
          options={[
            <option key="" value="">Select a class...</option>,
            ...classes.map(cls => (
              <option key={cls.id} value={cls.id}>
                {cls.name} ({cls.students?.length || 0} students)
              </option>
            ))
          ]}
        />
      )}

      {/* Student Selection Checkboxes for Group */}
      {isGroupLesson && getClassStudents().length > 0 && (
        <div className="student-selection-section">
          <h4>Select Students</h4>
          <div className="student-checkboxes">
            {getClassStudents().map(student => (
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
          <p className="selected-count">{selectedStudents.length} selected</p>
        </div>
      )}

      {/* Individual Student Selection */}
      {!isGroupLesson && (
        <FormSelect
          label="Student *"
          value={formData.studentId}
          onChange={e => setFormData({...formData, studentId: e.target.value})}
          required={!isGroupLesson}
          options={[
            <option key="" value="">Select student...</option>,
            ...sortStudentsAlphabetically(students).map(s => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))
          ]}
        />
      )}

      {/* Date, Time, Duration */}
      <div className="form-row">
        <FormInput
          label="Date *"
          type="date"
          value={formData.date}
          onChange={e => setFormData({...formData, date: e.target.value})}
          required
        />
        <FormInput
          label="Time"
          type="time"
          value={formData.time}
          onChange={e => setFormData({...formData, time: e.target.value})}
        />
        <FormInput
          label="Duration (min) *"
          type="number"
          value={formData.duration}
          onChange={e => setFormData({...formData, duration: parseInt(e.target.value)})}
          min="15"
          step="5"
          required
        />
      </div>

      {/* Pay Preview */}
      <div className="form-group">
        <label>Pay Preview</label>
        <div className="pay-display">
          <strong>£{totalPay.toFixed(2)}</strong>
          {isGroupLesson && selectedStudents.length > 0 && (
            <span> total (£{payPerStudent.toFixed(2)} each for {selectedStudents.length} students)</span>
          )}
        </div>
      </div>

      {/* Session Details */}
      <FormTextarea
        label="Topics Covered"
        value={formData.topics}
        onChange={e => setFormData({...formData, topics: e.target.value})}
        rows={2}
      />
      
      <FormTextarea
        label="What Went Well"
        value={formData.wentWell}
        onChange={e => setFormData({...formData, wentWell: e.target.value})}
        rows={2}
      />
      
      <FormTextarea
        label="Struggles/Challenges"
        value={formData.struggles}
        onChange={e => setFormData({...formData, struggles: e.target.value})}
        rows={2}
      />

      {/* Homework */}
      <div className="form-row">
        <div className="form-group" style={{flex: 2}}>
          <label>Homework Set</label>
          <input 
            type="text" 
            value={formData.homework}
            onChange={e => setFormData({...formData, homework: e.target.value})}
            placeholder="e.g., Complete questions 1-10"
          />
        </div>
        <FormInput
          label="Due Date"
          type="date"
          value={formData.homeworkDue}
          onChange={e => setFormData({...formData, homeworkDue: e.target.value})}
        />
      </div>

      <FormTextarea
        label="Notes"
        value={formData.notes}
        onChange={e => setFormData({...formData, notes: e.target.value})}
        rows={2}
      />

      {/* Submit Buttons */}
      <div className="form-actions">
        <Button 
          type="submit" 
          variant="primary"
          onClick={handleSubmit}
          disabled={isGroupLesson && selectedStudents.length < 2}
        >
          {isGroupLesson && selectedStudents.length >= 2 
            ? `Log ${selectedStudents.length} Students (£${totalPay.toFixed(2)} total)` 
            : 'Save Session'}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </Card>
  );
}
