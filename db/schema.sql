-- ============================================
--   ShareMeal Database Schema (MySQL)
--   Run this in phpMyAdmin or MySQL CLI
-- ============================================

CREATE DATABASE IF NOT EXISTS sharemeal;
USE sharemeal;

-- ===== USERS TABLE =====
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  role ENUM('donor','ngo','admin') NOT NULL,
  org_name VARCHAR(200),
  city VARCHAR(100),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ===== DONATIONS TABLE =====
CREATE TABLE IF NOT EXISTS donations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  donor_id INT NOT NULL,
  food_name VARCHAR(200) NOT NULL,
  food_type VARCHAR(100) NOT NULL,
  quantity INT NOT NULL,
  expiry_datetime VARCHAR(50) NOT NULL,
  location TEXT NOT NULL,
  notes TEXT,
  status ENUM('pending','available','reserved','collected') DEFAULT 'pending',
  reserved_by INT DEFAULT NULL,
  reserved_at DATETIME DEFAULT NULL,
  collected_at DATETIME DEFAULT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (donor_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (reserved_by) REFERENCES users(id) ON DELETE SET NULL
);

-- ===== ACTIVITY LOG TABLE =====
CREATE TABLE IF NOT EXISTS activity_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  action VARCHAR(50) NOT NULL,
  description TEXT NOT NULL,
  user_id INT DEFAULT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ===== SEED DEFAULT ADMIN =====
INSERT IGNORE INTO users (first_name, last_name, email, password, role, city)
VALUES ('Admin','ShareMeal','admin@sharemeal.com',
        '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
        'admin','HQ');
-- Default admin password: admin123

-- ===== SEED SAMPLE DONORS =====
INSERT IGNORE INTO users (first_name, last_name, email, password, phone, role, city)
VALUES
('Ravi','Kumar','ravi@mail.com','$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','+91 98765 43210','donor','Hyderabad'),
('Priya','Sharma','priya@mail.com','$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','+91 87654 32109','donor','Bangalore'),
('Hope','NGO','hope@ngo.org','$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','+91 76543 21098','ngo','Hyderabad'),
('Feed','India','feed@ngo.org','$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','+91 65432 10987','ngo','Bangalore');
-- All sample passwords: pass123

-- ===== SEED SAMPLE DONATIONS =====
INSERT IGNORE INTO donations (donor_id, food_name, food_type, quantity, expiry_datetime, location, notes, status)
VALUES
(2,'Biryani','Cooked Meal',50,'2024-09-25 18:00','MG Road, Hyderabad','No allergens','available'),
(2,'White Bread','Baked Goods',80,'2024-09-26 09:00','Jubilee Hills, Hyderabad','Fresh baked today','available'),
(3,'Fresh Salad','Raw Vegetables',25,'2024-09-25 14:00','Koramangala, Bangalore','No dressing','available'),
(2,'Dal Rice','Cooked Meal',120,'2024-09-25 20:00','Ameerpet, Hyderabad','','pending'),
(3,'Fresh Fruits','Fruits',40,'2024-09-27 17:00','Jayanagar, Bangalore','Mixed seasonal fruits','available'),
(2,'Paneer Curry','Cooked Meal',60,'2024-09-25 19:00','Banjara Hills, Hyderabad','','collected');

-- ===== SEED ACTIVITY LOG =====
INSERT INTO activity_log (action, description, user_id) VALUES
('register','Admin ShareMeal registered',1),
('donation','Ravi Kumar donated 50 servings of Biryani',2),
('donation','Ravi Kumar donated 80 servings of White Bread',2),
('donation','Priya Sharma donated 25 servings of Fresh Salad',3),
('collect','Feed India collected Paneer Curry',5);
