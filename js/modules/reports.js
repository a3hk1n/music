import { db } from '../database.js';
import { formatNum, fullName } from '../utils/format.js';
import { downloadFile } from '../utils/helpers.js';

export function renderReports(container) {
  const students = db.getCollection('students');
  const teachers = db.getCollection('teachers');
  const sessions = db.getCollection('sessions');
  const makeups = db.getCollection('makeups');

  const completed = sessions.filter(s => s.status === 'Completed').length;
  const cancelled = sessions.filter(s => ['CancelledWithMakeup', 'CancelledForfeited'].includes(s.status)).length;
  const pending = sessions.filter(s => s.status === 'Pending').length;

  container.innerHTML = `
    <div class="toolbar">
      <div class="text-secondary">گزارش‌های آموزشی و عملیاتی (فاز اول)</div>
      <div class="flex gap-1">
        <button id="export-csv-btn" class="btn btn-primary btn-sm">خروجی CSV جلسات</button>
        <button onclick="window.print()" class="btn btn-secondary btn-sm">چاپ گزارش</button>
      </div>
    </div>

    <div class="stats-grid">
      <div class="stat-card"><div><div class="stat-label">کل جلسات</div><div class="stat-value">${formatNum(sessions.length)}</div></div><div class="stat-icon"><i class="fa-solid fa-chart-simple"></i></div></div>
      <div class="stat-card"><div><div class="stat-label">برگزارشده</div><div class="stat-value text-success">${formatNum(completed)}</div></div><div class="stat-icon"><i class="fa-solid fa-circle-check"></i></div></div>
      <div class="stat-card"><div><div class="stat-label">لغوشده</div><div class="stat-value text-danger">${formatNum(cancelled)}</div></div><div class="stat-icon"><i class="fa-solid fa-circle-xmark"></i></div></div>
      <div class="stat-card"><div><div class="stat-label">تعهدات جبرانی</div><div class="stat-value text-warning">${formatNum(makeups.length)}</div></div><div class="stat-icon"><i class="fa-solid fa-hourglass-half"></i></div></div>
    </div>

    <div class="card">
      <div class="card-header"><h2 class="card-title">عملکرد اساتید</h2></div>
      <div class="table-wrapper">
        <table>
          <thead><tr><th>نام استاد</th><th>تعداد هنرجویان</th><th>کل جلسات</th><th>برگزارشده</th><th>لغوشده</th><th>معلق</th></tr></thead>
          <tbody>
            ${teachers.map(t => {
              const ts = sessions.filter(s => s.teacherId === t.id);
              return `<tr>
                <td class="fw-600">${fullName(t)}</td>
                <td>${formatNum(students.filter(s => s.primaryTeacherId === t.id).length)}</td>
                <td>${formatNum(ts.length)}</td>
                <td class="text-success">${formatNum(ts.filter(x => x.status === 'Completed').length)}</td>
                <td class="text-danger">${formatNum(ts.filter(x => ['CancelledWithMakeup', 'CancelledForfeited'].includes(x.status)).length)}</td>
                <td class="text-warning">${formatNum(ts.filter(x => x.status === 'Pending').length)}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  container.querySelector('#export-csv-btn').addEventListener('click', () => {
    const header = 'id,date,startTime,endTime,instrument,status\n';
    const rows = sessions.map(s => `${s.id},${s.date},${s.startTime},${s.endTime},${s.instrument},${s.status}`).join('\n');
    downloadFile('\uFEFF' + header + rows, 'maestro-sessions-report.csv', 'text/csv;charset=utf-8');
  });
}
