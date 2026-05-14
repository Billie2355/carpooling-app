const nodemailer = require('nodemailer');
const { v4: uuidv4 } = require('uuid');
const { readJSON, writeJSON, formatDateHebrew, getOrCreateRide, getDayOfWeek } = require('./utils');

// function getTransporter() {
//   return nodemailer.createTransport({
//     service: 'gmail',
//     auth: {
//       user: process.env.EMAIL_USER,
//       pass: process.env.EMAIL_APP_PASSWORD,
//     },
//   });
// }

function getTransporter() {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_APP_PASSWORD,
    },
    tls: {
      rejectUnauthorized: false,
    },
  });
}

function getTomorrow() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  // Skip Friday (5) and Saturday (6) - Israeli weekend
  while (d.getDay() === 5 || d.getDay() === 6) d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
}

function emailHtml({ title, bodyHtml, confirmUrl, cancelUrl, color = '#00b894' }) {
  const buttons = confirmUrl ? `
    <div style="text-align:center;margin:28px 0 12px">
      <a href="${confirmUrl}" style="background:#00b894;color:#fff;padding:14px 28px;border-radius:8px;text-decoration:none;font-size:17px;font-weight:bold;margin-left:10px;display:inline-block">✅ אני מגיע/ה</a>
      <a href="${cancelUrl}" style="background:#e17055;color:#fff;padding:14px 28px;border-radius:8px;text-decoration:none;font-size:17px;font-weight:bold;display:inline-block">❌ לא מגיע/ה</a>
    </div>
    <p style="text-align:center;color:#999;font-size:12px">כל לחיצה מעדכנת את המערכת באופן אוטומטי</p>
  ` : '';

  return `<!DOCTYPE html><html dir="rtl" lang="he">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:20px;background:#f0f0f0;font-family:Arial,sans-serif;direction:rtl">
  <div style="max-width:480px;margin:0 auto;background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,.12)">
    <div style="background:#1a1a2e;padding:24px;text-align:center">
      <div style="font-size:52px">🚗</div>
      <h2 style="color:#fff;margin:8px 0 0;font-size:22px">${title}</h2>
    </div>
    <div style="padding:24px 28px">${bodyHtml}${buttons}</div>
  </div>
</body></html>`;
}

async function sendConfirmationEmail(member, date, token, settings) {
  if (!member.email) return;
  const appUrl = process.env.APP_URL || 'http://localhost:3001';
  const confirmUrl = `${appUrl}/api/email/confirm?token=${token}`;
  const cancelUrl = `${appUrl}/api/email/cancel?token=${token}`;
  const dateDisplay = formatDateHebrew(date);

  const html = emailHtml({
    title: `נסיעה מחר – ${dateDisplay}`,
    bodyHtml: `
      <p>שלום <strong>${member.name}</strong> 👋</p>
      <p>יש לך נסיעה מתוכננת מחר עם <strong>${settings.driverName}</strong>:</p>
      <div style="background:#f8f9fa;border-radius:10px;padding:16px;margin:16px 0;border-right:4px solid #00b894">
        <p style="margin:6px 0">📅 <strong>${dateDisplay}</strong></p>
        <p style="margin:6px 0">🕐 שעת יציאה: <strong>${settings.departureTime}</strong></p>
      </div>
      <p>אנא אשר/י את הנסיעה כדי לשמור את מקומך:</p>
    `,
    confirmUrl,
    cancelUrl,
  });

  await getTransporter().sendMail({
    from: `"🚗 ${settings.driverName} - נסיעות" <${process.env.EMAIL_USER}>`,
    to: member.email,
    subject: `🚗 נסיעה מחר – ${dateDisplay}`,
    html,
  });
}

async function sendInviteEmail(member, date, token, settings) {
  if (!member.email) return;
  const appUrl = process.env.APP_URL || 'http://localhost:3001';
  const confirmUrl = `${appUrl}/api/email/confirm?token=${token}`;
  const cancelUrl = `${appUrl}/api/email/cancel?token=${token}`;
  const dateDisplay = formatDateHebrew(date);

  const html = emailHtml({
    title: `נפתח מקום! – ${dateDisplay}`,
    bodyHtml: `
      <p>שלום <strong>${member.name}</strong> 🎉</p>
      <p>נפתח מקום בנסיעה של <strong>${settings.driverName}</strong> מחר:</p>
      <div style="background:#f8f9fa;border-radius:10px;padding:16px;margin:16px 0;border-right:4px solid #fdcb6e">
        <p style="margin:6px 0">📅 <strong>${dateDisplay}</strong></p>
        <p style="margin:6px 0">🕐 שעת יציאה: <strong>${settings.departureTime}</strong></p>
      </div>
      <p>האם תרצה/י לנסוע?</p>
    `,
    confirmUrl,
    cancelUrl,
  });

  await getTransporter().sendMail({
    from: `"🚗 ${settings.driverName} - נסיעות" <${process.env.EMAIL_USER}>`,
    to: member.email,
    subject: `🎉 נפתח מקום! – ${dateDisplay}`,
    html,
  });
}

async function sendDriverCancelEmail(member, date, settings) {
  if (!member.email) return;
  const dateDisplay = formatDateHebrew(date);
  const html = emailHtml({
    title: `אין נסיעה מחר`,
    bodyHtml: `
      <p>שלום <strong>${member.name}</strong>,</p>
      <p><strong>${settings.driverName}</strong> לא יוצא/ת מחר (${dateDisplay}).</p>
      <p style="color:#636e72">אין צורך בפעולה מצידך.</p>
    `,
  });

  await getTransporter().sendMail({
    from: `"🚗 ${settings.driverName} - נסיעות" <${process.env.EMAIL_USER}>`,
    to: member.email,
    subject: `❌ אין נסיעה מחר – ${dateDisplay}`,
    html,
  });
}

// Called by the email route when someone cancels – invites next in line
async function inviteNextPerson(ride, date) {
  const settings = readJSON('settings.json');
  const members = readJSON('members.json') || [];
  const dayPriority = (settings.daySchedule && settings.daySchedule[String(ride.dayOfWeek)]) || [];

  const emptySeatIdx = ride.seats.findIndex(s => s === null);
  if (emptySeatIdx === -1) return;

  const inCar = new Set(ride.seats.filter(Boolean));
  const nextPersonId = dayPriority.find(
    id => !inCar.has(id) && ride.statuses[id] !== 'cancelled'
  );
  if (!nextPersonId) return;

  const nextMember = members.find(m => m.id === nextPersonId);
  if (!nextMember || !nextMember.email) return;

  ride.seats[emptySeatIdx] = nextPersonId;
  ride.statuses[nextPersonId] = 'invited';

  const token = uuidv4();
  ride.tokens[token] = { memberId: nextPersonId, date };

  try {
    await sendInviteEmail(nextMember, date, token, settings);
    console.log(`📧 Invite sent to ${nextMember.name} for ${date}`);
  } catch (err) {
    console.error('Failed to send invite:', err.message);
  }
}

// Main nightly job: initialize tomorrow's ride and send confirmation emails
async function runNightlyEmails() {
  const date = getTomorrow();
  await sendConfirmationEmails(date);
}

async function sendConfirmationEmails(date) {
  const settings = readJSON('settings.json');
  const members = readJSON('members.json') || [];
  const { rides, ride } = getOrCreateRide(date);

  if (!ride.driverActive) {
    console.log(`Driver inactive on ${date}, skipping emails.`);
    return;
  }

  let sent = 0;
  for (const memberId of ride.seats.filter(Boolean)) {
    // Only send if not already confirmed or cancelled
    if (ride.statuses[memberId] === 'confirmed' || ride.statuses[memberId] === 'cancelled') continue;

    const member = members.find(m => m.id === memberId);
    if (!member || !member.email) continue;

    const token = uuidv4();
    ride.tokens[token] = { memberId, date };
    ride.statuses[memberId] = 'pending';

    try {
      await sendConfirmationEmail(member, date, token, settings);
      sent++;
      console.log(`📧 Confirmation sent to ${member.name} for ${date}`);
    } catch (err) {
      console.error(`Failed to email ${member.name}:`, err.message);
    }
  }

  ride.emailsSent = true;
  writeJSON('rides.json', rides);
  console.log(`✅ Sent ${sent} confirmation emails for ${date}`);
  return sent;
}

module.exports = {
  sendConfirmationEmail,
  sendConfirmationEmails,
  sendInviteEmail,
  sendDriverCancelEmail,
  inviteNextPerson,
  runNightlyEmails,
};
