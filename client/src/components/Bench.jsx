import { useState } from 'react';
import Avatar from './Avatar';

export default function Bench({ members, allRideMembers, statuses, dragItem, setDragItem, onDropOnBench, isPast }) {
  const [isOver, setIsOver] = useState(false);
  const [showAdd, setShowAdd] = useState(false);

  function handleDragOver(e) {
    e.preventDefault();
    if (dragItem && dragItem.source !== 'bench') setIsOver(true);
  }
  function handleDrop(e) {
    e.preventDefault();
    setIsOver(false);
    onDropOnBench();
  }
  function handleDragLeave() { setIsOver(false); }

  // Members not already in bench (i.e. they're in seats or cancelled)
  const benchIds = new Set(members.map(m => m.id));
  const addableMembers = (allRideMembers || []).filter(m => !benchIds.has(m.id));

  return (
    <>
      <div
        className={`bench-drop-zone${isOver ? ' drag-over' : ''}`}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onDragLeave={handleDragLeave}
      >
        {members.length === 0 ? (
          <span className="bench-empty-text">אין</span>
        ) : (
          members.map(member => {
            const status = statuses?.[member.id];
            const isDraggingThis = dragItem?.memberId === member.id && dragItem?.source === 'bench';
            return (
              <div key={member.id} className="bench-avatar-wrap">
                <Avatar
                  member={member}
                  status={status}
                  size={52}
                  draggable={!isPast}
                  isDragging={isDraggingThis}
                  onDragStart={() => setDragItem({ memberId: member.id, source: 'bench' })}
                  onDragEnd={() => setDragItem(null)}
                />
              </div>
            );
          })
        )}
      </div>

      {!isPast && (
        <div className="bench-add-wrap">
          <button className="btn-bench-add" onClick={() => setShowAdd(v => !v)}>
            + הוסף
          </button>
          {showAdd && addableMembers.length > 0 && (
            <div className="bench-add-dropdown">
              {addableMembers.map(m => (
                <div key={m.id} className="bench-add-dropdown-item" onClick={() => setShowAdd(false)}>
                  <span className="bench-add-item-name">{m.name}</span>
                  <div style={{
                    width: 28, height: 28, borderRadius: '50%',
                    background: m.color, display: 'flex', alignItems: 'center',
                    justifyContent: 'center', fontSize: 11, fontWeight: 700, color: '#fff',
                    overflow: 'hidden', flexShrink: 0,
                  }}>
                    {m.avatar ? <img src={m.avatar} alt={m.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : m.name?.slice(0, 2)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
