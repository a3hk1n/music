import { db } from './database.js';
import { getAuthState, setRole, getAllowedPages, getActorInfo } from './permissions.js';
import { ROUTES, navigate } from './router.js';
import { todayISO, toJalaliString } from './utils/date.js';
import { getAlerts } from './services/notification-service.js';
import { closeModal } from './utils/helpers.js';
import { escapeHTML, fullName } from './utils/format.js';

function renderSidebarNav() {
  const nav = document.getElementById('sidebar-nav');
  const pages = getAllowedPages();
  nav.innerHTML = pages.map(key => `
    <button class="nav-item" data-page="${key}">
      <span class="nav-icon">${ROUTES[key].icon}</span>
      <span class="nav-label">${ROUTES[key].title}</span>
    </button>
  `).join('');
  nav.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      navigate(btn.dataset.page);
      document.getElementById('sidebar').classList.remove('mobile-open');
      document.getElementById('sidebar-backdrop').classList.remove('show');
    });
  });
}

function updateHeaderIdentity() {
  const actor = getActorInfo(db);
  const roleLabel = actor.role === 'admin' ? 'مدیر (دسترسی کامل)' : (actor.role === 'secretary' ? 'منشی آموزشگاه' : 'استاد');
  document.getElementById('header-user-name').textContent = actor.name;
  document.getElementById('header-user-role').textContent = roleLabel;
  document.getElementById('sidebar-role-name').textContent = actor.name;
  document.getElementById('header-avatar').textContent = actor.name.charAt(0) || 'م';
}

function updateNotifications() {
  const alerts = getAlerts();
  const badge = document.getElementById('notifications-badge');
  badge.textContent = alerts.length;
  badge.classList.toggle('hidden', alerts.length === 0);
  document.getElementById('notifications-list').innerHTML = alerts.length
    ? alerts.map(a => `<div class="alert-item ${a.type}"><div class="fw-600">${escapeHTML(a.title)}</div><div class="text-secondary" style="font-size:11.5px;">${escapeHTML(a.detail)}</div></div>`).join('')
    : '<div class="text-muted" style="padding:12px;">اعلان جدیدی وجود ندارد.</div>';
}

function init() {
  db.initialize();
  document.getElementById('header-date').textContent = toJalaliString(todayISO(), true);

  // Populate teacher selector for role switching
  const tSelect = document.getElementById('teacher-role-select');
  tSelect.innerHTML = db.getCollection('teachers').map(t => `<option value="${t.id}">${escapeHTML(fullName(t))}</option>`).join('');

  document.getElementById('role-select').addEventListener('change', e => {
    const role = e.target.value;
    tSelect.classList.toggle('hidden', role !== 'teacher');
    setRole(role, role === 'teacher' ? tSelect.value : null);
    renderSidebarNav();
    updateHeaderIdentity();
    updateNotifications();
    navigate(window.location.hash.replace('#', '') || 'dashboard');
  });

  tSelect.addEventListener('change', () => {
    if (getAuthState().role === 'teacher') {
      setRole('teacher', tSelect.value);
      updateHeaderIdentity();
      updateNotifications();
      navigate(window.location.hash.replace('#', '') || 'dashboard');
    }
  });

  // Global search
  const searchInput = document.getElementById('global-search');
  const dropdown = document.getElementById('global-search-results');
  searchInput.addEventListener('input', () => {
    const q = searchInput.value.trim().toLowerCase();
    if (!q) { dropdown.classList.add('hidden'); return; }
    const sts = db.getCollection('students').filter(s => fullName(s).toLowerCase().includes(q) || s.phone.includes(q)).slice(0, 5);
    const tcs = db.getCollection('teachers').filter(t => fullName(t).toLowerCase().includes(q)).slice(0, 3);
    dropdown.innerHTML = [
      ...sts.map(s => `<div class="search-result-item" data-go="students"><span>${escapeHTML(fullName(s))}</span><span class="badge badge-info">هنرجو</span></div>`),
      ...tcs.map(t => `<div class="search-result-item" data-go="teachers"><span>${escapeHTML(fullName(t))}</span><span class="badge badge-accent">استاد</span></div>`)
    ].join('') || '<div class="search-result-item text-muted">موردی یافت نشد</div>';
    dropdown.classList.remove('hidden');
    dropdown.querySelectorAll('[data-go]').forEach(el => el.addEventListener('click', () => {
      navigate(el.dataset.go);
      dropdown.classList.add('hidden');
      searchInput.value = '';
    }));
  });

  // Sidebar collapse & mobile drawer
  document.getElementById('sidebar-collapse-btn').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('collapsed');
  });
  document.getElementById('mobile-menu-btn').addEventListener('click', () => {
    document.getElementById('sidebar').classList.add('mobile-open');
    document.getElementById('sidebar-backdrop').classList.add('show');
  });
  document.getElementById('sidebar-backdrop').addEventListener('click', () => {
    document.getElementById('sidebar').classList.remove('mobile-open');
    document.getElementById('sidebar-backdrop').classList.remove('show');
  });

  // Notifications drawer
  document.getElementById('notifications-btn').addEventListener('click', () => {
    updateNotifications();
    document.getElementById('notifications-panel').classList.toggle('hidden');
  });
  document.getElementById('close-notifications-btn').addEventListener('click', () => {
    document.getElementById('notifications-panel').classList.add('hidden');
  });

  // Modal close
  document.getElementById('modal-close-btn').addEventListener('click', closeModal);
  document.getElementById('modal-overlay').addEventListener('click', e => {
    if (e.target.id === 'modal-overlay') closeModal();
  });

  renderSidebarNav();
  updateHeaderIdentity();
  updateNotifications();
  const initialPage = window.location.hash.replace('#', '') || 'dashboard';
  navigate(initialPage);
  window.addEventListener('hashchange', () => navigate(window.location.hash.replace('#', '') || 'dashboard'));
}

init();
