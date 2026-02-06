import { Button, Badge } from '../common';
import { formatDateUK, formatTime, formatCurrency } from '../../utils/helpers';

// ============================================
// SESSION TABLE - Displays grouped sessions
// ============================================
// Each row represents a "session slot" (date + time + class)
// Groups show "👥 Group - ClassName (N students)"
// Individuals show the student's name
// ============================================

export function SessionTable({ 
  groupedSessions, 
  classes,
  homework,
  onEdit, 
  onDelete,
  onDeleteGroup,
  onTogglePaid,
  onMarkGroupPaid,
  onAddHomework
}) {
  if (groupedSessions.length === 0) {
    return <p className="empty-state">No sessions found</p>;
  }

  return (
    <div className="session-table-wrapper">
      <table className="session-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Type</th>
            <th>Time</th>
            <th>Duration</th>
            <th>Topics</th>
            <th>Pay</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {groupedSessions.map(group => (
            <SessionRow
              key={group.key}
              group={group}
              classes={classes}
              homework={homework}
              onEdit={onEdit}
              onDelete={onDelete}
              onDeleteGroup={onDeleteGroup}
              onTogglePaid={onTogglePaid}
              onMarkGroupPaid={onMarkGroupPaid}
              onAddHomework={onAddHomework}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Individual row component for better readability
function SessionRow({ group, classes, homework, onEdit, onDelete, onDeleteGroup, onTogglePaid, onMarkGroupPaid, onAddHomework }) {
  const studentCount = group.studentRecords.length;
  
  // Get class name if it's a group
  const className = group.isGroup 
    ? (classes.find(c => c.id === group.classId)?.name || 'Unknown Class')
    : null;

  // Check if this group has linked homework
  const hasLinkedHomework = homework?.some(h => 
    group.studentRecords.some(s => 
      h.linkedSessionId === s.id || 
      (h.studentId === s.studentId && h.setDate === s.date)
    )
  );

  // Get status display
  const getStatusBadge = () => {
    if (group.allPaid) {
      return <Badge variant="success">✓ All Paid</Badge>;
    } else if (group.anyPaid) {
      return <Badge variant="warning">Partially Paid</Badge>;
    } else {
      return <Badge>Unpaid</Badge>;
    }
  };

  return (
    <tr className={group.isGroup ? 'group-session' : ''}>
      {/* Date */}
      <td>{formatDateUK(group.date)}</td>
      
      {/* Type - Group or Individual */}
      <td>
        {group.isGroup ? (
          <div className="group-indicator">
            <strong>👥 Group</strong>
            <small>
              {className} ({studentCount} student{studentCount !== 1 ? 's' : ''})
            </small>
          </div>
        ) : (
          <strong>{group.studentRecords[0]?.studentName}</strong>
        )}
      </td>
      
      {/* Time */}
      <td>{formatTime(group.time)}</td>
      
      {/* Duration */}
      <td>{group.duration} min</td>
      
      {/* Topics */}
      <td className="topics-cell" title={group.topics}>
        {group.topics?.length > 35 
          ? group.topics.slice(0, 35) + '...' 
          : group.topics}
      </td>
      
      {/* Pay - Always show TOTAL for the session slot */}
      <td>
        <strong>{formatCurrency(group.totalPay)}</strong>
        {group.isGroup && studentCount > 1 && (
          <small style={{ display: 'block', color: '#64748b' }}>
            ({formatCurrency(group.totalPay / studentCount)} × {studentCount})
          </small>
        )}
      </td>
      
      {/* Status */}
      <td>{getStatusBadge()}</td>
      
      {/* Actions */}
      <td className="actions-cell">
        {group.isGroup ? (
          // Group actions
          <>
            <Button 
              size="sm" 
              variant="secondary" 
              onClick={() => onEdit(group.studentRecords[0])}
            >
              Edit
            </Button>
            {!hasLinkedHomework && onAddHomework && (
              <Button 
                size="sm" 
                variant="primary"
                onClick={() => onAddHomework(group.studentRecords[0])}
              >
                + Homework
              </Button>
            )}
            {!group.allPaid && (
              <Button 
                size="sm" 
                variant="success"
                onClick={() => onMarkGroupPaid(group)}
              >
                Mark All Paid
              </Button>
            )}
            <Button 
              size="sm" 
              variant="danger"
              onClick={() => onDeleteGroup(group)}
            >
              Delete
            </Button>
          </>
        ) : (
          // Individual actions
          <>
            <Button 
              size="sm" 
              variant="secondary" 
              onClick={() => onEdit(group.studentRecords[0])}
            >
              Edit
            </Button>
            {!hasLinkedHomework && onAddHomework && (
              <Button 
                size="sm" 
                variant="primary"
                onClick={() => onAddHomework(group.studentRecords[0])}
              >
                + Homework
              </Button>
            )}
            <Button 
              size="sm" 
              variant={group.studentRecords[0]?.paid ? 'success' : 'secondary'}
              onClick={() => onTogglePaid(group.studentRecords[0].id)}
            >
              {group.studentRecords[0]?.paid ? '✓ Paid' : 'Unpaid'}
            </Button>
            <Button 
              size="sm" 
              variant="danger"
              onClick={() => onDelete(group.studentRecords[0].id)}
            >
              Delete
            </Button>
          </>
        )}
      </td>
    </tr>
  );
}

// ============================================
// STATS CARDS
// ============================================
export function SessionStats({ totalSessions, totalHours, paidAmount, unpaidAmount, totalPay }) {
  return (
    <div className="pay-summary">
      <div className="pay-card">
        <div className="pay-value">{totalSessions}</div>
        <div className="pay-label">Student Records</div>
      </div>
      <div className="pay-card">
        <div className="pay-value">{totalHours.toFixed(1)}h</div>
        <div className="pay-label">Hours</div>
      </div>
      <div className="pay-card">
        <div className="pay-value">{formatCurrency(paidAmount)}</div>
        <div className="pay-label">Paid</div>
      </div>
      <div className="pay-card" style={{background: '#fef3c7'}}>
        <div className="pay-value">{formatCurrency(unpaidAmount)}</div>
        <div className="pay-label">Unpaid</div>
      </div>
      <div className="pay-card highlight">
        <div className="pay-value">{formatCurrency(totalPay)}</div>
        <div className="pay-label">Total</div>
      </div>
    </div>
  );
}

// ============================================
// BULK ACTIONS BAR
// ============================================
export function BulkActions({ selectedCount, onMarkPaid, onDelete, onClear }) {
  if (selectedCount === 0) return null;
  
  return (
    <div className="bulk-actions">
      <span>{selectedCount} selected</span>
      <Button size="sm" variant="success" onClick={onMarkPaid}>
        ✓ Mark Paid
      </Button>
      <Button size="sm" variant="danger" onClick={onDelete}>
        Delete Selected
      </Button>
      <Button size="sm" variant="secondary" onClick={onClear}>
        Clear
      </Button>
    </div>
  );
}
