const express   = require('express');
const router    = express.Router();
const bcrypt    = require('bcryptjs');
const jwt       = require('jsonwebtoken');
const { db }    = require('../db/database');
const { verifyToken } = require('../middleware/auth');

const JWT_SECRET = process.env.JWT_SECRET || 'sharemeal_secret_key_2024';

// POST /api/auth/register
router.post('/register', (req, res) => {
  const { first_name, last_name, email, password, phone, role, org_name, city } = req.body;
  if (!first_name || !last_name || !email || !password || !role)
    return res.status(400).json({ error: 'Missing required fields' });
  if (!['donor','ngo'].includes(role))
    return res.status(400).json({ error: 'Role must be donor or ngo' });
  if (db.findUserByEmail(email))
    return res.status(409).json({ error: 'Email already registered' });

  const hashed = bcrypt.hashSync(password, 10);
  const user   = db.createUser({ first_name, last_name, email, password: hashed, phone: phone||'', role, org_name: org_name||'', city: city||'' });
  db.addActivity('register', `New ${role} registered: ${first_name} ${last_name}`, user.id);
  res.status(201).json({ message: 'Account created successfully! Please login.' });
});

// POST /api/auth/login
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

  const user = db.findUserByEmail(email);
  if (!user || !bcrypt.compareSync(password, user.password))
    return res.status(401).json({ error: 'Invalid email or password' });

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role, name: `${user.first_name} ${user.last_name}` },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
  db.addActivity('login', `${user.first_name} ${user.last_name} logged in`, user.id);
  res.json({
    message: 'Login successful',
    token,
    user: { id: user.id, name: `${user.first_name} ${user.last_name}`, email: user.email, role: user.role, city: user.city }
  });
});

// POST /api/auth/reset-password
router.post('/reset-password', (req, res) => {
  const { email, new_password } = req.body;
  if (!email || !new_password) return res.status(400).json({ error: 'Email and new password required' });
  if (new_password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });

  const user = db.findUserByEmail(email.trim());
  if (!user) return res.status(404).json({ error: 'No account found with this email address' });

  const hashed = bcrypt.hashSync(new_password, 10);
  db.updateUserPassword(user.email, hashed);
  db.addActivity('login', `Password reset successfully for ${user.first_name} ${user.last_name}`, user.id);
  res.json({ message: 'Password reset successfully! Please login with your new password.' });
});

// GET /api/auth/profile
router.get('/profile', verifyToken, (req, res) => {
  const user = db.findUserById(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const { password, ...safe } = user;
  res.json(safe);
});

module.exports = router;
