# Tutor Manager - React App

A visual tutor management system to track students, sessions, homework, marking and more.

## 🚀 Getting Started

### Install Dependencies
Inside the tutor-dashboard folder, inside a terminal, run the following command:

```bash
npm install
```

### Run the App (Full Stack)
Open the START.bat file. This will build the app and start the server at `http://localhost:3001`

## 💾 Data Storage

Data is now saved to a **JSON file on your system** (`data/tutor-data.json`).
- ✅ Persists even if browser cache is cleared
- ✅ Can be backed up manually
- ✅ Automatic backups on request
- ⚠️ Data is stored locally on your machine only

### Backup Your Data
Visit: `http://localhost:3001/api/backup`

Or manually copy: `tutor-dashboard/data/tutor-data.json`

## 📱 Features

### 📊 Dashboard
- Daily schedule overview
- Urgent items (homework due, marking overdue)
- Homework status
- Quick action buttons
- Stats at a glance

### 👥 Students
- Add and manage students
- View student profiles with contact info
- Log sessions with topics, what went well, struggles
- Automatic homework tracking from session logs
- **Delete students** (with all their data)
- Session history with full details

### 🎓 Classes
- Create group classes
- **Multiple schedules per class** (e.g., Mon & Wed at 4pm)
- **Select students when creating class**
- Add/remove students from classes
- **Delete classes**
- Subject dropdown (same as students)
- Flexible duration (30min to 2+ hours)

### 📝 Homework & Marking (Combined)
- Set homework for any student
- Track status: Pending → Submitted → Marked
- **Filter by class/subject**
- See days remaining until due date
- Color-coded urgency (overdue = red)
- Mark as submitted/marked
- Delete homework items

### 📈 Progress
- Sessions by month (visual bar chart)
- **Homework by Subject** table
- Student activity levels
- **Share Update** - Generate email templates per student
- Payment summaries

### 📚 Resources
- Store teaching materials with links
- **Upload files** (PDFs, docs, images)
- Filter by subject and type
- Download uploaded files

## 🔗 Google Classroom Integration

To link with Google Classroom, you need to set up OAuth 2.0:

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable the Google Classroom API
4. Go to Credentials → Create Credentials → OAuth 2.0 Client ID
5. Configure consent screen (External user type)
6. Add scopes: `classroom.courses.readonly`, `classroom.rosters.readonly`
7. Add authorized redirect URI: `http://localhost:3001/auth/google/callback`
8. Download client credentials
9. Save to `tutor-dashboard/config/google-credentials.json`

## 🎨 Color Coding

- 🔴 Red = Urgent/Overdue/Danger
- 🟡 Yellow = Warning/Soon
- 🟢 Green = Success/Complete/Good
- 🔵 Blue = Info/Neutral

## 📱 Mobile Responsive

The app works on mobile devices. The sidebar collapses to icons on small screens.

## 🔄 Workflow

1. **Morning**: Check Dashboard for today's schedule
2. **Before Session**: Click student → review last session
3. **After Session**: Log Session → topics, homework, notes
4. **Evening**: Check Homework tab
5. **Weekly**: Review Progress tab

## 🆘 Troubleshooting

**"Error loading data"**
- Make sure the server is running: `npm run server`
- Check that port 3001 is available

**Data not saving**
- Check `tutor-dashboard/data/` directory exists
- Check file permissions

**Build errors**
- Delete `node_modules` and run `npm install` again
