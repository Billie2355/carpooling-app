const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');

function readJSON(filename) {
  const filePath = path.join(DATA_DIR, filename);
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (e) {
    console.error(`Error reading ${filename}:`, e);
    return null;
  }
}

function writeJSON(filename, data) {
  const filePath = path.join(DATA_DIR, filename);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

// Get day of week: 0=Sunday ... 6=Saturday
function getDayOfWeek(dateStr) {
  return new Date(dateStr + 'T12:00:00').getDay();
}

// Format date as Hebrew string
function formatDateHebrew(dateStr) {
  const d = new Date(dateStr + 'T12:00:00');
  const days = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
  const day = days[d.getDay()];
  return `יום ${day} ${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

// Initialize a ride from default settings
function initRide(date) {
  const settings = readJSON('settings.json');
  const dayOfWeek = getDayOfWeek(date);
  const priorityList = (settings.daySchedule && settings.daySchedule[String(dayOfWeek)]) || [];
  const numSeats = settings.carSeats || 4;
  const seats = new Array(numSeats).fill(null);
  const statuses = {};

  let seatIdx = 0;
  for (const memberId of priorityList) {
    if (seatIdx < numSeats) {
      seats[seatIdx] = memberId;
      statuses[memberId] = 'scheduled';
      seatIdx++;
    } else {
      statuses[memberId] = 'bench';
    }
  }

  return {
    date,
    dayOfWeek,
    driverActive: true,
    seats,
    statuses,
    tokens: {},
    emailsSent: false,
    notes: ''
  };
}

// Get or create a ride for a date
function getOrCreateRide(date) {
  const rides = readJSON('rides.json') || {};
  if (!rides[date]) {
    rides[date] = initRide(date);
    writeJSON('rides.json', rides);
  }
  return { rides, ride: rides[date] };
}

module.exports = { readJSON, writeJSON, getDayOfWeek, formatDateHebrew, initRide, getOrCreateRide };
