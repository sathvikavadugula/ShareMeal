const express = require('express');
const router  = express.Router();
const { db }  = require('../db/database');
const { verifyToken } = require('../middleware/auth');

// GET /api/notifications  - get my notifications
router.get('/', verifyToken, (req, res) => {
  const limit = parseInt(req.query.limit) || 20;
  const notifications = db.getNotifications(req.user.id, limit);
  const unread = db.getUnreadCount(req.user.id);
  res.json({ notifications, unread });
});

// PUT /api/notifications/:id/read  - mark one as read
router.put('/:id/read', verifyToken, (req, res) => {
  db.markNotificationRead(req.params.id, req.user.id);
  res.json({ message: 'Marked as read' });
});

// PUT /api/notifications/read-all  - mark all as read
router.put('/read-all', verifyToken, (req, res) => {
  db.markAllRead(req.user.id);
  res.json({ message: 'All notifications marked as read' });
});

module.exports = router;
