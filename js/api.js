// ========================================
//  ShareMeal Frontend API & Role Helper
// ========================================

const API_BASE = window.location.origin.startsWith('http') 
  ? window.location.origin + '/api' 
  : 'http://localhost:3000/api';

// ===== AUTH HELPERS =====
function getToken() { return localStorage.getItem('sm_token'); }
function getUser()  {
  const u = localStorage.getItem('sm_user');
  try { return u ? JSON.parse(u) : null; } catch(e) { return null; }
}
function saveAuth(token, user) {
  localStorage.setItem('sm_token', token);
  localStorage.setItem('sm_user', JSON.stringify(user));
}
function clearAuth() {
  localStorage.removeItem('sm_token');
  localStorage.removeItem('sm_user');
}
function isLoggedIn() { return !!getToken(); }

// ===== ROLE ACCESS GUARD =====
function requireAuthRole(allowedRoles = []) {
  const user = getUser();
  const token = getToken();
  if (!token || !user) {
    showToast('Please login to access this page');
    window.location.href = 'login.html';
    return false;
  }
  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    showToast(`Access restricted to ${allowedRoles.join('/')} only`);
    if (user.role === 'donor') window.location.href = 'donor.html';
    else if (user.role === 'ngo') window.location.href = 'ngo.html';
    else if (user.role === 'admin') window.location.href = 'admin.html';
    else window.location.href = 'index.html';
    return false;
  }
  return true;
}

// ===== API REQUEST WRAPPER =====
async function apiRequest(method, endpoint, body = null, requireAuth = false) {
  const headers = { 'Content-Type': 'application/json' };
  if (requireAuth) {
    const token = getToken();
    if (!token) {
      showToast('Please login first');
      window.location.href = 'login.html';
      return null;
    }
    headers['Authorization'] = `Bearer ${token}`;
  }
  const options = { method, headers };
  if (body) options.body = JSON.stringify(body);
  try {
    const res = await fetch(`${API_BASE}${endpoint}`, options);
    const data = await res.json();
    if (!res.ok) {
      showToast(' ' + (data.error || 'Request failed'));
      return null;
    }
    return data;
  } catch (err) {
    showToast('Cannot connect to server. Ensure server is running.');
    return null;
  }
}

// ===== AUTH API =====
async function apiRegister(formData) {
  return apiRequest('POST', '/auth/register', formData);
}
async function apiLogin(email, password) {
  const data = await apiRequest('POST', '/auth/login', { email, password });
  if (data && data.token) { saveAuth(data.token, data.user); }
  return data;
}
function apiLogout() {
  clearAuth();
  showToast('Logged out successfully');
  setTimeout(() => { window.location.href = 'index.html'; }, 300);
}

// ===== DONATIONS API =====
async function apiGetDonations(filters = {}) {
  const params = new URLSearchParams(filters).toString();
  return apiRequest('GET', `/donations?${params}`);
}
async function apiGetDonationHistory() {
  return apiRequest('GET', '/donations/history', null, true);
}
async function apiAddDonation(formData) {
  return apiRequest('POST', '/donations', formData, true);
}
async function apiEditDonation(id, formData) {
  return apiRequest('PUT', `/donations/${id}`, formData, true);
}
async function apiDeleteDonation(id) {
  return apiRequest('DELETE', `/donations/${id}`, null, true);
}
async function apiReserveDonation(id) {
  return apiRequest('PUT', `/donations/${id}/reserve`, {}, true);
}
async function apiCollectDonation(id) {
  return apiRequest('PUT', `/donations/${id}/collect`, {}, true);
}
async function apiApproveDonation(id) {
  return apiRequest('PUT', `/donations/${id}/approve`, {}, true);
}

// ===== USERS & NGO VERIFICATION API =====
async function apiGetUsers() {
  return apiRequest('GET', '/users', null, true);
}
async function apiGetPendingNGOs() {
  return apiRequest('GET', '/users/pending-ngos', null, true);
}
async function apiVerifyNGO(id, status) {
  return apiRequest('PUT', `/users/${id}/verify`, { status }, true);
}
async function apiDeleteUser(id) {
  return apiRequest('DELETE', `/users/${id}`, null, true);
}

// ===== NOTIFICATIONS API =====
async function apiGetNotifications(limit = 20) {
  return apiRequest('GET', `/notifications?limit=${limit}`, null, true);
}
async function apiMarkNotifRead(id) {
  return apiRequest('PUT', `/notifications/${id}/read`, null, true);
}
async function apiMarkAllRead() {
  return apiRequest('PUT', '/notifications/read-all', null, true);
}

// ===== STATS & ACTIVITY API =====
async function apiGetStats() {
  return apiRequest('GET', '/stats');
}
async function apiGetActivity(limit = 10) {
  return apiRequest('GET', `/activity?limit=${limit}`);
}

// ===== DYNAMIC NAVBAR RENDERING =====
function updateNavbar() {
  const user = getUser();
  const navLinks = document.getElementById('navLinks');
  const navAuth  = document.querySelector('.nav-auth');
  const currentPath = window.location.pathname.split('/').pop() || 'index.html';

  if (navLinks) {
    let linksHtml = `<li><a href="index.html" class="${currentPath==='index.html'?'active':''}">Home</a></li>`;

    if (!user) {
      // Guest
      linksHtml += `
        <li><a href="index.html#how-it-works">How It Works</a></li>
        <li><a href="login.html" class="${currentPath==='login.html'?'active':''}">Login</a></li>
        <li><a href="register.html" class="${currentPath==='register.html'?'active':''}">Register</a></li>
      `;
    } else if (user.role === 'donor') {
      linksHtml += `
        <li><a href="donor.html" class="${currentPath==='donor.html'?'active':''}">Donor Dashboard</a></li>
        <li><a href="history.html" class="${currentPath==='history.html'?'active':''}">My History</a></li>
        <li><a href="notifications.html" class="${currentPath==='notifications.html'?'active':''}">Notifications</a></li>
      `;
    } else if (user.role === 'ngo') {
      linksHtml += `
        <li><a href="ngo.html" class="${currentPath==='ngo.html'?'active':''}">NGO Dashboard</a></li>
        <li><a href="history.html" class="${currentPath==='history.html'?'active':''}">My Pickups</a></li>
        <li><a href="notifications.html" class="${currentPath==='notifications.html'?'active':''}">Notifications</a></li>
      `;
    } else if (user.role === 'admin') {
      linksHtml += `
        <li><a href="admin.html" class="${currentPath==='admin.html'?'active':''}">Admin Panel</a></li>
        <li><a href="dashboard.html" class="${currentPath==='dashboard.html'?'active':''}">Live Dashboard</a></li>
        <li><a href="history.html" class="${currentPath==='history.html'?'active':''}">All Donations</a></li>
      `;
    }

    navLinks.innerHTML = linksHtml;
  }

  // Dynamic hero roles greeting on landing page if user is logged in
  const heroRoles = document.getElementById('heroRoles');
  if (heroRoles && user) {
    let dashboardLink = 'donor.html';
    let roleTitle = 'Food Donor';
    let btnText = '🥗 Go to Donor Dashboard';
    if (user.role === 'ngo') {
      dashboardLink = 'ngo.html';
      roleTitle = 'NGO Partner';
      btnText = '🏢 Go to NGO Dashboard';
    } else if (user.role === 'admin') {
      dashboardLink = 'admin.html';
      roleTitle = 'Administrator';
      btnText = '👑 Go to Admin Panel';
    }

    heroRoles.innerHTML = `
      <div style="grid-column: 1 / -1; background:#fff; border-radius:12px; padding:20px 24px; box-shadow:var(--shadow); border-left:4px solid var(--green); display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:16px;">
        <div>
          <span style="font-size:0.8rem; text-transform:uppercase; letter-spacing:1px; color:var(--text-muted); font-weight:700;">Logged in as ${roleTitle}</span>
          <h3 style="margin:4px 0 0; color:var(--dark); font-size:1.25rem;">Welcome back, ${user.name}!</h3>
        </div>
        <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
          <a href="${dashboardLink}" class="btn btn-primary btn-md">${btnText}</a>
          ${user.role === 'admin' ? '<a href="dashboard.html" class="btn btn-outline btn-md">📊 Live Dashboard</a>' : '<a href="history.html" class="btn btn-outline btn-md">📋 My History</a>'}
          <button class="btn btn-outline btn-md" onclick="apiLogout()" style="color:#d32f2f; border-color:#d32f2f;">Logout</button>
        </div>
      </div>
    `;
  }

  if (navAuth) {
    if (user) {
      const roleBadge = user.role === 'admin' ? '👑 Admin' : user.role === 'ngo' ? '🏢 NGO' : '🥗 Donor';
      navAuth.innerHTML = `
        <span style="font-weight:600; font-size:0.9rem; color:#2e7d32; display:flex; align-items:center; gap:6px;">
          <span>${user.name}</span>
          <span style="background:#e8f5e9; color:#2e7d32; padding:2px 8px; border-radius:12px; font-size:0.75rem;">${roleBadge}</span>
        </span>
        <button class="btn btn-outline btn-sm" style="margin-left:8px;" onclick="apiLogout()">Logout</button>
      `;
    } else {
      navAuth.innerHTML = `
        <a href="login.html" class="btn btn-outline btn-sm">🔑 Login</a>
        <a href="register.html" class="btn btn-primary btn-sm">📝 Register</a>
      `;
    }
  }
}

// ===== TIME FORMATTER =====
function timeAgo(dateStr) {
  if (!dateStr) return '-';
  const diff = Math.floor((Date.now() - new Date(dateStr)) / 1000);
  if (diff < 60) return 'Just now';
  if (diff < 3600) return Math.floor(diff/60) + ' min ago';
  if (diff < 86400) return Math.floor(diff/3600) + ' hr ago';
  return Math.floor(diff/86400) + ' day(s) ago';
}

// ===== EXPIRY COUNTDOWN FORMATTER =====
function getExpiryBadge(expiryDatetime) {
  if (!expiryDatetime) return '';
  const now = new Date().getTime();
  const exp = new Date(expiryDatetime).getTime();
  const diff = exp - now;

  // Already expired -> return empty string (since card status already displays "Expired")
  if (diff <= 0) {
    return '';
  }

  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

  let timeText = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;

  if (hours < 3) {
    // Under 3 hours - URGENT RED with bold warning and red background
    return `<span class="badge" style="background:#fee2e2; color:#b91c1c; font-weight:700; border:1px solid #f87171; display:inline-flex; align-items:center; gap:5px; padding:3px 8px;">
      <span style="display:inline-block; width:7px; height:7px; background:#dc2626; border-radius:50%; box-shadow:0 0 6px #ef4444;"></span>
      ⏳ Expires in ${timeText} (Urgent!)
    </span>`;
  } else if (hours < 12) {
    // Under 12 hours - ORANGE WARNING
    return `<span class="badge" style="background:#ffedd5; color:#c2410c; font-weight:700; border:1px solid #fb923c; display:inline-flex; align-items:center; gap:5px; padding:3px 8px;">
      <span style="display:inline-block; width:7px; height:7px; background:#ea580c; border-radius:50%;"></span>
      ⏳ Expires in ${timeText}
    </span>`;
  } else if (hours < 24) {
    // Under 24 hours (Today) - AMBER/YELLOW
    return `<span class="badge" style="background:#fef3c7; color:#b45309; font-weight:600; border:1px solid #fcd34d; padding:3px 8px;">
      ⏳ Expires in ${timeText}
    </span>`;
  } else {
    // More than 24 hours (Fresh) - GREEN
    return `<span class="badge" style="background:#dcfce7; color:#15803d; font-weight:600; border:1px solid #86efac; padding:3px 8px;">
      ⏳ Expires in ${timeText}
    </span>`;
  }
}

// ===== FEEDBACK & RATING API =====
async function apiSubmitFeedback(donationId, rating, comment) {
  return apiRequest('POST', `/donations/${donationId}/feedback`, { rating, comment }, true);
}
async function apiGetFeedback(donationId) {
  return apiRequest('GET', `/donations/${donationId}/feedback`);
}

document.addEventListener('DOMContentLoaded', updateNavbar);
