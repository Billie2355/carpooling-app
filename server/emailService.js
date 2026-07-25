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

function emailHtml({ title, bodyHtml, confirmUrl, cancelUrl }) {
  const buttons = confirmUrl ? `
    <table width="100%" cellpadding="0" cellspacing="0" style="margin:28px 0 16px">
      <tr>
        <td align="center">
          <table cellpadding="0" cellspacing="0">
            <tr>
              <td style="padding-left:8px">
                <a href="${cancelUrl}"
                   style="display:inline-block;background:#fff;color:#e74c3c;border:2px solid #e74c3c;padding:13px 28px;border-radius:50px;text-decoration:none;font-size:16px;font-weight:bold;font-family:Arial,sans-serif">
                  ✗ &nbsp;אני לא נוסעת מחר
                </a>
              </td>
              <td>
                <a href="${confirmUrl}"
                   style="display:inline-block;background:#22c55e;color:#fff;padding:13px 28px;border-radius:50px;text-decoration:none;font-size:16px;font-weight:bold;font-family:Arial,sans-serif">
                  ✓ &nbsp;אני נוסעת מחר
                </a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
    <p style="text-align:center;color:#aaa;font-size:12px;font-family:Arial,sans-serif">כל לחיצה מעדכנת את המערכת באופן אוטומטי</p>
  ` : '';

  return `<!DOCTYPE html><html dir="rtl" lang="he">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:24px 16px;background:#f0f0f0;font-family:Arial,sans-serif;direction:rtl">
  <div style="max-width:480px;margin:0 auto;background:#fff;border-radius:18px;overflow:hidden;box-shadow:0 2px 16px rgba(0,0,0,.09)">

    <!-- Header -->
    <div style="background:#f8f8f8;border-bottom:1px solid #eee;padding:22px 28px;text-align:right">
      <div style="font-size:13px;color:#aaa;margin-bottom:4px">Tremp.it</div>
      <h2 style="margin:0;font-size:20px;color:#1a1a1a;font-weight:700">${title}</h2>
    </div>

    <!-- Body -->
    <div style="padding:24px 28px 8px;color:#333;font-size:15px;line-height:1.7">
      ${bodyHtml}
    </div>

    <!-- Action buttons -->
    ${buttons}

    <!-- Footer -->
    <div style="background:#f8f8f8;border-top:1px solid #eee;padding:14px 28px;text-align:center">
      <span style="font-size:11px;color:#bbb;font-family:Arial,sans-serif">Tremp.it · ניהול נסיעות</span>
    </div>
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
      <p style="margin:0 0 12px">שלום <strong>${member.name}</strong>,</p>
      <p style="margin:0 0 16px">יש לך נסיעה מתוכננת מחר עם <strong>${settings.driverName}</strong>.</p>
      <div style="background:#f8f8f8;border-radius:12px;padding:14px 18px;margin:0 0 16px;border-right:4px solid #22c55e">
        <p style="margin:4px 0;font-size:14px;color:#555">תאריך: <strong style="color:#1a1a1a">${dateDisplay}</strong></p>
        <p style="margin:4px 0;font-size:14px;color:#555">שעת יציאה: <strong style="color:#1a1a1a">${settings.departureTime}</strong></p>
      </div>
      <p style="margin:0 0 8px;font-size:14px;color:#555">אנא אשרי את הנסיעה כדי לשמור את מקומך:</p>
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
      <p style="margin:0 0 12px">שלום <strong>${member.name}</strong>,</p>
      <p style="margin:0 0 16px">נפתח מקום בנסיעה של <strong>${settings.driverName}</strong> מחר!</p>
      <div style="background:#f8f8f8;border-radius:12px;padding:14px 18px;margin:0 0 16px;border-right:4px solid #f0c000">
        <p style="margin:4px 0;font-size:14px;color:#555">תאריך: <strong style="color:#1a1a1a">${dateDisplay}</strong></p>
        <p style="margin:4px 0;font-size:14px;color:#555">שעת יציאה: <strong style="color:#1a1a1a">${settings.departureTime}</strong></p>
      </div>
      <p style="margin:0 0 8px;font-size:14px;color:#555">האם תרצי לנסוע?</p>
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
      <p style="margin:0 0 12px">שלום <strong>${member.name}</strong>,</p>
      <p style="margin:0 0 12px"><strong>${settings.driverName}</strong> לא יוצאת מחר (${dateDisplay}).</p>
      <p style="margin:0;color:#aaa;font-size:14px">אין צורך בפעולה מצידך.</p>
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
