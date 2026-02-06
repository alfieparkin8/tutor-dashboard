import express from 'express';
import fs from 'fs/promises';
import path from 'path';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { google } from 'googleapis';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3001;
const DATA_DIR = path.join(__dirname, 'data');

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.static('dist'));

const DATA_FILE = path.join(DATA_DIR, 'tutor-data.json');
const GOOGLE_CREDENTIALS_FILE = path.join(DATA_DIR, 'google-credentials.json');
const TOKENS_FILE = path.join(DATA_DIR, 'google-tokens.json');

const defaultData = {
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
    currency: '£'
  }
};

// Google OAuth2 client
let oauth2Client = null;

async function initOAuthClient() {
  try {
    const credentials = JSON.parse(await fs.readFile(GOOGLE_CREDENTIALS_FILE, 'utf8'));
    const { client_id, client_secret } = credentials.web || credentials.installed;
    
    oauth2Client = new google.auth.OAuth2(
      client_id,
      client_secret,
      `http://localhost:${PORT}/auth/google/callback`
    );
    
    // Load saved tokens if they exist
    try {
      const tokens = JSON.parse(await fs.readFile(TOKENS_FILE, 'utf8'));
      oauth2Client.setCredentials(tokens);
      console.log('✓ Google tokens loaded');
    } catch (err) {
      console.log('ℹ No saved tokens found - authorization required');
    }
    
    return true;
  } catch (err) {
    console.error('Failed to initialize OAuth client:', err.message);
    return false;
  }
}

async function ensureDataDir() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch (err) {
    console.error('Error creating data directory:', err);
  }
}

/**
 * UPDATED FUNCTION: Handles corrupt JSON gracefully
 */
async function loadData() {
  try {
    await ensureDataDir();
    const data = await fs.readFile(DATA_FILE, 'utf8');
    
    // Check if file is empty
    if (!data.trim()) {
        console.log('⚠ Data file was empty, resetting to defaults');
        await saveData(defaultData);
        return defaultData;
    }

    return JSON.parse(data);
  } catch (err) {
    // 1. If file is missing (ENOENT), create new one
    if (err.code === 'ENOENT') {
      await saveData(defaultData);
      return defaultData;
    } 
    
    // 2. If JSON is invalid (SyntaxError), backup and reset
    if (err instanceof SyntaxError) {
      console.error('⚠ CORRUPT DATA DETECTED:', err.message);
      
      // Rename the bad file so you don't lose it entirely
      const corruptFile = DATA_FILE + '.corrupt-' + Date.now();
      try {
        await fs.rename(DATA_FILE, corruptFile);
        console.log(`ℹ Moved corrupt file to: ${corruptFile}`);
      } catch (renameErr) {
        console.error('Failed to rename corrupt file:', renameErr);
      }

      // Reset to defaults
      console.log('↻ Resetting system to default data');
      await saveData(defaultData);
      return defaultData;
    }

    // 3. Any other error (permissions, etc), crash loud so we know
    throw err;
  }
}

async function saveData(data) {
  await ensureDataDir();
  // Write to temp file first, then rename for atomic operation
  const tempFile = DATA_FILE + '.tmp';
  await fs.writeFile(tempFile, JSON.stringify(data, null, 2));
  await fs.rename(tempFile, DATA_FILE);
}

async function saveTokens(tokens) {
  await fs.writeFile(TOKENS_FILE, JSON.stringify(tokens, null, 2));
}

// Get all data
app.get('/api/data', async (req, res) => {
  try {
    const data = await loadData();
    res.json(data);
  } catch (err) {
    console.error('❌ FATAL ERROR loading data:', err); // Added logging
    res.status(500).json({ error: err.message });
  }
});

// Update data
app.post('/api/data', async (req, res) => {
  try {
    await saveData(req.body);
    res.json({ success: true });
  } catch (err) {
    console.error('❌ Error saving data:', err);
    res.status(500).json({ error: err.message });
  }
});

// Backup endpoint
app.get('/api/backup', async (req, res) => {
  try {
    const data = await loadData();
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFile = path.join(DATA_DIR, `backup-${timestamp}.json`);
    await fs.writeFile(backupFile, JSON.stringify(data, null, 2));
    res.json({ success: true, backup: backupFile });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Check Google Classroom status
app.get('/api/google-classroom/status', async (req, res) => {
  try {
    const credentialsExist = await fs.access(GOOGLE_CREDENTIALS_FILE).then(() => true).catch(() => false);
    const tokensExist = await fs.access(TOKENS_FILE).then(() => true).catch(() => false);
    
    res.json({
      configured: credentialsExist,
      authorized: tokensExist && oauth2Client?.credentials?.access_token,
      message: tokensExist 
        ? 'Google Classroom connected and ready' 
        : credentialsExist 
          ? 'Credentials found - authorization required'
          : 'No credentials found'
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Generate OAuth URL
app.get('/api/google-classroom/auth', async (req, res) => {
  if (!oauth2Client) {
    return res.status(400).json({ error: 'OAuth client not initialized' });
  }
  
  const url = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: [
      'https://www.googleapis.com/auth/classroom.courses.readonly',
      'https://www.googleapis.com/auth/classroom.rosters.readonly',
      'https://www.googleapis.com/auth/classroom.coursework.students.readonly',
      'https://www.googleapis.com/auth/classroom.profile.emails'
    ],
    prompt: 'consent'
  });
  
  res.json({ url });
});

// OAuth callback
app.get('/auth/google/callback', async (req, res) => {
  const { code, error } = req.query;
  
  if (error) {
    return res.send(`<h1>Authorization Failed</h1><p>Error: ${error}</p><a href="http://localhost:3456">Go back to app</a>`);
  }
  
  if (!code) {
    return res.send('<h1>No authorization code received</h1><a href="http://localhost:3456">Go back to app</a>');
  }
  
  try {
    const { tokens } = await oauth2Client.getToken(code);
    await saveTokens(tokens);
    oauth2Client.setCredentials(tokens);
    
    res.send(`
      <h1>✅ Authorization Successful!</h1>
      <p>You can now close this window and return to the Tutor Manager app.</p>
      <script>window.close(); setTimeout(() => window.location.href = 'http://localhost:3456', 2000);</script>
    `);
  } catch (err) {
    res.send(`<h1>Authorization Error</h1><p>${err.message}</p><a href="http://localhost:3456">Go back to app</a>`);
  }
});

// Import from Google Classroom
app.post('/api/google-classroom/import', async (req, res) => {
  try {
    const { type } = req.body;
    
    if (!oauth2Client?.credentials?.access_token) {
      return res.status(401).json({ 
        error: 'Not authorized', 
        needsAuth: true,
        authUrl: '/api/google-classroom/auth'
      });
    }
    
    const classroom = google.classroom({ version: 'v1', auth: oauth2Client });
    const data = await loadData();
    
    let imported = { students: [], classes: [], homework: [] };
    
    // Fetch all courses
    const coursesRes = await classroom.courses.list({ pageSize: 100 });
    const courses = coursesRes.data.courses || [];
    
    for (const course of courses) {
      // Import Classes
      if (type === 'classes' || type === 'all') {
        const existingClass = data.classes.find(c => c.googleId === course.id);
        if (!existingClass) {
          const newClass = {
            id: Date.now().toString() + Math.random().toString(),
            googleId: course.id,
            name: course.name,
            subjects: [course.subject || 'Other'],
            level: course.gradeLevel || '',
            schedules: [],
            students: [],
            createdAt: new Date().toISOString()
          };
          data.classes.push(newClass);
          imported.classes.push(newClass);
        }
      }
      
      // Fetch students for this course
      const studentsRes = await classroom.courses.students.list({ courseId: course.id, pageSize: 100 });
      const students = studentsRes.data.students || [];
      
      for (const student of students) {
        const profile = student.profile;
        
        // Import Students
        if (type === 'students' || type === 'all') {
          const existingStudent = data.students.find(s => s.googleId === profile.id);
          if (!existingStudent) {
            const newStudent = {
              id: Date.now().toString() + Math.random().toString(),
              googleId: profile.id,
              name: profile.name.fullName,
              subjects: [course.subject || 'Other'],
              level: course.gradeLevel || '',
              email: profile.emailAddress || '',
              yearGroup: '',
              examBoard: '',
              notes: `Imported from Google Classroom: ${course.name}`,
              rate: '20',
              status: 'active',
              createdAt: new Date().toISOString()
            };
            data.students.push(newStudent);
            imported.students.push(newStudent);
          }
        }
        
        // Link student to class
        if (type === 'classes' || type === 'all') {
          const classIndex = data.classes.findIndex(c => c.googleId === course.id);
          const studentIndex = data.students.findIndex(s => s.googleId === profile.id);
          if (classIndex >= 0 && studentIndex >= 0) {
            if (!data.classes[classIndex].students.includes(data.students[studentIndex].id)) {
              data.classes[classIndex].students.push(data.students[studentIndex].id);
            }
          }
        }
      }
      
      // Import Homework/Coursework
      if (type === 'homework' || type === 'all') {
        const courseworkRes = await classroom.courses.courseWork.list({ courseId: course.id, pageSize: 100 });
        const coursework = courseworkRes.data.courseWork || [];
        
        for (const work of coursework) {
          const existingWork = data.homework.find(h => h.googleId === work.id);
          if (!existingWork) {
            // Get all students in course to create homework entries
            for (const student of students) {
              const studentData = data.students.find(s => s.googleId === student.profile.id);
              if (studentData) {
                const newHomework = {
                  id: Date.now().toString() + Math.random().toString(),
                  googleId: work.id,
                  studentId: studentData.id,
                  studentName: studentData.name,
                  task: work.title + (work.description ? `: ${work.description.substring(0, 100)}` : ''),
                  setDate: work.creationTime ? work.creationTime.split('T')[0] : new Date().toISOString().split('T')[0],
                  dueDate: work.dueDate ? `${work.dueDate.year}-${String(work.dueDate.month).padStart(2, '0')}-${String(work.dueDate.day).padStart(2, '0')}` : '',
                  status: 'pending',
                  courseName: course.name
                };
                data.homework.push(newHomework);
                imported.homework.push(newHomework);
              }
            }
          }
        }
      }
    }
    
    await saveData(data);
    
    res.json({
      success: true,
      imported: {
        students: imported.students.length,
        classes: imported.classes.length,
        homework: imported.homework.length
      },
      details: imported
    });
    
  } catch (err) {
    console.error('Import error:', err);
    res.status(500).json({ error: err.message, details: err.response?.data });
  }
});

// Start server
app.listen(PORT, async () => {
  console.log(`🎓 Tutor Manager Server running on http://localhost:${PORT}`);
  console.log(`📁 Data directory: ${DATA_DIR}`);
  
  const oauthInitialized = await initOAuthClient();
  if (oauthInitialized) {
    console.log('✓ Google OAuth client initialized');
  } else {
    console.log('⚠ Google OAuth not configured - add google-credentials.json to enable Classroom integration');
  }
  
  console.log(`\n📚 To use Google Classroom:`);
  console.log(`   1. Visit http://localhost:${PORT}/api/google-classroom/status`);
  console.log(`   2. Click "Authorize with Google" in the app`);
  console.log(`   3. Import students, classes, and homework!`);
});
