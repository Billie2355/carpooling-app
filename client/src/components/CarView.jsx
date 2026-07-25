import { useState, useEffect } from 'react';
import Avatar from './Avatar';
import carImg from '../../assets/images/car.png';

// Seat positions as % of car image (left/top = center of avatar)
// car.png: top-down view, driver (steering wheel) is front-LEFT
const SEAT_POSITIONS = {
  driver: { left: '31%', top: '40%' },
  0: { left: '66%', top: '40%' }, // front-right passenger
  1: { left: '69%', top: '73%' }, // rear-right
  2: { left: '49%', top: '72%' }, // rear-center
  3: { left: '28%', top: '73%' }, // rear-left
};

function useAvatarSize() {
  const getSize = () => {
    const w = window.innerWidth;
    if (w <= 480) return 46;
    if (w <= 768) return 56;
    if (w <= 1024) return 64;
    return 70;
  };
  const [size, setSize] = useState(getSize);
  useEffect(() => {
    const handler = () => setSize(getSize());
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, []);
  return size;
}

export default function CarView({ ride, members, getMember, dragItem, setDragItem, onDropOnSeat, isPast }) {
  const [dragOverSeat, setDragOverSeat] = useState(null);
  const AVATAR_SIZE = useAvatarSize();

  const { seats = [], statuses = {}, driverActive = true } = ride;
  const driver = members.find(m => m.isDriver);

  const numSeats = seats.length; // 2, 3, or 4
  // Visible passenger seats: seat 0 always; seats 1,2,3 by count
  const passengerSeatIds = Array.from({ length: numSeats }, (_, i) => i);

  function handleDragOver(e, seatId) {
    e.preventDefault();
    setDragOverSeat(seatId);
  }
  function handleDrop(e, seatId) {
    e.preventDefault();
    setDragOverSeat(null);
    onDropOnSeat(seatId);
  }
  function handleDragLeave() { setDragOverSeat(null); }

  function renderSeatAt(seatId, pos, isDriverSeat = false) {
    const memberId = isDriverSeat ? (driver?.id || null) : seats[seatId];
    const member = memberId ? getMember(memberId) : null;
    const status = memberId ? statuses[memberId] : null;
    const isOver = !isDriverSeat && dragOverSeat === seatId;
    const isDraggingThis = !isDriverSeat && dragItem?.source === seatId;

    return (
      <div
        key={isDriverSeat ? 'driver' : seatId}
        className={`seat-overlay${isDriverSeat ? ' seat-driver' : ` seat-pos-${seatId}`}${isOver ? ' drag-over' : ''}`}
        style={{ left: pos.left, top: pos.top }}
        onDragOver={isDriverSeat ? undefined : e => handleDragOver(e, seatId)}
        onDrop={isDriverSeat ? undefined : e => handleDrop(e, seatId)}
        onDragLeave={isDriverSeat ? undefined : handleDragLeave}
      >
        {member ? (
          <Avatar
            member={member}
            status={status}
            size={AVATAR_SIZE}
            draggable={!isDriverSeat && !isPast}
            isDragging={isDraggingThis}
            onDragStart={() => setDragItem({ memberId: member.id, source: seatId })}
            onDragEnd={() => setDragItem(null)}
          />
        ) : (
          !isDriverSeat && <div className="seat-empty-placeholder" />
        )}
      </div>
    );
  }

  return (
    <div className="car-wrapper">
      <div
        className="car-image-container"
        style={{ opacity: driverActive ? 1 : 0.5 }}
      >
        <img src={carImg} alt="מכונית" className="car-img" />

        {/* Driver seat */}
        {renderSeatAt('driver', SEAT_POSITIONS.driver, true)}

        {/* Passenger seats */}
        {passengerSeatIds.map(id =>
          renderSeatAt(id, SEAT_POSITIONS[id], false)
        )}
      </div>
    </div>
  );
}
