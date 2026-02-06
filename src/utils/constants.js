// Subject colors for calendar and UI
export const SUBJECT_COLORS = {
  'Mathematics': '#3b82f6',        // Bright Blue
  'Further Mathematics': '#8b5cf6', // Purple
  'Physics': '#1e40af',             // Dark Blue
  'Chemistry': '#06b6d4',           // Cyan
  'Spanish': '#ef4444',             // Red
  'French': '#f97316',              // Orange
  'Biology': '#22c55e',             // Green
  'English': '#6366f1',             // Indigo
  'History': '#a855f7',             // Violet
  'Geography': '#14b8a6',           // Teal
  'Other': '#6b7280'                // Gray
};

export function getSubjectColor(subjects) {
  if (!subjects || subjects.length === 0) return SUBJECT_COLORS['Other'];
  return SUBJECT_COLORS[subjects[0]] || SUBJECT_COLORS['Other'];
}

// Days and months
export const DAYS_OF_WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// Session duration options
export const DURATION_OPTIONS = [
  { value: 30, label: '30 minutes' },
  { value: 45, label: '45 minutes' },
  { value: 60, label: '1 hour' },
  { value: 90, label: '1 hour 30 minutes' },
  { value: 120, label: '2 hours' },
  { value: 'custom', label: 'Custom...' }
];

// Year groups
export const YEAR_GROUPS = [
  'Year 1', 'Year 2', 'Year 3', 'Year 4', 'Year 5', 'Year 6',
  'Year 7', 'Year 8', 'Year 9', 'Year 10', 'Year 11',
  'Year 12', 'Year 13',
  'University Year 1', 'University Year 2', 'University Year 3', 'University Year 4',
  'Adult'
];

// Subjects list
export const SUBJECTS_LIST = [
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

// Exam boards
export const EXAM_BOARDS = ['AQA', 'Edexcel', 'OCR', 'WJEC', 'CIE'];

// Levels
export const LEVELS = ['Primary', 'KS3', 'GCSE', 'A-Level', 'University', 'Adult'];

// Default app data structure
export const DEFAULT_DATA = {
  students: [],
  classes: [],
  sessions: [],
  homework: [],
  marking: [],
  parentComms: [],
  payments: [],
  resources: [],
  exams: [],
  settings: {
    name: '',
    email: '',
    hourlyRate: 20,
    currency: '£',
    autoSyncGoogle: false,
    defaultSessionDuration: 60
  },
  scheduleExceptions: {},
  oneOffSessions: []
};

// Hourly rate default
export const DEFAULT_HOURLY_RATE = 20;
