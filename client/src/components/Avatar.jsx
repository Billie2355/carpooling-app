export default function Avatar({ member, status, size = 60, draggable = false, onDragStart, onDragEnd, isDragging }) {
  if (!member) return null;

  const initials = member.name ? member.name.slice(0, 2) : '??';
  const isCancelled = status === 'cancelled';

  const ringClass = status && ['confirmed', 'pending', 'cancelled', 'invited'].includes(status)
    ? `avatar-ring ${status}`
    : '';

  return (
    <div
      className={`avatar${isDragging ? ' dragging' : ''}`}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.35) }}
      draggable={draggable && !isCancelled}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      title={`${member.name}${status ? ' · ' + statusLabel(status) : ''}`}
    >
      <div className="avatar-inner" style={{ background: member.color }}>
        {member.avatar
          ? <img src={member.avatar} alt={member.name} />
          : initials
        }
        {isCancelled && <div className="avatar-cancelled-overlay" />}
      </div>
      {ringClass && <div className={ringClass} />}
      <span className="avatar-name">{member.name}</span>
    </div>
  );
}

function statusLabel(s) {
  return { confirmed: 'אישר/ה', pending: 'ממתין/ה', cancelled: 'ביטל/ה', invited: 'הוזמן/ה', scheduled: 'מתוכנן/ת' }[s] || s;
}
