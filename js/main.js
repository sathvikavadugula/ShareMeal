// ===== COUNTER ANIMATION =====
function animateCounter(el, target, duration = 1800) {
  let start = 0;
  const step = target / (duration / 16);
  const timer = setInterval(() => {
    start += step;
    if (start >= target) { el.textContent = target.toLocaleString(); clearInterval(timer); }
    else { el.textContent = Math.floor(start).toLocaleString(); }
  }, 16);
}

// Run counters on home page
window.addEventListener('DOMContentLoaded', () => {
  const totEl = document.getElementById('totalDonations');
  const mealEl = document.getElementById('mealsServed');
  const ngoEl = document.getElementById('activeNgos');
  if (totEl) animateCounter(totEl, 342);
  if (mealEl) animateCounter(mealEl, 12400);
  if (ngoEl) animateCounter(ngoEl, 47);
});

// ===== TOAST NOTIFICATION =====
function showToast(msg) {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.innerHTML = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}

// ===== LIVE ACTIVITY FEED TIMESTAMPS =====
function updateTimes() {
  document.querySelectorAll('.activity-time').forEach((el, i) => {
    const minutes = [2, 5, 8, 12, 15];
    if (minutes[i]) el.textContent = minutes[i] + ' min ago';
  });
}

// ===== SCROLL REVEAL =====
function revealOnScroll() {
  const cards = document.querySelectorAll('.feature-card, .flow-step, .quality-item, .food-card, .dash-stat-card');
  cards.forEach(card => {
    const rect = card.getBoundingClientRect();
    if (rect.top < window.innerHeight - 60) {
      card.style.opacity = '1';
      card.style.transform = 'translateY(0)';
    }
  });
}
document.querySelectorAll('.feature-card, .flow-step, .food-card, .dash-stat-card').forEach(el => {
  el.style.opacity = '0';
  el.style.transform = 'translateY(20px)';
  el.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
});
window.addEventListener('scroll', revealOnScroll);
window.addEventListener('load', revealOnScroll);
