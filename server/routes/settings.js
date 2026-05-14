const express = require('express');
const router = express.Router();
const { readJSON, writeJSON } = require('../utils');

router.get('/', (req, res) => {
  res.json(readJSON('settings.json') || {});
});

router.put('/', (req, res) => {
  const current = readJSON('settings.json') || {};
  const updated = { ...current, ...req.body };
  writeJSON('settings.json', updated);
  res.json(updated);
});

module.exports = router;
