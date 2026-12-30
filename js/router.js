import { canAccessPage } from './permissions.js';
import { renderDashboard } from './modules/dashboard.js';
import { renderCalendar } from './modules/calendar.js';
import { renderStudents } from './modules/students.js';
import { renderTeachers } from './modules/teachers.js';
import { renderSessions } from './modules/sessions.js';
import { renderMakeups } from './modules/makeups.js';
import { renderLeaves } from './modules/leaves.js';
import { renderReports } from './modules/reports.js';
import { renderSettings } from './modules/settings.js';

export const ROUTES = {
  dashboard: { title: 'داشبورد', icon: '<i class="fa-solid fa-chart-pie"></i>', render: renderDashboard },
  calendar: { title: 'تقویم کلاس‌ها', icon: '<i class="fa-solid fa-calendar-days"></i>', render: renderCalendar },
  students: { title: 'هنرجویان', icon: '<i class="fa-solid fa-user-graduate"></i>', render: renderStudents },
  teachers: { title: 'اساتید', icon: '<i class="fa-solid fa-chalkboard-user"></i>', render: renderTeachers },
  sessions: { title: 'جلسات', icon: '<i class="fa-solid fa-music"></i>', render: renderSessions },
  makeups: { title: 'جلسات جبرانی', icon: '<i class="fa-solid fa-rotate-right"></i>', render: renderMakeups },
  leaves: { title: 'مرخصی اساتید', icon: '<i class="fa-solid fa-calendar-xmark"></i>', render: renderLeaves },
  reports: { title: 'گزارش‌ها', icon: '<i class="fa-solid fa-chart-column"></i>', render: renderReports },
  settings: { title: 'تنظیمات', icon: '<i class="fa-solid fa-gear"></i>', render: renderSettings },
};

export function navigate(page) {
  const target = canAccessPage(page) ? page : 'dashboard';
  const route = ROUTES[target];
  document.getElementById('page-title').textContent = route.title;
  const main = document.getElementById('main-content');
  route.render(main);
  document.querySelectorAll('.nav-item').forEach(el => el.classList.toggle('active', el.dataset.page === target));
  window.location.hash = target;
}
