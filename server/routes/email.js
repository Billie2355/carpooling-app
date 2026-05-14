const express = require('express');
const router = express.Router();
const { readJSON, writeJSON, formatDateHebrew } = require('../utils');
const { sendConfirmationEmails, inviteNextPerson } = require('../emailService');

function page(emoji, title, message, color) {
  return `<!DOCTYPE html><html dir="rtl" lang="he">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${title}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, sans-serif; direction: rtl; background: #f0f0f0;
           display: flex; align-items: center; justify-content: center; min-height: 100vh; padding: 20px; }
    .card { background: #fff; border-radius: 16px; padding: 40px 32px; max-width: 420px;
            width: 100%; text-align: center; box-shadow: 0 4px 24px rgba(0,0,0,.12); }
    .emoji { font-size: 64px; margin-bottom: 16px; }
    h2 { font-size: 22px; color: ${color}; margin-bottom: 12px; }
    p { color: #636e72; font-size: 15px; line-height: 1.6; }
    .note { margin-top: 20px; font-size: 13px; color: #b2bec3; }
  </style>
</head>
<body>
  <div class="card">
    <div class="emoji">${emoji}</div>
    <h2>${title}</h2>
    <p>${message}</p>
    <p class="note">אפשר לסגור את הדפדפן</p>
  </div>
</body></html>`;
}

// GET /api/email/confirm?token=xxx
router.get('/confirm', (req, res) => {
  const { token } = req.query;
  if (!token) return res.status(400).send(page('⚠️', 'קישור לא תקף', 'הקישור חסר פרמטרים.', '#e17055'));

  const rides = readJSON('rides.json') || {};
  for (const date of Object.keys(rides)) {
    const ride = rides[date];
    if (!ride.tokens || !ride.tokens[token]) continue;

    const { memberId, used } = ride.tokens[token];
    if (used) {
      return res.send(page('ℹ️', 'כבר נרשמת', 'כבר הגבת לניסיון זה.', '#74b9ff'));
    }

    ride.statuses[memberId] = 'confirmed';
    ride.tokens[token].used = true;
    writeJSON('rides.json', rides);

    const members = readJSON('members.json') || [];
    const member = members.find(m => m.id === memberId);
    const dateDisplay = formatDateHebrew(date);

    return res.send(page('✅', `נתראה מחר!`, `${member?.name || memberId}, הנסיעה ב${dateDisplay} מאושרת. 🎉`, '#00b894'));
  }

  res.status(404).send(page('⚠️', 'קישור לא נמצא', 'הטוקן אינו תקף או פג תוקפו.', '#e17055'));
});

// GET /api/email/cancel?token=xxx
router.get('/cancel', async (req, res) => {
  const { token } = req.query;
  if (!token) return res.status(400).send(page('⚠️', 'קישור לא תקף', 'הקישור חסר פרמטרים.', '#e17055'));

  const rides = readJSON('rides.json') || {};
  for (const date of Object.keys(rides)) {
    const ride = rides[date];
    if (!ride.tokens || !ride.tokens[token]) continue;

    const { memberId, used } = ride.tokens[token];
    if (used) {
      return res.send(page('ℹ️', 'כבר ביטלת', 'כבר הגבת לניסיון זה.', '#74b9ff'));
    }

    // Cancel the member
    ride.seats = ride.seats.map(s => s === memberId ? null : s);
    ride.statuses[memberId] = 'cancelled';
    ride.tokens[token].used = true;

    // Try to invite next person
    await inviteNextPerson(ride, date);

    writeJSON('rides.json', rides);

    const members = readJSON('members.json') || [];
    const member = members.find(m => m.id === memberId);
    const dateDisplay = formatDateHebrew(date);

    return res.send(page('❌', 'הביטול נרשם', `${member?.name || memberId}, הביטול שלך ל${dateDisplay} נרשם. מחפשים מישהי במקומך...`, '#e17055'));
  }

  res.status(404).send(page('⚠️', 'קישור לא נמצא', 'הטוקן אינו תקף או פג תוקפו.', '#e17055'));
});

// POST /api/email/send/:date  –  manually trigger confirmation emails
router.post('/send/:date', async (req, res) => {
  try {
    const count = await sendConfirmationEmails(req.params.date);
    res.json({ success: true, sent: count });
  } catch (err) {
    console.error('Email send error:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/email/test  –  send a test email to verify config
router.post('/test', async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'email required' });
  try {
    const { sendConfirmationEmail } = require('../emailService');
    const settings = readJSON('settings.json');
    const { v4: uuidv4 } = require('uuid');
    await sendConfirmationEmail(
      { name: 'בדיקה', email },
      new Date().toISOString().split('T')[0],
      'test-token-' + uuidv4(),
      settings
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
