import { useState, useRef } from 'react';

function formatDate(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-GB');
}

function Resources({ data, updateData }) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    subject: '',
    topic: '',
    type: 'worksheet',
    link: '',
    notes: ''
  });
  const fileInputRef = useRef(null);

  const handleAddResource = (e) => {
    e.preventDefault();
    const newResource = {
      id: Date.now().toString(),
      ...formData,
      createdAt: new Date().toISOString()
    };
    updateData('resources', prev => [...prev, newResource]);
    setFormData({ title: '', subject: '', topic: '', type: 'worksheet', link: '', notes: '' });
    setShowAddForm(false);
  };

  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files);
    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const newResource = {
          id: Date.now().toString() + Math.random().toString(),
          title: file.name.replace(/\.[^/.]+$/, ''),
          subject: '',
          topic: '',
          type: 'file',
          fileName: file.name,
          fileData: event.target.result,
          notes: 'Uploaded file',
          uploadedAt: new Date().toISOString()
        };
        updateData('resources', prev => [...prev, newResource]);
      };
      reader.readAsDataURL(file);
    });
  };

  const deleteResource = (id) => {
    updateData('resources', prev => prev.filter(r => r.id !== id));
  };

  const subjects = [...new Set(data.resources.map(r => r.subject).filter(Boolean))];
  const types = ['worksheet', 'past-paper', 'notes', 'video', 'link', 'file', 'other'];

  const [filterSubject, setFilterSubject] = useState('all');
  const [filterType, setFilterType] = useState('all');

  const filteredResources = data.resources.filter(r => {
    const subjectMatch = filterSubject === 'all' || r.subject === filterSubject;
    const typeMatch = filterType === 'all' || r.type === filterType;
    return subjectMatch && typeMatch;
  });

  return (
    <div className="resources">
      <div className="section-header">
        <h2>📚 Resources</h2>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="btn btn-secondary" onClick={() => fileInputRef.current?.click()}>
            📁 Upload Files
          </button>
          <button className="btn btn-primary" onClick={() => setShowAddForm(true)}>+ Add Resource</button>
        </div>
      </div>

      <input
        type="file"
        ref={fileInputRef}
        style={{ display: 'none' }}
        multiple
        onChange={handleFileUpload}
      />

      {showAddForm && (
        <form onSubmit={handleAddResource} className="form card">
          <h3>Add New Resource</h3>
          <div className="form-row">
            <div className="form-group">
              <label>Title</label>
              <input type="text" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} required />
            </div>
            <div className="form-group">
              <label>Type</label>
              <select value={formData.type} onChange={e => setFormData({...formData, type: e.target.value})}>
                <option value="worksheet">Worksheet</option>
                <option value="past-paper">Past Paper</option>
                <option value="notes">Notes</option>
                <option value="video">Video</option>
                <option value="link">Link</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Subject</label>
              <input type="text" value={formData.subject} onChange={e => setFormData({...formData, subject: e.target.value})} placeholder="e.g., Mathematics" />
            </div>
            <div className="form-group">
              <label>Topic</label>
              <input type="text" value={formData.topic} onChange={e => setFormData({...formData, topic: e.target.value})} placeholder="e.g., Quadratic Equations" />
            </div>
          </div>
          <div className="form-group">
            <label>Link/Location</label>
            <input type="text" value={formData.link} onChange={e => setFormData({...formData, link: e.target.value})} placeholder="URL or file path" />
          </div>
          <div className="form-group">
            <label>Notes</label>
            <textarea value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} rows="2" />
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary">Add Resource</button>
            <button type="button" className="btn btn-secondary" onClick={() => setShowAddForm(false)}>Cancel</button>
          </div>
        </form>
      )}

      <div className="resource-filters">
        <select value={filterSubject} onChange={e => setFilterSubject(e.target.value)}>
          <option value="all">All Subjects</option>
          {subjects.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={filterType} onChange={e => setFilterType(e.target.value)}>
          <option value="all">All Types</option>
          {types.map(t => <option key={t} value={t}>{t.replace('-', ' ')}</option>)}
        </select>
      </div>

      <div className="resource-list">
        {filteredResources.length === 0 ? (
          <p className="empty-state">No resources yet. Add your first teaching resource!</p>
        ) : (
          filteredResources.map(resource => (
            <div key={resource.id} className="resource-card">
              <div className="resource-header">
                <h4>{resource.title}</h4>
                <span className={`type-badge ${resource.type}`}>{resource.type}</span>
              </div>
              <div className="resource-meta">
                {resource.subject && <span>{resource.subject}</span>}
                {resource.topic && <span>• {resource.topic}</span>}
                {resource.uploadedAt && <span>• Added {formatDate(resource.uploadedAt)}</span>}
              </div>
              {resource.link && (
                <a href={resource.link} target="_blank" rel="noopener noreferrer" className="resource-link">
                  Open Resource →
                </a>
              )}
              {resource.fileData && (
                <a href={resource.fileData} download={resource.fileName} className="resource-link">
                  Download File →
                </a>
              )}
              {resource.notes && <p className="resource-notes">{resource.notes}</p>}
              <button className="btn btn-sm btn-danger" onClick={() => deleteResource(resource.id)}>Delete</button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default Resources;
