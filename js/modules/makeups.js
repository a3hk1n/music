import { db } from '../database.js';
import { getActorInfo } from '../permissions.js';
import { scheduleMakeupSession } from '../services/makeup-service.js';
import { MAKEUP_STATUS } from '../utils/constants.js';
import { todayISO, toJalaliString } from '../utils/date.js';
import { escapeHTML, fullName } from '../utils/format.js';
import { openModal, closeModal, showToast } from '../utils/helpers.js';

export function renderMakeups(container) {
  const makeups = db.getCollection('makeups');
  const students = db.getCollection('students');
  const teachers = db.getCollection('teachers');

  container.innerHTML = `
    <div class="card">
      <div class="card-header"><h2 class="card-title">تعهدات جلسات جبرانی (${makeups.length})</h2></div>
      ${makeups.length === 0 ? `<div class="empty-state"><div class="empty-state-icon"><i class="fa-solid fa-user-check"></i></div><div class="empty-state-title">هیچ تعهد جبرانی ثبت نشده است</div></div>` : `
        <div class="table-wrapper">
          <table>
            <thead><tr><th>هنرجو</th><th>استاد</th><th>علت لغو اصلی</th><th>تاریخ ایجاد</th><th>وضعیت</th><th>عملیات</th></tr></thead>
            <tbody>
              ${makeups.map(m => {
                const st = students.find(s => s.id === m.studentId);
                const tc = teachers.find(t => t.id === m.teacherId);
                const meta = MAKEUP_STATUS[m.status] || MAKEUP_STATUS.PendingScheduling;
                return `<tr>
                  <td class="fw-600">${escapeHTML(fullName(st))}</td>
                  <td>${escapeHTML(fullName(tc))}</td>
                  <td>${escapeHTML(m.reason)}</td>
                  <td>${toJalaliString(m.createdAt)}</td>
                  <td><span class="badge ${meta.badge}">${meta.label}</span></td>
                  <td>
                    ${m.status === 'PendingScheduling' ? `<button class="btn btn-primary btn-sm" data-sched="${m.id}">تعیین زمان جبرانی</button>` : '—'}
                  </td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      `}
    </div>
  `;

  container.querySelectorAll('[data-sched]').forEach(btn => btn.addEventListener('click', () => {
    const rooms = db.getCollection('rooms');
    openModal({
      title: 'تعیین زمان جلسه جبرانی',
      bodyHTML: `
        <form id="mk-form" class="form-grid">
          <div class="form-group"><label>تاریخ</label><input type="date" name="date" class="form-control" value="${todayISO()}" /></div>
          <div class="form-group"><label>اتاق</label><select name="roomId" class="form-control">${rooms.map(r => `<option value="${r.id}">${escapeHTML(r.name)}</option>`).join('')}</select></div>
          <div class="form-group"><label>شروع</label><input type="time" name="startTime" class="form-control" value="18:00" /></div>
          <div class="form-group"><label>پایان</label><input type="time" name="endTime" class="form-control" value="19:00" /></div>
        </form>
      `,
      footerHTML: `<button class="btn btn-secondary" onclick="document.getElementById('modal-close-btn').click()">انصراف</button><button id="save-mk-btn" class="btn btn-primary">ثبت جلسه جبرانی</button>`,
      onMount(box) {
        box.querySelector('#save-mk-btn').addEventListener('click', () => {
          const fd = new FormData(box.querySelector('#mk-form'));
          scheduleMakeupSession(btn.dataset.sched, Object.fromEntries(fd.entries()), getActorInfo(db));
          showToast('جلسه جبرانی برنامه‌ریزی شد.', 'success');
          closeModal();
          renderMakeups(container);
        });
      }
    });
  }));
}
