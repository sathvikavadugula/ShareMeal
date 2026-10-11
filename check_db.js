const { initDB, db } = require('./db/database');
initDB().then(() => {
  console.log('\n========== USERS IN DATABASE ==========');
  const users = db.getAllUsers();
  users.forEach(u => {
    console.log(`ID:${u.id} | Name:${u.first_name} ${u.last_name} | Email:${u.email} | Role:${u.role} | City:${u.city}`);
  });
  console.log(`\nTotal users: ${users.length}`);
  
  console.log('\n========== DONATIONS IN DATABASE ==========');
  const donations = db.getAllDonations();
  donations.forEach(d => {
    console.log(`ID:${d.id} | Food:${d.food_name} | Status:${d.status} | Donor:${d.donor_name}`);
  });
  console.log(`Total donations: ${donations.length}`);
  process.exit(0);
});
