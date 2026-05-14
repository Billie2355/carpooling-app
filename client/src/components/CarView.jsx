import { useState } from 'react';
import Avatar from './Avatar';

// Seat labels (Israeli right-hand drive: driver is front-right)
const SEAT_META = [
  { id: 0, label: 'קדמי שמאל' },
  { id: 1, label: 'אחורי ימין' },
  { id: 2, label: 'אחורי אמצע' },
  { id: 3, label: 'אחורי שמאל' },
];

export default function CarView({ ride, members, getMember, dragItem, setDragItem, onDropOnSeat, isPast }) {
  const [dragOverSeat, setDragOverSeat] = useState(null);

  const { seats = [], statuses = {}, driverActive = true } = ride;
  const driver = members.find(m => m.isDriver);

  // Determine which seat indices to show based on car size
  const numSeats = seats.length;
  const visibleSeats = SEAT_META.slice(0, numSeats);

  // Front row: seat 0 + driver
  // Back row: seats 1, 2, 3 (up to numSeats)
  const frontSeats = visibleSeats.filter(s => s.id === 0);
  const backSeats = visibleSeats.filter(s => s.id !== 0);

  function handleDragOver(e, seatIdx) {
    e.preventDefault();
    setDragOverSeat(seatIdx);
  }

  function handleDrop(e, seatIdx) {
    e.preventDefault();
    setDragOverSeat(null);
    onDropOnSeat(seatIdx);
  }

  function handleDragLeave() {
    setDragOverSeat(null);
  }

  function handleSeatDragStart(memberId, seatIdx) {
    setDragItem({ memberId, source: seatIdx });
  }

  function renderSeat(seatMeta) {
    const memberId = seats[seatMeta.id];
    const member = memberId ? getMember(memberId) : null;
    const status = memberId ? statuses[memberId] : null;
    const isOver = dragOverSeat === seatMeta.id;
    const isDraggingThis = dragItem?.source === seatMeta.id;

    return (
      <div
        key={seatMeta.id}
        className={`seat${isOver ? ' drag-over' : ''}`}
        onDragOver={e => handleDragOver(e, seatMeta.id)}
        onDrop={e => handleDrop(e, seatMeta.id)}
        onDragLeave={handleDragLeave}
      >
        {member ? (
          <Avatar
            member={member}
            status={status}
            draggable={!isPast}
            isDragging={isDraggingThis}
            onDragStart={() => handleSeatDragStart(memberId, seatMeta.id)}
            onDragEnd={() => setDragItem(null)}
          />
        ) : (
          <span className="seat-empty-icon">🪑</span>
        )}
        <span className="seat-label">{seatMeta.label}</span>
      </div>
    );
  }

  return (
    <div className="car-wrapper">
      <div className={`car-body${!driverActive ? ' driver-inactive' : ''}`}>
        <div className="car-windshield" />

        {/* Front row: passenger + driver */}
        <div className="car-seats-row">
          {frontSeats.map(renderSeat)}
          {/* Driver seat - always occupied, not draggable */}
          <div className="seat driver-seat">
            {driver ? (
              <Avatar member={driver} draggable={false} />
            ) : (
              <span style={{ fontSize: 28 }}>🚗</span>
            )}
            <span className="seat-label">נהגת</span>
          </div>
        </div>

        {/* Back row */}
        {backSeats.length > 0 && (
          <div className="car-seats-row back-row">
            {backSeats.map(renderSeat)}
          </div>
        )}

        <div className="car-rear-window" />
      </div>
    </div>
  );
}
