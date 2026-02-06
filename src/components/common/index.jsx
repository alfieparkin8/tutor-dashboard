// Reusable button component
export function Button({ children, variant = 'primary', size = 'md', onClick, disabled, type = 'button', className = '' }) {
  const baseClasses = 'btn';
  const variantClasses = {
    primary: 'btn-primary',
    secondary: 'btn-secondary',
    danger: 'btn-danger',
    success: 'btn-success',
    warning: 'btn-warning'
  };
  const sizeClasses = {
    sm: 'btn-sm',
    md: '',
    lg: 'btn-lg'
  };
  
  const classes = `${baseClasses} ${variantClasses[variant] || variantClasses.primary} ${sizeClasses[size]} ${className}`;
  
  return (
    <button type={type} className={classes} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

// Card component
export function Card({ children, className = '' }) {
  return <div className={`card ${className}`}>{children}</div>;
}

// Form input component
export function FormInput({ label, type = 'text', value, onChange, required, placeholder, min, step, list }) {
  return (
    <div className="form-group">
      {label && <label>{label}</label>}
      <input
        type={type}
        value={value}
        onChange={onChange}
        required={required}
        placeholder={placeholder}
        min={min}
        step={step}
        list={list}
      />
    </div>
  );
}

// Form select component
export function FormSelect({ label, value, onChange, options, required }) {
  return (
    <div className="form-group">
      {label && <label>{label}</label>}
      <select value={value} onChange={onChange} required={required}>
        {options}
      </select>
    </div>
  );
}

// Form textarea component
export function FormTextarea({ label, value, onChange, rows = 2, placeholder }) {
  return (
    <div className="form-group">
      {label && <label>{label}</label>}
      <textarea value={value} onChange={onChange} rows={rows} placeholder={placeholder} />
    </div>
  );
}

// Modal component
export function Modal({ isOpen, onClose, title, children }) {
  if (!isOpen) return null;
  
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        {title && <h3>{title}</h3>}
        {children}
      </div>
    </div>
  );
}

// Badge component
export function Badge({ children, variant = 'default' }) {
  const classes = {
    default: 'badge',
    success: 'badge badge-success',
    warning: 'badge badge-warning',
    danger: 'badge badge-danger'
  };
  return <span className={classes[variant] || classes.default}>{children}</span>;
}

// Empty state component
export function EmptyState({ message }) {
  return <p className="empty-state">{message}</p>;
}

// Loading spinner
export function LoadingSpinner() {
  return <div className="loading-spinner">Loading...</div>;
}

// Section header
export function SectionHeader({ title, children }) {
  return (
    <div className="section-header">
      <h2>{title}</h2>
      {children}
    </div>
  );
}

// Stats card
export function StatsCard({ value, label, highlight = false }) {
  return (
    <div className={`pay-card ${highlight ? 'highlight' : ''}`}>
      <div className="pay-value">{value}</div>
      <div className="pay-label">{label}</div>
    </div>
  );
}
