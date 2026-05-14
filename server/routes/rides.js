const express = require('express');
const router = express.Router();
const { readJSON, writeJSON, getOrCreateRide, initRide } = require('../utils');

// GET /api/rides/:date  –  get (or auto-create) a ride
router.get('/:date', (req, res) => {
  const { date } = req.params;
  const { ride } = getOrCreateRide(date);
  // Attach priority/bench list to response
  const settings = readJSON('settings.json');
  const dayPriority = (settings.daySchedule && settings.daySchedule[String(ride.dayOfWeek)]) || [];
  res.json({ ...ride, dayPriority });
});

// PUT /api/rides/:date/seat/:seatIndex  –  place a member in a seat (body: { memberId } or { memberId: null })
router.put('/:date/seat/:seatIndex', (req, res) => {
  const { date, seatIndex } = req.params;
  const { memberId } = req.body;
  const rides = readJSON('rides.json') || {};
  if (!rides[date]) rides[date] = initRide(date);
  const ride = rides[date];
  const idx = parseInt(seatIndex);

  // Remove member from any existing seat first
  if (memberId) {
    const currentSeat = ride.seats.findIndex(s => s === memberId);
    if (currentSeat !== -1) ride.seats[currentSeat] = null;
  }

  // Handle whoever was in the target seat
  const displaced = ride.seats[idx];
  if (displaced && displaced !== memberId) {
    ride.statuses[displaced] = 'bench';
  }

  ride.seats[idx] = memberId || null;

  if (memberId) {
    // Preserve confirmed/pending status if already set, else set to scheduled
    const existing = ride.statuses[memberId];
    if (!existing || existing === 'bench') {
      ride.statuses[memberId] = 'scheduled';
    }
  }

  const settings = readJSON('settings.json');
  const dayPriority = (settings.daySchedule && settings.daySchedule[String(ride.dayOfWeek)]) || [];

  writeJSON('rides.json', rides);
  res.json({ ...ride, dayPriority });
});

// DELETE /api/rides/:date/seat/:seatIndex  –  clear a seat
router.delete('/:date/seat/:seatIndex', (req, res) => {
  const { date, seatIndex } = req.params;
  const rides = readJSON('rides.json') || {};
  if (!rides[date]) return res.status(404).json({ error: 'Ride not found' });
  const ride = rides[date];
  const idx = parseInt(seatIndex);
  const memberId = ride.seats[idx];
  if (memberId) ride.statuses[memberId] = 'bench';
  ride.seats[idx] = null;

  const settings = readJSON('settings.json');
  const dayPriority = (settings.daySchedule && settings.daySchedule[String(ride.dayOfWeek)]) || [];

  writeJSON('rides.json', rides);
  res.json({ ...ride, dayPriority });
});

// PUT /api/rides/:date/driver  –  toggle driver active
router.put('/:date/driver', (req, res) => {
  const { date } = req.params;
  const { active } = req.body;
  const rides = readJSON('rides.json') || {};
  if (!rides[date]) rides[date] = initRide(date);
  rides[date].driverActive = active;

  // If driver cancels, optionally notify passengers
  if (!active) {
    const { sendDriverCancelEmail } = require('../emailService');
    const members = readJSON('members.json') || [];
    const settings = readJSON('settings.json');
    rides[date].seats.filter(Boolean).forEach(memberId => {
      const member = members.find(m => m.id === memberId);
      if (member && member.email) {
        sendDriverCancelEmail(member, date, settings).catch(console.error);
      }
    });
  }

  const settings = readJSON('settings.json');
  const dayPriority = (settings.daySchedule && settings.daySchedule[String(rides[date].dayOfWeek)]) || [];

  writeJSON('rides.json', rides);
  res.json({ ...rides[date], dayPriority });
});

// PUT /api/rides/:date/notes
router.put('/:date/notes', (req, res) => {
  const { date } = req.params;
  const { notes } = req.body;
  const rides = readJSON('rides.json') || {};
  if (!rides[date]) rides[date] = initRide(date);
  rides[date].notes = notes;
  writeJSON('rides.json', rides);
  res.json(rides[date]);
});

// POST /api/rides/:date/reset  –  re-initialize from defaults
router.post('/:date/reset', (req, res) => {
  const { date } = req.params;
  const rides = readJSON('rides.json') || {};
  rides[date] = initRide(date);

  const settings = readJSON('settings.json');
  const dayPriority = (settings.daySchedule && settings.daySchedule[String(rides[date].dayOfWeek)]) || [];

  writeJSON('rides.json', rides);
  res.json({ ...rides[date], dayPriority });
});

module.exports = router;
