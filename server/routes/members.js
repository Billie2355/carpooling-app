const express = require('express');
const router = express.Router();
const { readJSON, writeJSON } = require('../utils');
const { v4: uuidv4 } = require('uuid');

// Validation helpers
const validateName = (name) => {
  if (!name || typeof name !== 'string' || !name.trim()) {
    return 'Name is required';
  }
  if (name.trim().length < 2) {
    return 'Name must be at least 2 characters';
  }
  if (name.trim().length > 100) {
    return 'Name must be at most 100 characters';
  }
  return null;
};

const validateEmail = (email) => {
  if (!email || email.trim() === '') return null; // Email is optional
  if (typeof email !== 'string') {
    return 'Email must be a string';
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email.trim())) {
    return 'Invalid email format';
  }
  return null;
};

const validatePhone = (phone) => {
  if (!phone || phone.trim() === '') return null; // Phone is optional
  if (typeof phone !== 'string') {
    return 'Phone must be a string';
  }
  const phoneRegex = /^[\d\s\-\+\(\)]+$/;
  if (!phoneRegex.test(phone.trim())) {
    return 'Phone number can only contain digits, spaces, hyphens, and parentheses';
  }
  const digitsOnly = phone.replace(/\D/g, '');
  if (digitsOnly.length < 9) {
    return 'Phone number must contain at least 9 digits';
  }
  if (digitsOnly.length > 15) {
    return 'Phone number must contain at most 15 digits';
  }
  return null;
};

// GET /api/members
router.get('/', (req, res) => {
  res.json(readJSON('members.json') || []);
});

// POST /api/members
router.post('/', (req, res) => {
  // Validate name
  const nameError = validateName(req.body.name);
  if (nameError) {
    return res.status(400).json({ error: nameError });
  }
  
  // Validate email
  const emailError = validateEmail(req.body.email);
  if (emailError) {
    return res.status(400).json({ error: emailError });
  }
  
  // Validate phone
  const phoneError = validatePhone(req.body.phone);
  if (phoneError) {
    return res.status(400).json({ error: phoneError });
  }
  
  const members = readJSON('members.json') || [];
  const newMember = {
    id: uuidv4().slice(0, 8),
    name: '',
    email: '',
    phone: '',
    isDriver: false,
    color: pickColor(members.length),
    avatar: null,
    ...req.body,
  };
  members.push(newMember);
  writeJSON('members.json', members);
  res.json(newMember);
});

// PUT /api/members/:id
router.put('/:id', (req, res) => {
  console.log("REQ.BODY", req.body)
  
  // Validate name if provided
  if (req.body.name !== undefined) {
    const nameError = validateName(req.body.name);
    if (nameError) {
      return res.status(400).json({ error: nameError });
    }
  }
  
  // Validate email if provided
  if (req.body.email !== undefined) {
    const emailError = validateEmail(req.body.email);
    if (emailError) {
      return res.status(400).json({ error: emailError });
    }
  }
  
  // Validate phone if provided
  if (req.body.phone !== undefined) {
    const phoneError = validatePhone(req.body.phone);
    if (phoneError) {
      return res.status(400).json({ error: phoneError });
    }
  }
  
  const members = readJSON('members.json') || [];
  const idx = members.findIndex(m => m.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  members[idx] = { ...members[idx], ...req.body };
  writeJSON('members.json', members);
  res.json(members[idx]);
});

// DELETE /api/members/:id
router.delete('/:id', (req, res) => {
  let members = readJSON('members.json') || [];
  members = members.filter(m => m.id !== req.params.id);
  writeJSON('members.json', members);
  res.json({ ok: true });
});

const COLORS = [
  '#e74c3c','#3498db','#2ecc71','#9b59b6','#1abc9c',
  '#e67e22','#e91e63','#00bcd4','#8bc34a','#ff5722','#607d8b'
];

function pickColor(index) {
  return COLORS[index % COLORS.length];
}

module.exports = router;
