const express = require('express');
const cors    = require('cors');
const path    = require('path');
require('dotenv').config();

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname)));

const { initDB, db } = require('./db/database');

initDB().then(() => {
  app.use('/api/auth',          require('./routes/auth'));
  app.use('/api/donations',     require('./routes/donations'));
  app.use('/api/users',         require('./routes/users'));
  app.use('/api/notifications', require('./routes/notifications'));

  app.get('/api/stats', (req, res) => {
    try { res.json(db.getStats()); }
    catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/activity', (req, res) => {
    try { res.json(db.getActivityLog(parseInt(req.query.limit)||10)); }
    catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'ShareMeal API (SQLite - No XAMPP!)', timestamp: new Date().toISOString() });
  });

  app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));

  app.use((req, res) => {
    if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Endpoint not found' });
    res.status(404).send('Page not found');
  });

  app.use((err, req, res, next) => {
    console.error('Error:', err.message);
    res.status(500).json({ error: 'Internal server error' });
  });

  app.listen(PORT, () => {
    console.log('');
    console.log('  ================================================');
    console.log('   ShareMeal - Node.js + Express + SQLite');
    console.log('  ================================================');
    console.log(`   Website : http://localhost:${PORT}`);
    console.log(`   API     : http://localhost:${PORT}/api`);
    console.log('');
    console.log('   Features: All 15 Functional Requirements!');
    console.log('   - Donor/NGO Registration & Login');
    console.log('   - Food Upload, Validate, Reserve, Collect');
    console.log('   - NGO Verification by Admin');
    console.log('   - Notifications System');
    console.log('   - Donation History');
    console.log('');
    console.log('   Admin Login:');
    console.log('   Email:    admin@sharemeal.com');
    console.log('   Password: admin123');
    console.log('  ================================================');
  });
}).catch(err => { console.error('DB init failed:', err.message); process.exit(1); });

module.exports = app;
