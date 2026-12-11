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
    return res.status(400).json({ error: 'Please fill in all required fields' });

  // 1. Name verification (letters & spaces only, 2 to 50 characters)
  const nameRegex = /^[A-Za-z\s]{2,50}$/;
  if (!nameRegex.test(first_name.trim()))
    return res.status(400).json({ error: 'First name must contain only letters (minimum 2 characters)' });
  if (!nameRegex.test(last_name.trim()))
    return res.status(400).json({ error: 'Last name must contain only letters (minimum 2 characters)' });

  // 2. Email verification (strict standard email structure)
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  const cleanEmail = email.trim().toLowerCase();
  if (!emailRegex.test(cleanEmail))
    return res.status(400).json({ error: 'Please enter a valid email address (e.g. name@example.com)' });

  // 3. Phone number verification (10-digit mobile number, optional +91 or 0)
  const phoneClean = (phone || '').replace(/[\s\-\(\)]/g, '');
  const phoneRegex = /^(\+91|91|0)?[6-9]\d{9}$/;
  if (phoneClean && !phoneRegex.test(phoneClean))
    return res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9' });

  // 4. Password constraint (at least 6 characters)
  if (password.length < 6)
    return res.status(400).json({ error: 'Password must be at least 6 characters long' });

  // 5. Role constraint
  if (!['donor', 'ngo'].includes(role))
    return res.status(400).json({ error: 'Role must be either Donor or NGO' });

  // 6. Organization name required for NGOs
  if (role === 'ngo' && (!org_name || !org_name.trim()))
    return res.status(400).json({ error: 'Organization name is required for NGOs' });

  // 7. Duplicate email verification
  if (db.findUserByEmail(cleanEmail))
    return res.status(409).json({ error: 'This email address is already registered. Please login.' });

  const hashed = bcrypt.hashSync(password, 10);
  const user   = db.createUser({ 
    first_name: first_name.trim(), 
    last_name: last_name.trim(), 
    email: cleanEmail, 
    password: hashed, 
    phone: phoneClean, 
    role, 
    org_name: (org_name || '').trim(), 
    city: (city || '').trim() 
  });
  db.addActivity('register', `New ${role} registered: ${first_name.trim()} ${last_name.trim()}`, user.id);
  res.status(201).json({ message: 'Account created successfully! Please login.' });
});

// POST /api/auth/login
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

  const cleanEmail = email.trim().toLowerCase();
  const user = db.findUserByEmail(cleanEmail);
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

  const cleanEmail = email.trim().toLowerCase();
  const user = db.findUserByEmail(cleanEmail);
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

// POST /api/auth/update-location
router.post('/update-location', verifyToken, (req, res) => {
  const { city } = req.body;
  if (!city || !city.trim()) return res.status(400).json({ error: 'City / location is required' });

  const updated = db.updateUserCity(req.user.id, city.trim());
  res.json({ message: 'Location updated successfully', user: { id: updated.id, name: `${updated.first_name} ${updated.last_name}`, email: updated.email, role: updated.role, city: updated.city } });
});

module.exports = router;
