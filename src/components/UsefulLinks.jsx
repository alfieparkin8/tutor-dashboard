import { useState } from 'react';

const defaultLinks = [
  {
    id: '1',
    name: 'Google Classroom',
    url: 'https://classroom.google.com',
    category: 'Platform',
    description: 'Manage classes and assignments'
  },
  {
    id: '2',
    name: 'Dr Frost Maths',
    url: 'https://www.drfrostmaths.com',
    category: 'Maths Resources',
    description: 'Free maths resources and videos'
  },
  {
    id: '3',
    name: 'Maths Genie',
    url: 'https://www.mathsgenie.co.uk',
    category: 'Maths Resources',
    description: 'GCSE and A-Level maths revision'
  },
  {
    id: '4',
    name: 'TES Resources',
    url: 'https://www.tes.com/resources',
    category: 'Teaching Resources',
    description: 'Lesson plans and resources'
  },
  {
    id: '5',
    name: 'Bicen Maths',
    url: 'https://www.bicenmaths.com',
    category: 'Maths Resources',
    description: 'A-Level maths tutorials'
  },
  {
    id: '6',
    name: 'Google Drive',
    url: 'https://drive.google.com',
    category: 'Platform',
    description: 'Store and share files'
  },
  {
    id: '7',
    name: 'Physics & Maths Tutor',
    url: 'https://www.physicsandmathstutor.com',
    category: 'Maths & Physics',
    description: 'Revision notes and past papers'
  },
  {
    id: '8',
    name: 'Exam Solutions',
    url: 'https://www.examsolutions.net',
    category: 'Maths Resources',
    description: 'A-Level maths video tutorials'
  },
  {
    id: '9',
    name: 'Integral Maths',
    url: 'https://integralmaths.org',
    category: 'Maths Resources',
    description: 'MEI maths resources'
  },
  {
    id: '10',
    name: 'Desmos Graphing',
    url: 'https://www.desmos.com/calculator',
    category: 'Tools',
    description: 'Free graphing calculator'
  }
];

function UsefulLinks({ data, updateData }) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [formData, setFormData] = useState({
    name: '',
    url: '',
    category: '',
    description: ''
  });

  // Get links from data or use defaults
  const links = data.usefulLinks || defaultLinks;

  // Get unique categories
  const categories = ['all', ...new Set(links.map(l => l.category))];

  // Filter by category
  const filteredLinks = selectedCategory === 'all' 
    ? links 
    : links.filter(l => l.category === selectedCategory);

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (editingId) {
      updateData('usefulLinks', links.map(l => 
        l.id === editingId ? { ...formData, id: editingId } : l
      ));
    } else {
      const newLink = {
        id: Date.now().toString(),
        ...formData
      };
      updateData('usefulLinks', [...links, newLink]);
    }
    
    resetForm();
    setShowAddForm(false);
  };

  const resetForm = () => {
    setFormData({ name: '', url: '', category: '', description: '' });
    setEditingId(null);
  };

  const startEdit = (link) => {
    setFormData({
      name: link.name,
      url: link.url,
      category: link.category,
      description: link.description || ''
    });
    setEditingId(link.id);
    setShowAddForm(true);
  };

  const deleteLink = (id) => {
    if (confirm('Delete this link?')) {
      updateData('usefulLinks', links.filter(l => l.id !== id));
    }
  };

  const openLink = (url) => {
    window.open(url, '_blank');
  };

  return (
    <div className="useful-links">
      <div className="section-header">
        <h2>🔗 Useful Links</h2>
        <button className="btn btn-primary" onClick={() => setShowAddForm(true)}>+ Add Link</button>
      </div>

      {showAddForm && (
        <form onSubmit={handleSubmit} className="form card">
          <h3>{editingId ? 'Edit Link' : 'Add New Link'}</h3>
          <div className="form-group">
            <label>Name *</label>
            <input 
              type="text" 
              value={formData.name} 
              onChange={e => setFormData({...formData, name: e.target.value})}
              required
              placeholder="e.g., Google Classroom"
            />
          </div>
          <div className="form-group">
            <label>URL *</label>
            <input 
              type="url" 
              value={formData.url} 
              onChange={e => setFormData({...formData, url: e.target.value})}
              required
              placeholder="https://..."
            />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Category</label>
              <input 
                type="text" 
                value={formData.category} 
                onChange={e => setFormData({...formData, category: e.target.value})}
                placeholder="e.g., Maths Resources"
                list="categories"
              />
              <datalist id="categories">
                {categories.filter(c => c !== 'all').map(c => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div className="form-group">
              <label>Description</label>
              <input 
                type="text" 
                value={formData.description} 
                onChange={e => setFormData({...formData, description: e.target.value})}
                placeholder="Brief description..."
              />
            </div>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary">
              {editingId ? 'Save Changes' : 'Add Link'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => { resetForm(); setShowAddForm(false); }}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="class-filters">
        {categories.map(category => (
          <button 
            key={category}
            className={`filter-tab ${selectedCategory === category ? 'active' : ''}`}
            onClick={() => setSelectedCategory(category)}
          >
            {category === 'all' ? 'All' : category}
          </button>
        ))}
      </div>

      <div className="links-grid">
        {filteredLinks.map(link => (
          <div key={link.id} className="link-card" onClick={() => openLink(link.url)}>
            <div className="link-header">
              <h4>{link.name}</h4>
              <span className="link-category">{link.category}</span>
            </div>
            <p className="link-description">{link.description}</p>
            <div className="link-url">{link.url}</div>
            <div className="link-actions" onClick={e => e.stopPropagation()}>
              <button className="btn btn-sm btn-secondary" onClick={() => startEdit(link)}>Edit</button>
              <button className="btn btn-sm btn-danger" onClick={() => deleteLink(link.id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default UsefulLinks;
