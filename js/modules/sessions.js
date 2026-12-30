import { db } from '../database.js';
import { getAuthState, getActorInfo } from '../permissions.js';
import { markSessionCompleted, cancelSession, rescheduleSession } from '../services/session-service.js';
import { SESSION_STATUS, CANCELLATION_REASONS } from '../utils/constants.js';
import { toJalaliString } from '../utils/date.js';
import { escapeHTML, fullName } from '../utils/format.js';
import { openModal, closeModal, showToast } from '../utils/helpers.js';

let statusFilter = '';

export function renderSessions(container) {
  const auth = getAuthState();
  const students = db.getCollection('students');
  const teachers = db.getCollection('teachers');
  let sessions = db.getCollection('sessions').slice().sort((a, b) => b.date.localeCompare(a.date));
  if (auth.role === 'teacher') sessions = sessions.filter(s => s.teacherId === auth.teacherId);
  if (statusFilter) sessions = sessions.filter(s => s.status === statusFilter);

  container.innerHTML = `
    <div class="toolbar">
      <div class="filters-group">
        <select id="ses-status-filter" class="form-control">
          <option value="">همه وضعیت‌ها</option>
          ${Object.entries(SESSION_STATUS).map(([k, v]) => `<option value="${k}" ${statusFilter === k ? 'selected' : ''}>${v.label}</option>`).join('')}
        </select>
      </div>
      <div class="text-secondary">مجموع: ${sessions.length} جلسه</div>
    </div>

    <div class="card">
      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>تاریخ</th>
              <th>ساعت</th>
              <th>هنرجو</th>
              <th>استاد</th>
              <th>ساز</th>
              <th>وضعیت</th>
              <th>ثبت‌کننده</th>
              <th>عملیات</th>
            </tr>
          </thead>
          <tbody>
            ${sessions.map(s => {
              const st = students.find(x => x.id === s.studentId);
              const tc = teachers.find(x => x.id === s.teacherId);
              const meta = SESSION_STATUS[s.status] || SESSION_STATUS.Scheduled;
              return `<tr>
                <td>${toJalaliString(s.date)}</td>
                <td>${s.startTime} - ${s.endTime}</td>
                <td class="fw-600">${escapeHTML(fullName(st))}</td>
                <td>${escapeHTML(fullName(tc))}</td>
                <td>${escapeHTML(s.instrument)}</td>
                <td><span class="badge ${meta.badge}">${meta.label}</span></td>
                <td>${escapeHTML(s.createdBy?.name || 'سیستم')}</td>
                <td>
                  ${['Scheduled', 'Pending'].includes(s.status) ? `
                    <button class="btn btn-success btn-sm" data-complete="${s.id}">برگزار شد</button>
                    <button class="btn btn-secondary btn-sm" data-reschedule="${s.id}">انتقال</button>
                    <button class="btn btn-danger btn-sm" data-cancel="${s.id}">لغو</button>
                  ` : `<span class="text-muted">${escapeHTML(s.cancellationReason || '—')}</span>`}
                </td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  container.querySelector('#ses-status-filter').addEventListener('change', e => { statusFilter = e.target.value; renderSessions(container); });
  container.querySelectorAll('[data-complete]').forEach(btn => btn.addEventListener('click', () => {
    markSessionCompleted(btn.dataset.complete, getActorInfo(db));
    showToast('جلسه به‌عنوان برگزارشده ثبت شد.', 'success');
    renderSessions(container);
  }));
  container.querySelectorAll('[data-cancel]').forEach(btn => btn.addEventListener('click', () => openCancelModal(btn.dataset.cancel, container)));
  container.querySelectorAll('[data-reschedule]').forEach(btn => btn.addEventListener('click', () => openRescheduleModal(btn.dataset.reschedule, container)));
}

function openCancelModal(sessionId, container) {
  openModal({
    title: 'لغو جلسه',
    bodyHTML: `
      <form id="cancel-form" class="form-grid">
        <div class="form-group full"><label>علت لغو</label>
          <select name="reason" class="form-control">${CANCELLATION_REASONS.map(r => `<option value="${r}">${r}</option>`).join('')}</select>
        </div>
        <div class="form-group full"><label>نوع لغو</label>
          <select name="cancelType" class="form-control">
            <option value="makeup">لغو با حق جبرانی (ایجاد تعهد جبرانی)</option>
            <option value="forfeited">لغو با سوختن جلسه</option>
          </select>
        </div>
      </form>
    `,
    footerHTML: `
      <button class="btn btn-secondary" onclick="document.getElementById('modal-close-btn').click()">انصراف</button>
      <button id="confirm-cancel-btn" class="btn btn-danger">تأیید لغو</button>
    `,
    onMount(box) {
      box.querySelector('#confirm-cancel-btn').addEventListener('click', () => {
        const fd = new FormData(box.querySelector('#cancel-form'));
        cancelSession(sessionId, fd.get('reason'), fd.get('cancelType'), getActorInfo(db));
        showToast('جلسه لغو شد.', 'warning');
        closeModal();
        renderSessions(container);
      });
    }
  });
}

function openRescheduleModal(sessionId, container) {
  const s = db.getCollection('sessions').find(x => x.id === sessionId);
  if (!s) return;
  openModal({
    title: 'جابه‌جایی و انتقال جلسه',
    bodyHTML: `
      <form id="res-form" class="form-grid">
        <div class="form-group"><label>تاریخ جدید</label><input type="date" name="date" class="form-control" value="${s.date}" /></div>
        <div class="form-group"><label>ساعت شروع</label><input type="time" name="startTime" class="form-control" value="${s.startTime}" /></div>
        <div class="form-group"><label>ساعت پایان</label><input type="time" name="endTime" class="form-control" value="${s.endTime}" /></div>
        <div class="form-group"><label>دلیل انتقال</label><input name="reason" class="form-control" placeholder="هماهنگی با هنرجو" /></div>
      </form>
    `,
    footerHTML: `
      <button class="btn btn-secondary" onclick="document.getElementById('modal-close-btn').click()">انصراف</button>
      <button id="confirm-res-btn" class="btn btn-primary">تأیید انتقال</button>
    `,
    onMount(box) {
      box.querySelector('#confirm-res-btn').addEventListener('click', () => {
        const fd = new FormData(box.querySelector('#res-form'));
        rescheduleSession(sessionId, {
          date: fd.get('date'), startTime: fd.get('startTime'),
          endTime: fd.get('endTime'), reason: fd.get('reason')
        }, getActorInfo(db));
        showToast('جلسه با حفظ تاریخچه منتقل شد.', 'success');
        closeModal();
        renderSessions(container);
      });
    }
  });
}
