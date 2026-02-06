import { useState, useEffect } from 'react';

function Settings({ data, updateData }) {
  const [activeSection, setActiveSection] = useState('general');
  const [googleStatus, setGoogleStatus] = useState(null);
  const [message, setMessage] = useState('');
  
  const settings = data.settings || {
    name: '',
    email: '',
    hourlyRate: 20,
    currency: '£',
    autoSyncGoogle: false,
    defaultSessionDuration: 60,
    accentColor: '#4f46e5' // NEW: User-selectable accent color
  };

  const [formData, setFormData] = useState(settings);

  const checkGoogleStatus = async () => {
    try {
      const response = await fetch('http://localhost:3001/api/google-classroom/status');
      const status = await response.json();
      setGoogleStatus(status);
    } catch (err) {
      setGoogleStatus({ authorized: false, error: 'Server not running' });
    }
  };

  const reauthorizeGoogle = () => {
    window.open('http://localhost:3001/api/google-classroom/auth', '_blank');
    setMessage('Google authorization window opened. Please complete the authorization and return.');
  };

  const saveSettings = (e) => {
    e.preventDefault();
    updateData('settings', formData);
    
    setMessage('Settings saved successfully!');
    setTimeout(() => setMessage(''), 3000);
  };

  const createBackup = async () => {
    try {
      const response = await fetch('http://localhost:3001/api/backup');
      const result = await response.json();
      if (result.success) {
        setMessage(`Backup created: ${result.backup.split('/').pop()}`);
      } else {
        setMessage('Backup failed');
      }
    } catch (err) {
      setMessage('Error creating backup: ' + err.message);
    }
    setTimeout(() => setMessage(''), 5000);
  };

  const exportData = () => {
    const dataStr = JSON.stringify(data, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tutor-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setMessage('Data exported successfully!');
    setTimeout(() => setMessage(''), 3000);
  };

  const importData = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const imported = JSON.parse(event.target.result);
        if (confirm('This will replace ALL your current data. Are you sure?')) {
          // Update each section
          Object.keys(imported).forEach(key => {
            if (key !== 'settings') {
              updateData(key, imported[key]);
            }
          });
          setMessage('Data imported successfully!');
        }
      } catch (err) {
        setMessage('Error importing: Invalid JSON file');
      }
      setTimeout(() => setMessage(''), 5000);
    };
    reader.readAsText(file);
  };

  return (
    <div className="settings">
      <div className="section-header">
        <h2>⚙️ Settings</h2>
      </div>

      {message && (
        <div className="alert alert-success">
          {message}
        </div>
      )}

      <div className="settings-layout">
        <div className="settings-nav">
          <button 
            className={`nav-item ${activeSection === 'general' ? 'active' : ''}`}
            onClick={() => setActiveSection('general')}
          >
            👤 General
          </button>
          <button 
            className={`nav-item ${activeSection === 'google' ? 'active' : ''}`}
            onClick={() => { setActiveSection('google'); checkGoogleStatus(); }}
          >
            🔗 Google Classroom
          </button>
          <button 
            className={`nav-item ${activeSection === 'defaults' ? 'active' : ''}`}
            onClick={() => setActiveSection('defaults')}
          >
            📋 Defaults
          </button>
          <button 
            className={`nav-item ${activeSection === 'data' ? 'active' : ''}`}
            onClick={() => setActiveSection('data')}
          >
            💾 Data Management
          </button>
        </div>

        <div className="settings-content">
          {activeSection === 'general' && (
            <form onSubmit={saveSettings} className="form card">
              <h3>👤 Profile Settings</h3>
              <div className="form-group">
                <label>Your Name</label>
                <input 
                  type="text" 
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  placeholder="e.g., John Smith"
                />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input 
                  type="email" 
                  value={formData.email}
                  onChange={e => setFormData({...formData, email: e.target.value})}
                  placeholder="e.g., john@example.com"
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Currency</label>
                  <select 
                    value={formData.currency}
                    onChange={e => setFormData({...formData, currency: e.target.value})}
                  >
                    <option value="£">£ GBP</option>
                    <option value="$">$ USD</option>
                    <option value="€">€ EUR</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Hourly Rate</label>
                  <input 
                    type="number" 
                    value={formData.hourlyRate}
                    onChange={e => setFormData({...formData, hourlyRate: parseFloat(e.target.value)})}
                    min="1"
                    step="0.5"
                  />
                </div>
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn-primary">Save Settings</button>
              </div>
            </form>
          )}

          {activeSection === 'google' && (
            <div className="card">
              <h3>🔗 Google Classroom Integration</h3>
              
              {googleStatus === null ? (
                <p>Loading Google Classroom status...</p>
              ) : googleStatus.authorized ? (
                <div className="status-box success">
                  <h4>✓ Connected</h4>
                  <p>Google Classroom is authorized and ready.</p>
                  {googleStatus.email && <p>Account: {googleStatus.email}</p>}
                </div>
              ) : (
                <div className="status-box warning">
                  <h4>⚠ Not Connected</h4>
                  <p>Google Classroom authorization required.</p>
                  {googleStatus.error && <p className="error-text">{googleStatus.error}</p>}
                </div>
              )}

              <div className="form-group">
                <label>
                  <input 
                    type="checkbox" 
                    checked={formData.autoSyncGoogle}
                    onChange={e => setFormData({...formData, autoSyncGoogle: e.target.checked})}
                  />
                  Auto-sync with Google Classroom (import assignments automatically)
                </label>
              </div>

              <div className="form-actions">
                <button onClick={reauthorizeGoogle} className="btn btn-primary">
                  {googleStatus?.authorized ? 'Re-authorize Google' : 'Authorize with Google'}
                </button>
                <button onClick={checkGoogleStatus} className="btn btn-secondary">
                  Check Status
                </button>
              </div>

              <div className="info-box">
                <h4>Required Google Permissions:</h4>
                <ul>
                  <li>View your Google Classroom classes</li>
                  <li>View students and coursework</li>
                  <li>Manage coursework and grades</li>
                  <li>View student submissions</li>
                </ul>
                <p>If you're having issues, try re-authorizing with all permissions.</p>
              </div>
            </div>
          )}

          {activeSection === 'defaults' && (
            <form onSubmit={saveSettings} className="form card">
              <h3>📋 Default Values</h3>
              <div className="form-row">
                <div className="form-group">
                  <label>Default Session Duration (minutes)</label>
                  <select 
                    value={formData.defaultSessionDuration}
                    onChange={e => setFormData({...formData, defaultSessionDuration: parseInt(e.target.value)})}
                  >
                    <option value={30}>30 minutes</option>
                    <option value={45}>45 minutes</option>
                    <option value={60}>60 minutes</option>
                    <option value={90}>90 minutes</option>
                    <option value={120}>120 minutes</option>
                  </select>
                </div>
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn-primary">Save Defaults</button>
              </div>
            </form>
          )}

          {activeSection === 'data' && (
            <div className="card">
              <h3>💾 Data Management</h3>
              
              <div className="data-section">
                <h4>Backup</h4>
                <p>Create a backup of all your data on the server.</p>
                <button onClick={createBackup} className="btn btn-primary">
                  Create Server Backup
                </button>
              </div>

              <div className="data-section">
                <h4>Export</h4>
                <p>Download all your data as a JSON file.</p>
                <button onClick={exportData} className="btn btn-secondary">
                  Export to File
                </button>
              </div>

              <div className="data-section">
                <h4>Import</h4>
                <p>Import data from a previous backup file.</p>
                <input 
                  type="file" 
                  accept=".json" 
                  onChange={importData}
                  className="file-input"
                />
              </div>

              <div className="data-section danger-zone">
                <h4>⚠️ Danger Zone</h4>
                <p>Data stats:</p>
                <ul>
                  <li>{data.students?.length || 0} students</li>
                  <li>{data.classes?.length || 0} classes</li>
                  <li>{data.sessions?.length || 0} sessions</li>
                  <li>{data.homework?.length || 0} homework items</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Settings;
