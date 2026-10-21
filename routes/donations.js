const express = require('express');
const router  = express.Router();
const { db }  = require('../db/database');
const { verifyToken, requireRole } = require('../middleware/auth');

// GET /api/donations
router.get('/', (req, res) => {
  try { res.json(db.getAllDonations(req.query)); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/donations/history  - donation history for logged-in user
router.get('/history', verifyToken, (req, res) => {
  const user = req.user;
  let donations;
  if (user.role === 'donor') {
    donations = db.getAllDonations({ donor_id: user.id });
  } else if (user.role === 'ngo') {
    donations = db.getAllDonations({ reserved_by: user.id });
  } else {
    donations = db.getAllDonations();
  }
  res.json(donations);
});

// GET /api/donations/:id
router.get('/:id', (req, res) => {
  const d = db.getDonationById(req.params.id);
  if (!d) return res.status(404).json({ error: 'Donation not found' });
  res.json(d);
});

// POST /api/donations  (Donor)
router.post('/', verifyToken, requireRole('donor'), (req, res) => {
  const { food_name, food_type, quantity, expiry_datetime, location, notes } = req.body;
  if (!food_name || !food_type || !quantity || !expiry_datetime || !location)
    return res.status(400).json({ error: 'Missing required fields: food_name, food_type, quantity, expiry_datetime, location' });
  if (quantity < 1)
    return res.status(400).json({ error: 'Quantity must be at least 1' });

  // Expiry date validation: must be in the future
  const expiryDate = new Date(expiry_datetime);
  if (isNaN(expiryDate.getTime()) || expiryDate <= new Date()) {
    return res.status(400).json({ error: 'Invalid Expiry: Food expiry date & time must be in the future.' });
  }

  const donation = db.createDonation({ donor_id: req.user.id, food_name, food_type, quantity, expiry_datetime, location, notes });
  db.addActivity('donation', `${req.user.name} donated ${quantity} servings of ${food_name}`, req.user.id);
  db.addNotification(req.user.id, 'Donation Submitted!',
    `Your donation of ${quantity} servings of ${food_name} is awaiting admin approval.`, 'info');
  res.status(201).json({ message: 'Donation submitted! Awaiting admin approval.', donation });
});

// PUT /api/donations/:id  (Donor/Admin edit)
router.put('/:id', verifyToken, requireRole('donor','admin'), (req, res) => {
  const existing = db.getDonationById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Donation not found' });
  if (req.user.role === 'donor' && existing.donor_id !== req.user.id)
    return res.status(403).json({ error: 'You can only edit your own donations' });
  if (['reserved','collected'].includes(existing.status))
    return res.status(400).json({ error: 'Cannot edit a reserved or collected donation' });

  const { food_name, food_type, quantity, expiry_datetime, location, notes } = req.body;
  const updates = {};
  if (food_name)           updates.food_name       = food_name;
  if (food_type)           updates.food_type       = food_type;
  if (quantity)            updates.quantity        = parseInt(quantity);
  if (expiry_datetime)     updates.expiry_datetime = expiry_datetime;
  if (location)            updates.location        = location;
  if (notes !== undefined) updates.notes           = notes;

  const updated = db.updateDonation(req.params.id, updates);
  res.json({ message: 'Donation updated successfully', donation: updated });
});

// DELETE /api/donations/:id
router.delete('/:id', verifyToken, requireRole('donor','admin'), (req, res) => {
  const existing = db.getDonationById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Donation not found' });
  if (req.user.role === 'donor' && existing.donor_id !== req.user.id)
    return res.status(403).json({ error: 'You can only delete your own donations' });
  if (existing.status === 'reserved')
    return res.status(400).json({ error: 'Cannot delete a reserved donation' });
  db.deleteDonation(req.params.id);
  db.addActivity('delete', `Donation #${req.params.id} (${existing.food_name}) deleted`, req.user.id);
  res.json({ message: 'Donation deleted' });
});

// PUT /api/donations/:id/approve  (Admin)
router.put('/:id/approve', verifyToken, requireRole('admin'), (req, res) => {
  const existing = db.getDonationById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Donation not found' });
  if (existing.status !== 'pending') return res.status(400).json({ error: 'Donation is not pending' });

  // Check if expired
  if (new Date(existing.expiry_datetime) <= new Date()) {
    return res.status(400).json({ error: 'Cannot approve: Food item has already expired. Please remove this record.' });
  }

  db.updateDonation(req.params.id, { status: 'available' });
  db.addActivity('approve', `Admin approved: ${existing.food_name}`, req.user.id);
  // Notify donor
  db.addNotification(existing.donor_id, 'Donation Approved!',
    `Your donation of ${existing.food_name} has been approved and is now visible to NGOs.`, 'success');
  res.json({ message: 'Donation approved and listed as available!' });
});

// PUT /api/donations/:id/reserve  (NGO)
router.put('/:id/reserve', verifyToken, requireRole('ngo'), (req, res) => {
  // Check NGO is verified
  const ngo = db.findUserById(req.user.id);
  if (ngo && ngo.verified !== 'approved')
    return res.status(403).json({ error: 'Your NGO account is not verified yet. Please wait for admin approval.' });

  const existing = db.getDonationById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Donation not found' });
  if (existing.status !== 'available')
    return res.status(400).json({ error: 'This food is not available. It may already be reserved.' });

  // Check if expired
  if (new Date(existing.expiry_datetime) <= new Date()) {
    return res.status(400).json({ error: 'This food donation has expired and cannot be reserved.' });
  }

  const nowTs = new Date().toLocaleString('en-CA', { hour12: false }).replace(',', '');
  db.updateDonation(req.params.id, { status: 'reserved', reserved_by: req.user.id, reserved_at: nowTs });
  db.addActivity('reserve', `${req.user.name} reserved ${existing.food_name}`, req.user.id);

  // Notify donor
  db.addNotification(existing.donor_id, 'Food Reserved!',
    `${req.user.name} has reserved your donation of ${existing.food_name}. They will collect it soon.`, 'info');
  // Notify NGO
  db.addNotification(req.user.id, 'Reservation Confirmed',
    `You reserved ${existing.food_name} (${existing.quantity} servings). Please collect from: ${existing.location}`, 'success');

  res.json({ message: 'Food reserved successfully! Please collect soon.' });
});

// PUT /api/donations/:id/collect  (NGO)
router.put('/:id/collect', verifyToken, requireRole('ngo'), (req, res) => {
  const existing = db.getDonationById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Donation not found' });
  if (existing.status !== 'reserved')
    return res.status(400).json({ error: 'Donation must be reserved first' });
  if (existing.reserved_by !== req.user.id)
    return res.status(403).json({ error: 'Only the reserving NGO can mark as collected' });

  const nowTs = new Date().toLocaleString('en-CA', { hour12: false }).replace(',', '');
  db.updateDonation(req.params.id, { status: 'collected', collected_at: nowTs });
  db.addActivity('collect', `${req.user.name} collected ${existing.food_name}`, req.user.id);

  // Notify donor
  db.addNotification(existing.donor_id, 'Food Collected!',
    `${req.user.name} has successfully collected your donation of ${existing.food_name}. Thank you for donating!`, 'success');
  // Notify NGO
  db.addNotification(req.user.id, 'Collection Complete',
    `You successfully collected ${existing.food_name} (${existing.quantity} servings). Great work!`, 'success');

  res.json({ message: 'Marked as collected. Thank you for making a difference!' });
});

// POST /api/donations/:id/feedback  (Donor or NGO can give feedback/ratings)
router.post('/:id/feedback', verifyToken, (req, res) => {
  const { rating, comment } = req.body;
  if (!rating || rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'Please provide a valid rating between 1 and 5 stars' });
  }

  const donation = db.getDonationById(req.params.id);
  if (!donation) return res.status(404).json({ error: 'Donation not found' });

  // Only donor or the reserved/collected NGO can review
  if (req.user.id !== donation.donor_id && req.user.id !== donation.reserved_by) {
    return res.status(403).json({ error: 'Only participants of this donation can leave feedback' });
  }

  const feedback = db.addFeedback(req.params.id, req.user.id, rating, comment);
  db.addActivity('feedback', `${req.user.name} rated ${donation.food_name} with ${rating} stars`, req.user.id);

  // Notify other participant
  const targetUserId = req.user.id === donation.donor_id ? donation.reserved_by : donation.donor_id;
  if (targetUserId) {
    db.addNotification(targetUserId, '⭐ New Feedback Received!',
      `${req.user.name} left a ${rating}-star rating for ${donation.food_name}: "${comment || 'Great experience!'}"`, 'success');
  }

  res.status(201).json({ message: 'Thank you for your rating & feedback!', feedback });
});

// GET /api/donations/:id/feedback
router.get('/:id/feedback', (req, res) => {
  const feedbacks = db.getFeedbackByDonation(req.params.id);
  res.json(feedbacks);
});

module.exports = router;
