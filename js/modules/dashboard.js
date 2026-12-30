import { db } from '../database.js';
import { getAuthState } from '../permissions.js';
import { SESSION_STATUS } from '../utils/constants.js';
import { todayISO, toJalaliString } from '../utils/date.js';
import { escapeHTML, formatNum, formatTime, fullName } from '../utils/format.js';
import { getAlerts } from '../services/notification-service.js';

export function renderDashboard(container) {
  const auth = getAuthState();
  const today = todayISO();
  const allStudents = db.getCollection('students');
  const allTeachers = db.getCollection('teachers');
  const allSessions = db.getCollection('sessions');
  const makeups = db.getCollection('makeups');
  const rooms = db.getCollection('rooms');
  const logs = db.getCollection('activityLogs');

  const isTeacher = auth.role === 'teacher';
  const sessions = isTeacher ? allSessions.filter(s => s.teacherId === auth.teacherId) : allSessions;
  const students = isTeacher
    ? allStudents.filter(st => st.primaryTeacherId === auth.teacherId)
    : allStudents;

  const todaySessions = sessions.filter(s => s.date === today).sort((a, b) => a.startTime.localeCompare(b.startTime));
  const completedCount = sessions.filter(s => s.status === 'Completed').length;
  const cancelledCount = sessions.filter(s => ['CancelledWithMakeup', 'CancelledForfeited'].includes(s.status)).length;
  const pendingMakeupsCount = makeups.filter(m =>
    m.status === 'PendingScheduling' && (!isTeacher || m.teacherId === auth.teacherId)
  ).length;
  const upcomingCount = sessions.filter(s => s.date >= today && s.status === 'Scheduled').length;
  const activeStudentsCount = students.filter(s => s.status === 'active').length;
  const activeTeachersCount = allTeachers.filter(t => t.status === 'active').length;

  const alerts = getAlerts();

  // Chart data: sessions per teacher
  const teacherCounts = allTeachers.map(t => ({
    label: t.lastName,
    count: allSessions.filter(s => s.teacherId === t.id).length
  }));
  const maxTeacherCount = Math.max(1, ...teacherCounts.map(x => x.count));

  // Chart data: status distribution
  const statusCounts = Object.entries(SESSION_STATUS).map(([key, val]) => ({
    label: val.label,
    count: sessions.filter(s => s.status === key).length
  }));
  const maxStatusCount = Math.max(1, ...statusCounts.map(x => x.count));

  container.innerHTML = `
    <div class="stats-grid">
      <div class="stat-card"><div><div class="stat-label">${isTeacher ? 'هنرجویان من' : 'کل هنرجویان'}</div><div class="stat-value">${formatNum(students.length)}</div></div><div class="stat-icon"><i class="fa-solid fa-users"></i></div></div>
      <div class="stat-card"><div><div class="stat-label">هنرجویان فعال</div><div class="stat-value text-success">${formatNum(activeStudentsCount)}</div></div><div class="stat-icon"><i class="fa-solid fa-user-check"></i></div></div>
      <div class="stat-card"><div><div class="stat-label">اساتید فعال</div><div class="stat-value text-accent">${formatNum(activeTeachersCount)}</div></div><div class="stat-icon"><i class="fa-solid fa-chalkboard-user"></i></div></div>
      <div class="stat-card"><div><div class="stat-label">کلاس‌های امروز</div><div class="stat-value text-info">${formatNum(todaySessions.length)}</div></div><div class="stat-icon"><i class="fa-solid fa-calendar-day"></i></div></div>
      <div class="stat-card"><div><div class="stat-label">جلسات برگزارشده</div><div class="stat-value text-success">${formatNum(completedCount)}</div></div><div class="stat-icon"><i class="fa-solid fa-circle-check"></i></div></div>
      <div class="stat-card"><div><div class="stat-label">جلسات لغوشده</div><div class="stat-value text-danger">${formatNum(cancelledCount)}</div></div><div class="stat-icon"><i class="fa-solid fa-circle-xmark"></i></div></div>
      <div class="stat-card"><div><div class="stat-label">جبرانی در انتظار</div><div class="stat-value text-warning">${formatNum(pendingMakeupsCount)}</div></div><div class="stat-icon"><i class="fa-solid fa-hourglass-half"></i></div></div>
      <div class="stat-card"><div><div class="stat-label">کلاس‌های آینده</div><div class="stat-value">${formatNum(upcomingCount)}</div></div><div class="stat-icon"><i class="fa-solid fa-clock"></i></div></div>
    </div>

    <div class="dashboard-grid">
      <section class="card">
        <div class="card-header">
          <h2 class="card-title">برنامه امروز (${toJalaliString(today, true)})</h2>
          <a href="#calendar" class="btn btn-secondary btn-sm">مشاهده تقویم</a>
        </div>
        ${todaySessions.length === 0 ? `
          <div class="empty-state">
            <div class="empty-state-icon"><i class="fa-solid fa-music"></i></div>
            <div class="empty-state-title">کلاسی برای امروز ثبت نشده است</div>
            <p>از بخش تقویم یا جلسات می‌توانید جلسه جدید ثبت کنید.</p>
          </div>
        ` : `
          <div class="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>ساعت</th>
                  <th>هنرجو</th>
                  <th>استاد</th>
                  <th>ساز</th>
                  <th>اتاق</th>
                  <th>وضعیت</th>
                </tr>
              </thead>
              <tbody>
                ${todaySessions.map(s => {
                  const st = allStudents.find(x => x.id === s.studentId);
                  const tc = allTeachers.find(x => x.id === s.teacherId);
                  const rm = rooms.find(x => x.id === s.roomId);
                  const stMeta = SESSION_STATUS[s.status] || SESSION_STATUS.Scheduled;
                  return `<tr>
                    <td>${formatTime(s.startTime)} - ${formatTime(s.endTime)}</td>
                    <td class="fw-600">${escapeHTML(fullName(st))}</td>
                    <td>${escapeHTML(fullName(tc))}</td>
                    <td>${escapeHTML(s.instrument)}</td>
                    <td>${escapeHTML(rm?.name || '—')}</td>
                    <td><span class="badge ${stMeta.badge}">${stMeta.label}</span></td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        `}
      </section>

      <section class="card">
        <div class="card-header">
          <h2 class="card-title">هشدارها و فعالیت‌های اخیر</h2>
        </div>
        <div class="mb-2" style="display:flex;flex-direction:column;gap:8px;">
          ${alerts.length ? alerts.map(a => `
            <div class="alert-item ${a.type}">
              <div class="fw-600">${escapeHTML(a.title)}</div>
              <div class="text-secondary" style="font-size:11.5px;">${escapeHTML(a.detail)}</div>
            </div>
          `).join('') : '<div class="text-muted">هشدار فعالی وجود ندارد.</div>'}
        </div>
        <h3 class="card-title mb-1 mt-2" style="font-size:13px;">آخرین تغییرات سیستم</h3>
        <div class="activity-list">
          ${logs.slice(0, 8).map(l => `
            <div class="activity-item">
              <div>${escapeHTML(l.description)}</div>
              <div class="activity-meta">${toJalaliString(l.timestamp)} • نقش: ${l.actorRole === 'teacher' ? 'استاد' : (l.actorRole === 'secretary' ? 'منشی' : 'مدیر')}</div>
            </div>
          `).join('')}
        </div>
      </section>
    </div>

    <div class="charts-grid">
      <section class="card">
        <div class="card-header"><h2 class="card-title">تعداد کلاس‌های هر استاد</h2></div>
        <div class="bar-chart">
          ${teacherCounts.map(item => `
            <div class="bar-row">
              <span>${escapeHTML(item.label)}</span>
              <div class="bar-track"><div class="bar-fill" style="width:${(item.count / maxTeacherCount) * 100}%"></div></div>
              <span class="fw-600">${formatNum(item.count)}</span>
            </div>
          `).join('')}
        </div>
      </section>
      <section class="card">
        <div class="card-header"><h2 class="card-title">وضعیت جلسات</h2></div>
        <div class="bar-chart">
          ${statusCounts.map(item => `
            <div class="bar-row">
              <span>${escapeHTML(item.label)}</span>
              <div class="bar-track"><div class="bar-fill" style="width:${(item.count / maxStatusCount) * 100}%; background:var(--info);"></div></div>
              <span class="fw-600">${formatNum(item.count)}</span>
            </div>
          `).join('')}
        </div>
      </section>
      <section class="card">
        <div class="card-header"><h2 class="card-title">خلاصه عملیاتی آموزشگاه</h2></div>
        <div class="detail-grid" style="grid-template-columns:1fr 1fr;">
          <div class="detail-item"><div class="detail-label">برنامه‌های روتین</div><div class="detail-value">${formatNum(db.getCollection('recurringSchedules').length)}</div></div>
          <div class="detail-item"><div class="detail-label">اتاق‌های فعال</div><div class="detail-value">${formatNum(rooms.length)}</div></div>
          <div class="detail-item"><div class="detail-label">مرخصی‌های ثبت‌شده</div><div class="detail-value">${formatNum(db.getCollection('leaves').length)}</div></div>
          <div class="detail-item"><div class="detail-label">کل رویدادهای تاریخچه</div><div class="detail-value">${formatNum(logs.length)}</div></div>
        </div>
      </section>
    </div>
  `;
}
