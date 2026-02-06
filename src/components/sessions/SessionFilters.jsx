import { Button } from '../common';
import { getMonthName, sortStudentsAlphabetically } from '../../utils/helpers';

// View mode tabs
export function ViewTabs({ viewMode, onChange }) {
  const tabs = [
    { id: 'monthly', label: 'Monthly' },
    { id: 'date', label: 'Specific Date' },
    { id: 'all', label: 'All Sessions' },
    { id: 'daterange', label: 'Date Range' },
    { id: 'analytics', label: '📊 Analytics' }
  ];

  return (
    <div className="view-tabs">
      {tabs.map(tab => (
        <Button
          key={tab.id}
          type="button"
          variant={viewMode === tab.id ? 'primary' : 'secondary'}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
        </Button>
      ))}
    </div>
  );
}

// Filter controls for sessions
export function SessionFilters({ 
  viewMode,
  selectedMonth,
  onMonthChange,
  selectedDate,
  onDateChange,
  dateRange,
  onDateRangeChange,
  selectedStudent,
  onStudentChange,
  selectedClass,
  onClassChange,
  sortBy,
  onSortChange,
  searchQuery,
  onSearchChange,
  students,
  classes,
  months
}) {
  return (
    <>
      <div className="filters-row">
        {viewMode === 'monthly' && (
          <div className="filter-group">
            <label>Month</label>
            <select value={selectedMonth} onChange={e => onMonthChange(e.target.value)}>
              {months.map(m => {
                const [y, mo] = m.split('-');
                return (
                  <option key={m} value={m}>
                    {getMonthName(mo)} {y}
                  </option>
                );
              })}
            </select>
          </div>
        )}

        {viewMode === 'date' && (
          <div className="filter-group">
            <label>Date</label>
            <input 
              type="date" 
              value={selectedDate} 
              onChange={e => onDateChange(e.target.value)} 
            />
          </div>
        )}
        
        {viewMode === 'daterange' && (
          <>
            <div className="filter-group">
              <label>From</label>
              <input 
                type="date" 
                value={dateRange.from} 
                onChange={e => onDateRangeChange({...dateRange, from: e.target.value})} 
              />
            </div>
            <div className="filter-group">
              <label>To</label>
              <input 
                type="date" 
                value={dateRange.to} 
                onChange={e => onDateRangeChange({...dateRange, to: e.target.value})} 
              />
            </div>
          </>
        )}
        
        <div className="filter-group">
          <label>Student</label>
          <select value={selectedStudent} onChange={e => onStudentChange(e.target.value)}>
            <option value="">All Students</option>
            {sortStudentsAlphabetically(students).map(s => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
        
        <div className="filter-group">
          <label>Class</label>
          <select value={selectedClass} onChange={e => onClassChange(e.target.value)}>
            <option value="">All Classes</option>
            {classes.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        
        <div className="filter-group">
          <label>Sort By</label>
          <select value={sortBy} onChange={e => onSortChange(e.target.value)}>
            <option value="date-desc">Date (newest)</option>
            <option value="date-asc">Date (oldest)</option>
            <option value="student">Student</option>
            <option value="duration">Duration</option>
            <option value="pay">Pay</option>
          </select>
        </div>
      </div>

      <div className="search-row">
        <input 
          type="text" 
          placeholder="Search sessions (topics, notes, student...)" 
          value={searchQuery}
          onChange={e => onSearchChange(e.target.value)}
          className="search-input"
        />
      </div>
    </>
  );
}
