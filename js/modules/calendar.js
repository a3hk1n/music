import { db } from '../database.js';
import { getAuthState, getActorInfo } from '../permissions.js';
import { checkConflicts, generateRecurringSessions } from '../services/schedule-service.js';
import { createSession } from '../services/session-service.js';
import { SESSION_STATUS, WEEKDAYS_FA } from '../utils/constants.js';
import { todayISO, addDaysISO, toJalaliString, getWeekdayIndex } from '../utils/date.js';
import { escapeHTML, fullName } from '../utils/format.js';
import { openModal, closeModal, showToast } from '../utils/helpers.js';

let viewMode = 'week'; // day | week | month
let anchorDate = todayISO();
let teacherFilter = '';

export function renderCalendar(container) {
  const auth = getAuthState();
  const teachers = db.getCollection('teachers');
  const students = db.getCollection('students');
  const rooms = db.getCollection('rooms');
  let sessions = db.getCollection('sessions');
  if (auth.role === 'teacher') sessions = sessions.filter(s => s.teacherId === auth.teacherId);
  if (teacherFilter) sessions = sessions.filter(s => s.teacherId === teacherFilter);

  container.innerHTML = `
    <div class="toolbar">
      <div class="filters-group">
        <button class="btn btn-secondary btn-sm" id="cal-prev">→ قبلی</button>
        <button class="btn btn-secondary btn-sm" id="cal-today">امروز</button>
        <button class="btn btn-secondary btn-sm" id="cal-next">بعدی ←</button>
        <span class="fw-600" style="padding:0 8px;">${toJalaliString(anchorDate, true)}</span>
        ${auth.role !== 'teacher' ? `
          <select id="cal-teacher-filter" class="form-control">
            <option value="">همه اساتید</option>
            ${teachers.map(t => `<option value="${t.id}" ${teacherFilter === t.id ? 'selected' : ''}>${escapeHTML(fullName(t))}</option>`).join('')}
          </select>
        ` : ''}
      </div>
      <div class="filters-group">
        <div class="flex gap-1">
          <button class="btn btn-sm ${viewMode === 'day' ? 'btn-primary' : 'btn-secondary'}" data-mode="day">روزانه</button>
          <button class="btn btn-sm ${viewMode === 'week' ? 'btn-primary' : 'btn-secondary'}" data-mode="week">هفتگی</button>
          <button class="btn btn-sm ${viewMode === 'month' ? 'btn-primary' : 'btn-secondary'}" data-mode="month">ماهانه</button>
        </div>
        <button class="btn btn-secondary btn-sm" id="add-recurring-btn">+ برنامه روتین</button>
        <button class="btn btn-primary btn-sm" id="add-session-btn">+ ثبت جلسه</button>
      </div>
    </div>

    <div id="calendar-body" class="card"></div>
  `;

  const body = container.querySelector('#calendar-body');
  if (viewMode === 'day') renderDayView(body, sessions, students, teachers, rooms);
  else if (viewMode === 'week') renderWeekView(body, sessions, students, teachers);
  else renderMonthView(body, sessions, students);

  container.querySelector('#cal-prev').addEventListener('click', () => { anchorDate = addDaysISO(anchorDate, viewMode === 'month' ? -28 : (viewMode === 'week' ? -7 : -1)); renderCalendar(container); });
  container.querySelector('#cal-next').addEventListener('click', () => { anchorDate = addDaysISO(anchorDate, viewMode === 'month' ? 28 : (viewMode === 'week' ? 7 : 1)); renderCalendar(container); });
  container.querySelector('#cal-today').addEventListener('click', () => { anchorDate = todayISO(); renderCalendar(container); });
  container.querySelector('#cal-teacher-filter')?.addEventListener('change', e => { teacherFilter = e.target.value; renderCalendar(container); });
  container.querySelectorAll('[data-mode]').forEach(btn => btn.addEventListener('click', () => { viewMode = btn.dataset.mode; renderCalendar(container); }));
  container.querySelector('#add-session-btn').addEventListener('click', () => openNewSessionModal(anchorDate, container));
  container.querySelector('#add-recurring-btn').addEventListener('click', () => openRecurringModal(container));
}

function renderDayView(body, sessions, students, teachers, rooms) {
  const daySessions = sessions.filter(s => s.date === anchorDate).sort((a, b) => a.startTime.localeCompare(b.startTime));
  if (!daySessions.length) {
    body.innerHTML = `<div class="empty-state"><div class="empty-state-icon"><i class="fa-solid fa-calendar-day"></i></div><div class="empty-state-title">کلاسی در این روز ثبت نشده است</div></div>`;
    return;
  }
  body.innerHTML = `<div class="table-wrapper"><table><thead><tr><th>ساعت</th><th>هنرجو</th><th>استاد</th><th>ساز</th><th>اتاق</th><th>وضعیت</th></tr></thead><tbody>
    ${daySessions.map(s => {
      const st = students.find(x => x.id === s.studentId);
      const tc = teachers.find(x => x.id === s.teacherId);
      const rm = rooms.find(x => x.id === s.roomId);
      const meta = SESSION_STATUS[s.status] || SESSION_STATUS.Scheduled;
      return `<tr><td>${s.startTime} - ${s.endTime}</td><td>${escapeHTML(fullName(st))}</td><td>${escapeHTML(fullName(tc))}</td><td>${escapeHTML(s.instrument)}</td><td>${escapeHTML(rm?.name || '—')}</td><td><span class="badge ${meta.badge}">${meta.label}</span></td></tr>`;
    }).join('')}
  </tbody></table></div>`;
}

function renderWeekView(body, sessions, students, teachers) {
  const today = todayISO();
  const days = Array.from({ length: 7 }, (_, i) => addDaysISO(anchorDate, i - 3));
  body.innerHTML = `<div class="week-grid">
    ${days.map(d => {
      const ds = sessions.filter(s => s.date === d).sort((a, b) => a.startTime.localeCompare(b.startTime));
      return `<div class="week-col">
        <div class="week-col-header ${d === today ? 'text-accent' : ''}">${WEEKDAYS_FA[getWeekdayIndex(d)]}<br><small>${toJalaliString(d)}</small></div>
        ${ds.map(s => {
          const st = students.find(x => x.id === s.studentId);
          return `<div class="calendar-event-chip ${s.status}" title="${escapeHTML(fullName(st))} (${s.startTime})">
            <strong>${s.startTime}</strong> ${escapeHTML(fullName(st))}
          </div>`;
        }).join('') || '<div class="text-muted" style="font-size:11px;text-align:center;margin-top:20px;">خالی</div>'}
      </div>`;
    }).join('')}
  </div>`;
}

function renderMonthView(body, sessions, students) {
  const today = todayISO();
  const days = Array.from({ length: 28 }, (_, i) => addDaysISO(anchorDate, i - 7));
  body.innerHTML = `<div class="calendar-grid-month">
    ${days.map(d => {
      const ds = sessions.filter(s => s.date === d).sort((a, b) => a.startTime.localeCompare(b.startTime));
      return `<div class="calendar-day-cell ${d === today ? 'today' : ''}">
        <div class="calendar-day-num"><span>${toJalaliString(d)}</span></div>
        ${ds.slice(0, 3).map(s => {
          const st = students.find(x => x.id === s.studentId);
          return `<div class="calendar-event-chip ${s.status}">${s.startTime} ${escapeHTML(st?.lastName || '')}</div>`;
        }).join('')}
        ${ds.length > 3 ? `<div class="text-muted" style="font-size:10px;">+${ds.length - 3} جلسه دیگر</div>` : ''}
      </div>`;
    }).join('')}
  </div>`;
}

export function openNewSessionModal(defaultDate, container) {
  const auth = getAuthState();
  const teachers = db.getCollection('teachers').filter(t => t.status === 'active');
  const students = db.getCollection('students').filter(s => s.status === 'active');
  const rooms = db.getCollection('rooms');

  openModal({
    title: 'ثبت جلسه جدید',
    bodyHTML: `
      <form id="new-session-form" class="form-grid">
        <div class="form-group"><label>هنرجو</label>
          <select name="studentId" class="form-control">${students.map(s => `<option value="${s.id}">${escapeHTML(fullName(s))} (${escapeHTML(s.instrument)})</option>`).join('')}</select>
        </div>
        <div class="form-group"><label>استاد</label>
          <select name="teacherId" class="form-control" ${auth.role === 'teacher' ? 'disabled' : ''}>
            ${teachers.map(t => `<option value="${t.id}" ${(auth.role === 'teacher' ? auth.teacherId : '') === t.id ? 'selected' : ''}>${escapeHTML(fullName(t))}</option>`).join('')}
          </select>
        </div>
        <div class="form-group"><label>تاریخ</label><input type="date" name="date" class="form-control" value="${defaultDate || todayISO()}" /></div>
        <div class="form-group"><label>اتاق کلاس</label>
          <select name="roomId" class="form-control">${rooms.map(r => `<option value="${r.id}">${escapeHTML(r.name)}</option>`).join('')}</select>
        </div>
        <div class="form-group"><label>ساعت شروع</label><input type="time" name="startTime" class="form-control" value="16:00" /></div>
        <div class="form-group"><label>ساعت پایان</label><input type="time" name="endTime" class="form-control" value="17:00" /></div>
        <div class="form-group"><label>نوع برنامه</label>
          <select name="scheduleType" class="form-control"><option value="Flexible">شناور</option><option value="Regular">روتین</option><option value="Hybrid">ترکیبی</option></select>
        </div>
        <div class="form-group"><label>توضیحات</label><input name="notes" class="form-control" placeholder="اختیاری" /></div>
      </form>
      <div id="conflict-box" class="mt-2"></div>
    `,
    footerHTML: `
      <button class="btn btn-secondary" onclick="document.getElementById('modal-close-btn').click()">انصراف</button>
      <button id="save-session-btn" class="btn btn-primary">ثبت جلسه</button>
    `,
    onMount(box) {
      box.querySelector('#save-session-btn').addEventListener('click', () => {
        const fd = new FormData(box.querySelector('#new-session-form'));
        const studentId = fd.get('studentId');
        const teacherId = auth.role === 'teacher' ? auth.teacherId : fd.get('teacherId');
        const date = fd.get('date');
        const startTime = fd.get('startTime');
        const endTime = fd.get('endTime');
        const roomId = fd.get('roomId');
        const st = students.find(s => s.id === studentId);
        const conflicts = checkConflicts({ date, startTime, endTime, teacherId, studentId, roomId });
        const boxEl = box.querySelector('#conflict-box');
        if (conflicts.length && !boxEl.dataset.confirmed) {
          boxEl.dataset.confirmed = '1';
          boxEl.innerHTML = conflicts.map(c => `<div class="alert-item ${c.severity} mb-1">${escapeHTML(c.message)}</div>`).join('') +
            `<div class="text-warning" style="font-size:12px;">برای ثبت با وجود تداخل، دوباره روی «ثبت جلسه» کلیک کنید.</div>`;
          return;
        }
        createSession({
          studentId, teacherId, date, startTime, endTime, roomId,
          instrument: st?.instrument || 'پیانو',
          scheduleType: fd.get('scheduleType'),
          notes: fd.get('notes')
        }, getActorInfo(db));
        showToast('جلسه جدید با موفقیت ثبت شد.', 'success');
        closeModal();
        if (container) renderCalendar(container);
      });
    }
  });
}

function openRecurringModal(container) {
  const teachers = db.getCollection('teachers').filter(t => t.status === 'active');
  const students = db.getCollection('students').filter(s => s.status === 'active');
  const rooms = db.getCollection('rooms');
  const today = todayISO();

  openModal({
    title: 'تعریف برنامه هفتگی روتین',
    bodyHTML: `
      <form id="rec-form" class="form-grid">
        <div class="form-group"><label>هنرجو</label><select name="studentId" class="form-control">${students.map(s => `<option value="${s.id}">${escapeHTML(fullName(s))}</option>`).join('')}</select></div>
        <div class="form-group"><label>استاد</label><select name="teacherId" class="form-control">${teachers.map(t => `<option value="${t.id}">${escapeHTML(fullName(t))}</option>`).join('')}</select></div>
        <div class="form-group"><label>روز هفته</label><select name="weekday" class="form-control">${WEEKDAYS_FA.map((d, i) => `<option value="${i}">${d}</option>`).join('')}</select></div>
        <div class="form-group"><label>اتاق</label><select name="roomId" class="form-control">${rooms.map(r => `<option value="${r.id}">${escapeHTML(r.name)}</option>`).join('')}</select></div>
        <div class="form-group"><label>ساعت شروع</label><input type="time" name="startTime" class="form-control" value="16:00" /></div>
        <div class="form-group"><label>ساعت پایان</label><input type="time" name="endTime" class="form-control" value="17:00" /></div>
        <div class="form-group"><label>از تاریخ</label><input type="date" name="startDate" class="form-control" value="${today}" /></div>
        <div class="form-group"><label>تا تاریخ</label><input type="date" name="endDate" class="form-control" value="${addDaysISO(today, 28)}" /></div>
      </form>
    `,
    footerHTML: `
      <button class="btn btn-secondary" onclick="document.getElementById('modal-close-btn').click()">انصراف</button>
      <button id="save-rec-btn" class="btn btn-primary">تولید جلسات روتین</button>
    `,
    onMount(box) {
      box.querySelector('#save-rec-btn').addEventListener('click', () => {
        const fd = new FormData(box.querySelector('#rec-form'));
        const rec = db.add('recurringSchedules', {
          studentId: fd.get('studentId'),
          teacherId: fd.get('teacherId'),
          weekday: Number(fd.get('weekday')),
          startTime: fd.get('startTime'),
          endTime: fd.get('endTime'),
          startDate: fd.get('startDate'),
          endDate: fd.get('endDate'),
          roomId: fd.get('roomId'),
          status: 'active',
        });
        const count = generateRecurringSessions(rec, getActorInfo(db));
        showToast(`${count} جلسه جدید بدون تکراری‌سازی ایجاد شد.`, 'success');
        closeModal();
        renderCalendar(container);
      });
    }
  });
}
