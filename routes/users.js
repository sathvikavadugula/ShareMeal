const express = require('express');
const router  = express.Router();
const { db }  = require('../db/database');
const { verifyToken, requireRole } = require('../middleware/auth');

// GET /api/users  (Admin)
router.get('/', verifyToken, requireRole('admin'), (req, res) => {
  const users = db.getAllUsers().map(({ password, ...u }) => u);
  res.json(users);
});

// GET /api/users/pending-ngos  (Admin) - NGOs awaiting verification
router.get('/pending-ngos', verifyToken, requireRole('admin'), (req, res) => {
  const ngos = db.getPendingNGOs().map(({ password, ...u }) => u);
  res.json(ngos);
});

// PUT /api/users/:id/verify  (Admin) - approve or reject NGO
router.put('/:id/verify', verifyToken, requireRole('admin'), (req, res) => {
  const { status } = req.body; // 'approved' or 'rejected'
  if (!['approved','rejected'].includes(status))
    return res.status(400).json({ error: 'Status must be approved or rejected' });

  const user = db.findUserById(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (user.role !== 'ngo') return res.status(400).json({ error: 'User is not an NGO' });

  db.updateUserVerification(req.params.id, status);
  db.addActivity('ngo_verify', `Admin ${status} NGO: ${user.first_name} ${user.last_name}`, req.user.id);

  // Send notification to NGO
  if (status === 'approved') {
    db.addNotification(user.id, 'Account Approved!',
      'Your NGO account has been verified. You can now reserve and collect food donations.', 'success');
  } else {
    db.addNotification(user.id, 'Account Rejected',
      'Your NGO account was not verified. Please contact admin for more information.', 'error');
  }

  res.json({ message: `NGO account ${status} successfully` });
});

// DELETE /api/users/:id  (Admin)
router.delete('/:id', verifyToken, requireRole('admin'), (req, res) => {
  const user = db.findUserById(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (user.role === 'admin') return res.status(400).json({ error: 'Cannot delete admin account' });
  db.deleteUser(req.params.id);
  db.addActivity('delete_user', `Admin deleted user: ${user.first_name} ${user.last_name}`, req.user.id);
  res.json({ message: 'User removed successfully' });
});

module.exports = router;
