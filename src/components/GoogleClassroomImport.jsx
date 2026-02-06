import { useState, useEffect } from 'react';

function GoogleClassroomImport({ data, updateData, importType }) {
  const [importing, setImporting] = useState(false);
  const [status, setStatus] = useState(null);
  const [showStatus, setShowStatus] = useState(false);
  const [authWindow, setAuthWindow] = useState(null);

  // Check status on mount
  useEffect(() => {
    checkStatus();
    
    // Poll for auth completion
    const interval = setInterval(() => {
      if (authWindow && authWindow.closed) {
        setAuthWindow(null);
        checkStatus().then(newStatus => {
          if (newStatus?.authorized) {
            // Auth completed, auto-import
            handleImport(true);
          }
        });
      }
    }, 1000);
    
    return () => clearInterval(interval);
  }, [authWindow]);

  const checkStatus = async () => {
    try {
      const response = await fetch('http://localhost:3001/api/google-classroom/status');
      const data = await response.json();
      setStatus(data);
      setShowStatus(true);
      return data;
    } catch (err) {
      setStatus({ configured: false, authorized: false, message: 'Server not running' });
      setShowStatus(true);
      return null;
    }
  };

  const startAuth = async () => {
    try {
      const response = await fetch('http://localhost:3001/api/google-classroom/auth');
      const data = await response.json();
      
      if (data.url) {
        const popup = window.open(data.url, 'googleAuth', 'width=600,height=700');
        setAuthWindow(popup);
      }
    } catch (err) {
      alert('Failed to start authorization: ' + err.message);
    }
  };

  const handleImport = async (skipAuthCheck = false) => {
    setImporting(true);
    console.log(`Starting ${importType} import from Google Classroom...`);
    
    try {
      // Check status first
      const statusCheck = await checkStatus();
      if (!statusCheck) {
        alert('Cannot connect to server');
        setImporting(false);
        return;
      }
      
      // If not authorized, start auth flow
      if (!statusCheck.authorized && !skipAuthCheck) {
        console.log('Not authorized, starting OAuth flow...');
        await startAuth();
        setImporting(false);
        return;
      }
      
      // Do the import
      const response = await fetch('http://localhost:3001/api/google-classroom/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: importType })
      });
      
      const result = await response.json();
      
      if (response.status === 401 && result.needsAuth) {
        console.log('Server says auth required, starting OAuth...');
        await startAuth();
        setImporting(false);
        return;
      }
      
      if (!response.ok) {
        throw new Error(result.error || 'Import failed');
      }
      
      console.log('Import result:', result);
      
      // Show success message
      let message = '';
      if (importType === 'students') {
        message = `Imported ${result.imported.students} students from Google Classroom!`;
      } else if (importType === 'classes') {
        message = `Imported ${result.imported.classes} classes! Click OK to refresh.`;
      } else if (importType === 'homework') {
        message = `Imported ${result.imported.homework} homework assignments! Click OK to refresh.`;
      } else {
        message = `Imported: ${result.imported.students} students, ${result.imported.classes} classes, ${result.imported.homework} assignments. Click OK to refresh.`;
      }
      
      alert(message);
      
      // Reload page to refresh all data
      window.location.reload();
      
    } catch (err) {
      console.error('Import error:', err);
      alert('Import error: ' + err.message);
    } finally {
      setImporting(false);
    }
  };

  const getButtonText = () => {
    if (importing) return 'Importing...';
    if (status?.authorized) {
      switch(importType) {
        case 'students': return '📥 Import Students';
        case 'classes': return '📥 Import Classes';
        case 'homework': return '📥 Import Assignments';
        default: return '📥 Import from Google Classroom';
      }
    }
    return '🔐 Authorize with Google';
  };

  return (
    <div className="google-classroom-import">
      <h4>🔗 Google Classroom</h4>
      <div className="import-controls">
        <button 
          className="btn btn-secondary"
          onClick={() => handleImport()}
          disabled={importing}
        >
          {getButtonText()}
        </button>
        <button className="btn btn-sm" onClick={checkStatus}>
          Check Status
        </button>
      </div>
      {showStatus && status && (
        <div className={`status-message ${status.authorized ? 'success' : status.configured ? 'warning' : 'error'}`}>
          {status.message}
          {status.authorized && <span> ✓ Ready to import</span>}
        </div>
      )}
    </div>
  );
}

export default GoogleClassroomImport;
