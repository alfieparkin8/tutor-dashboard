import { useState, useEffect } from 'react';
import Dashboard from './components/Dashboard';
import Students from './components/Students';
import Classes from './components/Classes';
import Sessions from './components/sessions';
import HomeworkAndMarking from './components/HomeworkAndMarking';
import Calendar from './components/Calendar';
import Progress from './components/Progress';
import UsefulLinks from './components/UsefulLinks';
import Settings from './components/Settings';
import { useApiStorage } from './hooks/useApiStorage';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sessionInitialData, setSessionInitialData] = useState(null);
  const [editClassId, setEditClassId] = useState(null);
  const [homeworkSession, setHomeworkSession] = useState(null);
  const { data, updateData, updateMultiple, loading, error } = useApiStorage();

  const tabs = [
    { id: 'dashboard', label: '📊 Dashboard', icon: '📊' },
    { id: 'students', label: '👥 Students', icon: '👥' },
    { id: 'classes', label: '🎓 Classes', icon: '🎓' },
    { id: 'sessions', label: '📅 Sessions', icon: '📅' },
    { id: 'homework', label: '📝 Homework', icon: '📝' },
    { id: 'calendar', label: '📅 Calendar', icon: '🗓️' },
    { id: 'progress', label: '📈 Progress', icon: '📈' },
    { id: 'links', label: '🔗 Links', icon: '🔗' },
    { id: 'settings', label: '⚙️ Settings', icon: '⚙️' },
  ];

  const handleLogSession = (initialData = null) => {
    setSessionInitialData(initialData);
    setActiveTab('sessions');
  };

  const handleEditClass = (classId) => {
    setEditClassId(classId);
    setActiveTab('classes');
  };

  const handleAddHomework = (session) => {
    setHomeworkSession(session);
    setActiveTab('homework');
  };

  if (loading) {
    return (
      <div className="app loading">
        <div className="loading-spinner">Loading...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app error">
        <div className="error-message">
          <h2>Error loading data</h2>
          <p>{error}</p>
          <p>Make sure the server is running: <code>npm run server</code></p>
        </div>
      </div>
    );
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard data={data} updateData={updateData} setActiveTab={setActiveTab} />;
      case 'students':
        return <Students data={data} updateData={updateData} updateMultiple={updateMultiple} />;
      case 'classes':
        return <Classes data={data} updateData={updateData} initialClassId={editClassId} onEditComplete={() => setEditClassId(null)} />;
      case 'sessions':
        return <Sessions data={data} updateData={updateData} initialData={sessionInitialData} />;
      case 'homework':
        return <HomeworkAndMarking data={data} updateData={updateData} initialSession={homeworkSession} onComplete={() => setHomeworkSession(null)} />;
      case 'calendar':
        return <Calendar data={data} updateData={updateData} onLogSession={handleLogSession} onEditClass={handleEditClass} />;
      case 'progress':
        return <Progress data={data} updateData={updateData} />;
      case 'links':
        return <UsefulLinks data={data} updateData={updateData} />;
      case 'settings':
        return <Settings data={data} updateData={updateData} />;
      default:
        return <Dashboard data={data} updateData={updateData} setActiveTab={setActiveTab} />;
    }
  };

  return (
    <div className="app">
      <nav className="sidebar">
        <div className="logo">
          <h1>🎓 Tutor Manager</h1>
        </div>
        <div className="nav-tabs">
          {tabs.map(tab => (
            <button
              key={tab.id}
              className={`nav-tab ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => {
                setActiveTab(tab.id);
                if (tab.id !== 'sessions') {
                  setSessionInitialData(null); // Clear initial data when leaving sessions
                }
              }}
            >
              <span className="tab-icon">{tab.icon}</span>
              <span className="tab-label">{tab.label.split(' ')[1]}</span>
            </button>
          ))}
        </div>
      </nav>
      <main className="main-content">
        {renderContent()}
      </main>
    </div>
  );
}

export default App;
