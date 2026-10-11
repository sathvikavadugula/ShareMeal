// ============================================
//   ShareMeal - SQLite Database (sql.js)
//   Tables: users, donations, activity_log,
//           notifications, ngo_verifications
// ============================================

const fs       = require('fs');
const path     = require('path');
const bcrypt   = require('bcryptjs');
const initSqlJs = require('sql.js');

const DB_FILE = path.join(__dirname, 'sharemeal.db');
let DB = null;

function saveDB() {
  fs.writeFileSync(DB_FILE, Buffer.from(DB.export()));
}

function query(sql, params = []) {
  const stmt = DB.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}

function run(sql, params = []) {
  DB.run(sql, params);
  saveDB();
}

function getOne(sql, params = []) {
  const rows = query(sql, params);
  return rows.length ? rows[0] : null;
}

async function initDB() {
  const SQL = await initSqlJs();
  if (fs.existsSync(DB_FILE)) {
    DB = new SQL.Database(fs.readFileSync(DB_FILE));
    console.log('  [DB] sharemeal.db loaded!');
  } else {
    DB = new SQL.Database();
    console.log('  [DB] sharemeal.db created fresh!');
  }

  // ===== CREATE ALL TABLES =====
  DB.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    first_name TEXT NOT NULL, last_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL, password TEXT NOT NULL,
    phone TEXT DEFAULT '', role TEXT NOT NULL
      CHECK(role IN ('donor','ngo','admin')),
    org_name TEXT DEFAULT '', city TEXT DEFAULT '',
    verified TEXT DEFAULT 'approved'
      CHECK(verified IN ('pending','approved','rejected')),
    created_at TEXT DEFAULT (datetime('now'))
  )`);

  DB.run(`CREATE TABLE IF NOT EXISTS donations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    donor_id INTEGER NOT NULL, food_name TEXT NOT NULL,
    food_type TEXT NOT NULL, quantity INTEGER NOT NULL,
    expiry_datetime TEXT NOT NULL, location TEXT NOT NULL,
    notes TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pending'
      CHECK(status IN ('pending','available','reserved','collected')),
    reserved_by INTEGER DEFAULT NULL,
    reserved_at TEXT DEFAULT NULL, collected_at TEXT DEFAULT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (donor_id) REFERENCES users(id),
    FOREIGN KEY (reserved_by) REFERENCES users(id)
  )`);

  DB.run(`CREATE TABLE IF NOT EXISTS activity_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    action TEXT NOT NULL, description TEXT NOT NULL,
    user_id INTEGER DEFAULT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  )`);

  // NEW: notifications table
  DB.run(`CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL, message TEXT NOT NULL,
    type TEXT DEFAULT 'info'
      CHECK(type IN ('info','success','warning','error')),
    is_read INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id)
  )`);

  saveDB();

  // Seed only Admin if users table is empty
  const count = getOne('SELECT COUNT(*) as c FROM users')?.c || 0;
  if (count === 0) {
    const now = new Date().toISOString();
    // Only Admin account, no fake demo emails
    DB.run(`INSERT INTO users (id,first_name,last_name,email,password,phone,role,org_name,city,verified) 
            VALUES (1,'Admin','ShareMeal','admin@sharemeal.com',?,'','admin','','HQ','approved')`,
      [bcrypt.hashSync('admin123',10)]);

    DB.run(`INSERT INTO activity_log(action,description,user_id) VALUES('system','ShareMeal system initialized',1)`);
    DB.run(`INSERT INTO notifications(user_id,title,message,type) VALUES(1,'Welcome Admin','ShareMeal platform is ready.','success')`);

    saveDB();
    console.log('  [DB] Admin account initialized!');
  } else {
    // Add verified column if missing (migration)
    try { DB.run(`ALTER TABLE users ADD COLUMN verified TEXT DEFAULT 'approved'`); saveDB(); } catch(e){}
    // Add notifications table if missing
    try { DB.run(`CREATE TABLE IF NOT EXISTS notifications (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, title TEXT NOT NULL, message TEXT NOT NULL, type TEXT DEFAULT 'info', is_read INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now')), FOREIGN KEY (user_id) REFERENCES users(id))`); saveDB(); } catch(e){}
  }
}

// ===== DB OPERATIONS =====
const db = {
  // USERS
  findUserByEmail: (email) => getOne(`SELECT * FROM users WHERE email=?`,[email]),
  findUserById:    (id)    => getOne(`SELECT * FROM users WHERE id=?`,[parseInt(id)]),
  getAllUsers:     ()      => query(`SELECT * FROM users ORDER BY id`),
  createUser: (data) => {
    const verified = data.role === 'ngo' ? 'pending' : 'approved';
    run(`INSERT INTO users(first_name,last_name,email,password,phone,role,org_name,city,verified) VALUES(?,?,?,?,?,?,?,?,?)`,
      [data.first_name,data.last_name,data.email,data.password,data.phone||'',data.role,data.org_name||'',data.city||'',verified]);
    return getOne(`SELECT * FROM users WHERE email=?`,[data.email]);
  },
  deleteUser: (id) => run(`DELETE FROM users WHERE id=?`,[parseInt(id)]),
  updateUserVerification: (id, status) => {
    run(`UPDATE users SET verified=? WHERE id=?`,[status,parseInt(id)]);
    return getOne(`SELECT * FROM users WHERE id=?`,[parseInt(id)]);
  },
  getPendingNGOs: () => query(`SELECT * FROM users WHERE role='ngo' AND verified='pending' ORDER BY created_at DESC`),

  // DONATIONS
  getAllDonations: (filters={}) => {
    let sql = `SELECT d.*, u.first_name||' '||u.last_name AS donor_name, u.phone AS donor_phone,
               r.first_name||' '||r.last_name AS reserved_by_name
               FROM donations d JOIN users u ON d.donor_id=u.id
               LEFT JOIN users r ON d.reserved_by=r.id WHERE 1=1`;
    const p=[];
    if(filters.status){sql+=` AND d.status=?`;p.push(filters.status);}
    if(filters.type){sql+=` AND d.food_type=?`;p.push(filters.type);}
    if(filters.city){sql+=` AND d.location LIKE ?`;p.push('%'+filters.city+'%');}
    if(filters.search){sql+=` AND d.food_name LIKE ?`;p.push('%'+filters.search+'%');}
    if(filters.donor_id){sql+=` AND d.donor_id=?`;p.push(parseInt(filters.donor_id));}
    if(filters.reserved_by){sql+=` AND d.reserved_by=?`;p.push(parseInt(filters.reserved_by));}
    sql+=` ORDER BY d.created_at DESC`;
    return query(sql,p);
  },
  getDonationById: (id) => getOne(`SELECT d.*,u.first_name||' '||u.last_name AS donor_name,u.phone AS donor_phone FROM donations d JOIN users u ON d.donor_id=u.id WHERE d.id=?`,[parseInt(id)]),
  createDonation: (data) => {
    run(`INSERT INTO donations(donor_id,food_name,food_type,quantity,expiry_datetime,location,notes,status) VALUES(?,?,?,?,?,?,?,'pending')`,
      [data.donor_id,data.food_name,data.food_type,parseInt(data.quantity),data.expiry_datetime,data.location,data.notes||'']);
    return getOne(`SELECT * FROM donations ORDER BY id DESC LIMIT 1`);
  },
  updateDonation: (id,updates) => {
    const cols=Object.keys(updates).map(k=>`${k}=?`).join(',');
    run(`UPDATE donations SET ${cols} WHERE id=?`,[...Object.values(updates),parseInt(id)]);
    return getOne(`SELECT * FROM donations WHERE id=?`,[parseInt(id)]);
  },
  deleteDonation: (id) => run(`DELETE FROM donations WHERE id=?`,[parseInt(id)]),

  // ACTIVITY
  getActivityLog: (limit=20) => query(`SELECT * FROM activity_log ORDER BY created_at DESC LIMIT ?`,[limit]),
  addActivity: (action,description,user_id) => run(`INSERT INTO activity_log(action,description,user_id) VALUES(?,?,?)`,[action,description,user_id||null]),

  // NOTIFICATIONS
  getNotifications: (user_id,limit=20) => query(`SELECT * FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT ?`,[parseInt(user_id),limit]),
  getUnreadCount: (user_id) => getOne(`SELECT COUNT(*) as c FROM notifications WHERE user_id=? AND is_read=0`,[parseInt(user_id)])?.c||0,
  addNotification: (user_id,title,message,type='info') => run(`INSERT INTO notifications(user_id,title,message,type) VALUES(?,?,?,?)`,[parseInt(user_id),title,message,type]),
  markNotificationRead: (id,user_id) => run(`UPDATE notifications SET is_read=1 WHERE id=? AND user_id=?`,[parseInt(id),parseInt(user_id)]),
  markAllRead: (user_id) => run(`UPDATE notifications SET is_read=1 WHERE user_id=?`,[parseInt(user_id)]),

  // STATS
  getStats: () => {
    const dons=query(`SELECT status,quantity FROM donations`);
    const users=query(`SELECT role,verified FROM users`);
    return {
      total_donations: dons.length,
      available: dons.filter(d=>d.status==='available').length,
      reserved:  dons.filter(d=>d.status==='reserved').length,
      collected: dons.filter(d=>d.status==='collected').length,
      pending:   dons.filter(d=>d.status==='pending').length,
      total_users:  users.filter(u=>u.role!=='admin').length,
      total_donors: users.filter(u=>u.role==='donor').length,
      total_ngos:   users.filter(u=>u.role==='ngo').length,
      pending_ngos: users.filter(u=>u.role==='ngo'&&u.verified==='pending').length,
      total_meals:  dons.filter(d=>d.status==='collected').reduce((s,d)=>s+d.quantity,0),
    };
  }
};

module.exports = { initDB, db };
