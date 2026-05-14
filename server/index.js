require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cron = require('node-cron');
const { readJSON } = require('./utils');
const { runNightlyEmails } = require('./emailService');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.use('/api/members', require('./routes/members'));
app.use('/api/rides', require('./routes/rides'));
app.use('/api/email', require('./routes/email'));
app.use('/api/settings', require('./routes/settings'));

// Nightly cron: runs every minute, triggers at the configured hour
cron.schedule('0 * * * *', () => {
  const settings = readJSON('settings.json');
  const hour = new Date().getHours();
  if (settings && hour === settings.emailSendHour) {
    console.log('⏰ Running nightly email job...');
    runNightlyEmails().catch(console.error);
  }
});

app.listen(PORT, () => {
  console.log(`\n🚗 Carpool server running at http://localhost:${PORT}`);
  console.log(`   Email confirmation URL: ${process.env.APP_URL || 'http://localhost:' + PORT}`);
});
