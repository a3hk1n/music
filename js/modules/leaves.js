import { db } from '../database.js';
import { getAuthState, getActorInfo } from '../permissions.js';
import { findAffectedSessions, registerLeaveWithBulkActions } from '../services/leave-service.js';
import { todayISO, addDaysISO, toJalaliString } from '../utils/date.js';
import { escapeHTML, fullName } from '../utils/format.js';
import { showToast } from '../utils/helpers.js';

export function renderLeaves(container) {
  const auth = getAuthState();
  const teachers = db.getCollection('teachers');
  const leaves = db.getCollection('leaves').filter(l => auth.role !== 'teacher' || l.teacherId === auth.teacherId);
  const students = db.getCollection('students');

  container.innerHTML = `
    <div class="card mb-2">
      <div class="card-header"><h2 class="card-title">ثبت مرخصی استاد و مدیریت گروهی جلسات</h2></div>
      <form id="leave-check-form" class="form-grid">
        <div class="form-group"><label>استاد</label>
          <select name="teacherId" class="form-control" ${auth.role === 'teacher' ? 'disabled' : ''}>
            ${teachers.map(t => `<option value="${t.id}" ${(auth.role === 'teacher' ? auth.teacherId : '') === t.id ? 'selected' : ''}>${escapeHTML(fullName(t))}</option>`).join('')}
          </select>
        </div>
        <div class="form-group"><label>علت مرخصی</label><input name="reason" class="form-control" placeholder="سفر، بیماری،..." required /></div>
        <div class="form-group"><label>از تاریخ</label><input type="date" name="startDate" class="form-control" value="${todayISO()}" /></div>
        <div class="form-group"><label>تا تاریخ</label><input type="date" name="endDate" class="form-control" value="${addDaysISO(todayISO(), 7)}" /></div>
        <div class="form-group full"><button type="submit" class="btn btn-primary">بررسی جلسات متأثر</button></div>
      </form>
      <div id="affected-box" class="mt-2"></div>
    </div>

    <div class="card">
      <div class="card-header"><h2 class="card-title">مرخصی‌های ثبت‌شده (${leaves.length})</h2></div>
      <div class="table-wrapper">
        <table>
          <thead><tr><th>استاد</th><th>از تاریخ</th><th>تا تاریخ</th><th>علت</th><th>وضعیت</th></tr></thead>
          <tbody>
            ${leaves.map(l => {
              const tc = teachers.find(t => t.id === l.teacherId);
              return `<tr><td class="fw-600">${escapeHTML(fullName(tc))}</td><td>${toJalaliString(l.startDate)}</td><td>${toJalaliString(l.endDate)}</td><td>${escapeHTML(l.reason)}</td><td><span class="badge badge-success">تأییدشده</span></td></tr>`;
            }).join('') || '<tr><td colspan="5" class="text-muted">مرخصی ثبت نشده است.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>
  `;

  container.querySelector('#leave-check-form').addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const teacherId = auth.role === 'teacher' ? auth.teacherId : fd.get('teacherId');
    const startDate = fd.get('startDate');
    const endDate = fd.get('endDate');
    const reason = fd.get('reason').trim();
    const affected = findAffectedSessions(teacherId, startDate, endDate);
    const box = container.querySelector('#affected-box');

    box.innerHTML = `
      <div class="alert-item warning mb-2">${affected.length} جلسه در این بازه تحت تأثیر قرار می‌گیرد.</div>
      ${affected.map(s => {
        const st = students.find(x => x.id === s.studentId);
        return `<div class="flex-between mb-1" style="background:var(--surface);padding:8px 12px;border-radius:8px;">
          <span>${escapeHTML(fullName(st))} — ${toJalaliString(s.date)} ساعت ${s.startTime}</span>
          <select class="form-control" data-decision="${s.id}">
            <option value="makeup">لغو با حق جبرانی</option>
            <option value="forfeited">لغو با سوختن</option>
            <option value="skip">فعلاً بدون تغییر</option>
          </select>
        </div>`;
      }).join('')}
      <button id="confirm-leave-btn" class="btn btn-danger mt-2">تأیید نهایی و ثبت مرخصی</button>
    `;

    box.querySelector('#confirm-leave-btn').addEventListener('click', () => {
      const decisions = {};
      box.querySelectorAll('[data-decision]').forEach(sel => {
        if (sel.value !== 'skip') decisions[sel.dataset.decision] = sel.value;
      });
      registerLeaveWithBulkActions({ teacherId, startDate, endDate, reason, decisions }, getActorInfo(db));
      showToast('مرخصی و تغییرات گروهی ثبت شد.', 'success');
      renderLeaves(container);
    });
  });
}
