import { useState } from 'react';
import Avatar from './Avatar';

export default function Bench({ members, statuses, dragItem, setDragItem, onDropOnBench, isPast }) {
  const [isOver, setIsOver] = useState(false);

  function handleDragOver(e) {
    e.preventDefault();
    if (dragItem && dragItem.source !== 'bench') setIsOver(true);
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsOver(false);
    onDropOnBench();
  }

  function handleDragLeave() {
    setIsOver(false);
  }

  return (
    <div
      className={`bench-drop-zone${isOver ? ' drag-over' : ''}${members.length === 0 ? ' empty' : ''}`}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      onDragLeave={handleDragLeave}
    >
      {members.length === 0 ? (
        <span className="bench-empty-text">כולם בנסיעה 🎉</span>
      ) : (
        members.map(member => {
          const status = statuses?.[member.id];
          const isDraggingThis = dragItem?.memberId === member.id && dragItem?.source === 'bench';
          return (
            <div key={member.id} className="bench-avatar-wrap">
              <Avatar
                member={member}
                status={status}
                size="bench"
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
  );
}
