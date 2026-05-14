export default function Avatar({ member, status, size = 'normal', draggable = false, onDragStart, onDragEnd, isDragging }) {
  if (!member) return null;

  const initials = member.name
    ? member.name.slice(0, 2)
    : '??';

  const sizeStyle = size === 'bench'
    ? { width: 52, height: 52, fontSize: 16 }
    : { width: 72, height: 72, fontSize: 22 };

  const ringClass = status && ['confirmed','pending','cancelled','invited'].includes(status)
    ? `avatar-ring ${status}`
    : '';

  const dotEmoji = { confirmed: '✅', pending: '⏳', cancelled: '❌', invited: '📩' }[status];

  return (
    <div
      className={`avatar${isDragging ? ' dragging' : ''}`}
      style={{ background: member.color, ...sizeStyle }}
      draggable={draggable}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      title={`${member.name}${status ? ' · ' + statusLabel(status) : ''}`}
    >
      {member.avatar
        ? <img src={member.avatar} alt={member.name} />
        : initials
      }
      {ringClass && <div className={ringClass} />}
      {dotEmoji && <div className={`avatar-status-dot ${status}`}>{dotEmoji}</div>}
      <span className="avatar-name">{member.name}</span>
    </div>
  );
}

function statusLabel(s) {
  return { confirmed: 'אישר/ה', pending: 'ממתין/ה', cancelled: 'ביטל/ה', invited: 'הוזמן/ה', scheduled: 'מתוכנן/ת' }[s] || s;
}
