import { db } from '../database.js';
import { getAuthState, getActorInfo } from '../permissions.js';
import { validateStudent } from '../services/validation-service.js';
import { escapeHTML, formatNum, fullName } from '../utils/format.js';
import { todayISO, toJalaliString } from '../utils/date.js';
import { openModal, closeModal, showToast } from '../utils/helpers.js';

let filters = { q: '', instrument: '', teacherId: '', status: '' };

export function renderStudents(container) {
  const auth = getAuthState();
  const teachers = db.getCollection('teachers');
  const sessions = db.getCollection('sessions');
  const instruments = db.getAll().settings.instruments || [];

  let students = db.getCollection('students');
  if (auth.role === 'teacher') {
    students = students.filter(s => s.primaryTeacherId === auth.teacherId);
  }
  if (filters.q) {
    const q = filters.q.toLowerCase();
    students = students.filter(s =>
      fullName(s).toLowerCase().includes(q) || s.phone.includes(q)
    );
  }
  if (filters.instrument) students = students.filter(s => s.instrument === filters.instrument);
  if (filters.teacherId) students = students.filter(s => s.primaryTeacherId === filters.teacherId);
  if (filters.status) students = students.filter(s => s.status === filters.status);

  container.innerHTML = `
    <div class="toolbar">
      <div class="filters-group">
        <input type="text" id="st-search" class="form-control" placeholder="جستجو نام یا شماره..." value="${escapeHTML(filters.q)}" />
        <select id="st-inst" class="form-control">
          <option value="">همه سازها</option>
          ${instruments.map(i => `<option value="${escapeHTML(i)}" ${filters.instrument === i ? 'selected' : ''}>${escapeHTML(i)}</option>`).join('')}
        </select>
        ${auth.role !== 'teacher' ? `
          <select id="st-teacher" class="form-control">
            <option value="">همه اساتید</option>
            ${teachers.map(t => `<option value="${t.id}" ${filters.teacherId === t.id ? 'selected' : ''}>${escapeHTML(fullName(t))}</option>`).join('')}
          </select>
        ` : ''}
        <select id="st-status" class="form-control">
          <option value="">همه وضعیت‌ها</option>
          <option value="active" ${filters.status === 'active' ? 'selected' : ''}>فعال</option>
          <option value="inactive" ${filters.status === 'inactive' ? 'selected' : ''}>غیرفعال</option>
        </select>
      </div>
      ${auth.role !== 'teacher' ? `<button id="add-student-btn" class="btn btn-primary">+ ثبت هنرجوی جدید</button>` : ''}
    </div>

    <div class="card">
      ${students.length === 0 ? `
        <div class="empty-state">
          <div class="empty-state-icon"><i class="fa-solid fa-user-graduate"></i></div>
          <div class="empty-state-title">هنرجویی یافت نشد</div>
          <p>فیلترها را تغییر دهید یا هنرجوی جدید ثبت کنید.</p>
        </div>
      ` : `
        <div class="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>نام و نام خانوادگی</th>
                <th>شماره تماس</th>
                <th>ساز</th>
                <th>استاد</th>
                <th>تاریخ ثبت‌نام</th>
                <th>وضعیت</th>
                <th>آخرین جلسه</th>
                <th>عملیات</th>
              </tr>
            </thead>
            <tbody>
              ${students.map(s => {
                const tc = teachers.find(t => t.id === s.primaryTeacherId);
                const stSessions = sessions.filter(x => x.studentId === s.id).sort((a, b) => b.date.localeCompare(a.date));
                const lastSes = stSessions[0];
                return `<tr>
                  <td class="fw-600">${escapeHTML(fullName(s))}</td>
                  <td>${escapeHTML(s.phone)}</td>
                  <td>${escapeHTML(s.instrument)}</td>
                  <td>${escapeHTML(fullName(tc))}</td>
                  <td>${toJalaliString(s.registrationDate)}</td>
                  <td><span class="badge ${s.status === 'active' ? 'badge-success' : 'badge-muted'}">${s.status === 'active' ? 'فعال' : 'غیرفعال'}</span></td>
                  <td>${lastSes ? toJalaliString(lastSes.date) : '—'}</td>
                  <td>
                    <button class="btn btn-secondary btn-sm" data-view="${s.id}">پرونده</button>
                    ${auth.role !== 'teacher' ? `
                      <button class="btn btn-secondary btn-sm" data-edit="${s.id}">ویرایش</button>
                      <button class="btn ${s.status === 'active' ? 'btn-danger' : 'btn-success'} btn-sm" data-toggle="${s.id}">
                        ${s.status === 'active' ? 'غیرفعال' : 'فعال'}
                      </button>
                    ` : ''}
                  </td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      `}
    </div>
  `;

  container.querySelector('#st-search')?.addEventListener('input', e => { filters.q = e.target.value; renderStudents(container); });
  container.querySelector('#st-inst')?.addEventListener('change', e => { filters.instrument = e.target.value; renderStudents(container); });
  container.querySelector('#st-teacher')?.addEventListener('change', e => { filters.teacherId = e.target.value; renderStudents(container); });
  container.querySelector('#st-status')?.addEventListener('change', e => { filters.status = e.target.value; renderStudents(container); });
  container.querySelector('#add-student-btn')?.addEventListener('click', () => openStudentForm(null, container));

  container.querySelectorAll('[data-view]').forEach(btn => btn.addEventListener('click', () => openStudentProfile(btn.dataset.view, container)));
  container.querySelectorAll('[data-edit]').forEach(btn => btn.addEventListener('click', () => {
    const s = db.getCollection('students').find(x => x.id === btn.dataset.edit);
    openStudentForm(s, container);
  }));
  container.querySelectorAll('[data-toggle]').forEach(btn => btn.addEventListener('click', () => {
    const s = db.getCollection('students').find(x => x.id === btn.dataset.toggle);
    if (!s) return;
    const next = s.status === 'active' ? 'inactive' : 'active';
    db.update('students', s.id, { status: next });
    const actor = getActorInfo(db);
    db.logActivity({
      action: 'student_status_changed', entityType: 'student', entityId: s.id,
      description: `وضعیت هنرجو ${fullName(s)} به «${next === 'active' ? 'فعال' : 'غیرفعال'}» تغییر کرد.`,
      actorRole: actor.role, actorId: actor.id
    });
    showToast('وضعیت هنرجو به‌روزرسانی شد.', 'success');
    renderStudents(container);
  }));
}

function openStudentForm(student, container) {
  const teachers = db.getCollection('teachers').filter(t => t.status === 'active');
  const instruments = db.getAll().settings.instruments || [];
  const isEdit = Boolean(student);

  openModal({
    title: isEdit ? `ویرایش هنرجو: ${fullName(student)}` : 'ثبت هنرجوی جدید',
    bodyHTML: `
      <form id="student-form" class="form-grid">
        <div class="form-group"><label>نام *</label><input class="form-control" name="firstName" value="${escapeHTML(student?.firstName || '')}" required /></div>
        <div class="form-group"><label>نام خانوادگی *</label><input class="form-control" name="lastName" value="${escapeHTML(student?.lastName || '')}" required /></div>
        <div class="form-group"><label>شماره تماس *</label><input class="form-control" name="phone" placeholder="09123456789" value="${escapeHTML(student?.phone || '')}" required /></div>
        <div class="form-group"><label>شماره تماس جایگزین</label><input class="form-control" name="alternatePhone" value="${escapeHTML(student?.alternatePhone || '')}" /></div>
        <div class="form-group"><label>ساز آموزشی *</label>
          <select class="form-control" name="instrument">${instruments.map(i => `<option value="${escapeHTML(i)}" ${student?.instrument === i ? 'selected' : ''}>${escapeHTML(i)}</option>`).join('')}</select>
        </div>
        <div class="form-group"><label>استاد اصلی *</label>
          <select class="form-control" name="primaryTeacherId">${teachers.map(t => `<option value="${t.id}" ${student?.primaryTeacherId === t.id ? 'selected' : ''}>${escapeHTML(fullName(t))}</option>`).join('')}</select>
        </div>
        <div class="form-group"><label>تاریخ ثبت‌نام</label><input type="date" class="form-control" name="registrationDate" value="${student?.registrationDate || todayISO()}" /></div>
        <div class="form-group"><label>وضعیت</label>
          <select class="form-control" name="status">
            <option value="active" ${student?.status !== 'inactive' ? 'selected' : ''}>فعال</option>
            <option value="inactive" ${student?.status === 'inactive' ? 'selected' : ''}>غیرفعال</option>
          </select>
        </div>
        <div class="form-group full"><label>یادداشت داخلی</label><textarea class="form-control" name="initialNote" rows="2"></textarea></div>
      </form>
    `,
    footerHTML: `
      <button class="btn btn-secondary" onclick="document.getElementById('modal-close-btn').click()">انصراف</button>
      <button id="save-student-btn" class="btn btn-primary">${isEdit ? 'ذخیره تغییرات' : 'ثبت هنرجو'}</button>
    `,
    onMount(box) {
      box.querySelector('#save-student-btn').addEventListener('click', () => {
        const fd = new FormData(box.querySelector('#student-form'));
        const data = Object.fromEntries(fd.entries());
        const err = validateStudent(data, db.getCollection('teachers'));
        if (err) return showToast(err, 'danger');
        const actor = getActorInfo(db);
        if (isEdit) {
          const notes = Array.isArray(student.notes) ? [...student.notes] : [];
          if (data.initialNote?.trim()) {
            notes.unshift({ text: data.initialNote.trim(), date: new Date().toISOString(), by: actor.name });
          }
          db.update('students', student.id, {
            firstName: data.firstName.trim(), lastName: data.lastName.trim(),
            phone: data.phone.trim(), alternatePhone: data.alternatePhone.trim(),
            instrument: data.instrument, primaryTeacherId: data.primaryTeacherId,
            registrationDate: data.registrationDate, status: data.status, notes
          });
          db.logActivity({ action: 'student_updated', entityType: 'student', entityId: student.id, description: `اطلاعات هنرجو ${data.firstName} ${data.lastName} ویرایش شد.`, actorRole: actor.role, actorId: actor.id });
          showToast('تغییرات هنرجو ذخیره شد.', 'success');
        } else {
          const notes = data.initialNote?.trim() ? [{ text: data.initialNote.trim(), date: new Date().toISOString(), by: actor.name }] : [];
          const created = db.add('students', {
            firstName: data.firstName.trim(), lastName: data.lastName.trim(),
            phone: data.phone.trim(), alternatePhone: data.alternatePhone.trim(),
            instrument: data.instrument, primaryTeacherId: data.primaryTeacherId,
            registrationDate: data.registrationDate, status: data.status, notes
          });
          db.logActivity({ action: 'student_created', entityType: 'student', entityId: created.id, description: `هنرجوی جدید ${fullName(created)} ثبت شد.`, actorRole: actor.role, actorId: actor.id });
          showToast('هنرجوی جدید با موفقیت ثبت شد.', 'success');
        }
        closeModal();
        renderStudents(container);
      });
    }
  });
}

function openStudentProfile(studentId, container) {
  const s = db.getCollection('students').find(x => x.id === studentId);
  if (!s) return;
  const tc = db.getCollection('teachers').find(t => t.id === s.primaryTeacherId);
  const sessions = db.getCollection('sessions').filter(x => x.studentId === s.id).sort((a, b) => b.date.localeCompare(a.date));
  const completed = sessions.filter(x => x.status === 'Completed').length;
  const cancelled = sessions.filter(x => ['CancelledWithMakeup', 'CancelledForfeited'].includes(x.status)).length;
  const makeups = db.getCollection('makeups').filter(m => m.studentId === s.id).length;
  const notes = Array.isArray(s.notes) ? s.notes : [];

  openModal({
    title: `پرونده هنرجو: ${fullName(s)}`,
    large: true,
    bodyHTML: `
      <div class="detail-grid">
        <div class="detail-item"><div class="detail-label">شماره تماس</div><div class="detail-value">${escapeHTML(s.phone)}</div></div>
        <div class="detail-item"><div class="detail-label">ساز آموزشی</div><div class="detail-value">${escapeHTML(s.instrument)}</div></div>
        <div class="detail-item"><div class="detail-label">استاد اصلی</div><div class="detail-value">${escapeHTML(fullName(tc))}</div></div>
        <div class="detail-item"><div class="detail-label">تاریخ ثبت‌نام</div><div class="detail-value">${toJalaliString(s.registrationDate)}</div></div>
        <div class="detail-item"><div class="detail-label">برگزارشده</div><div class="detail-value text-success">${formatNum(completed)}</div></div>
        <div class="detail-item"><div class="detail-label">لغوشده</div><div class="detail-value text-danger">${formatNum(cancelled)}</div></div>
        <div class="detail-item"><div class="detail-label">تعهدات جبرانی</div><div class="detail-value text-warning">${formatNum(makeups)}</div></div>
      </div>

      <h3 class="card-title mb-1">یادداشت‌های داخلی</h3>
      <div class="flex gap-1 mb-2">
        <input id="new-note-input" class="form-control" style="flex:1" placeholder="افزودن یادداشت جدید..." />
        <button id="add-note-btn" class="btn btn-primary btn-sm">ثبت یادداشت</button>
      </div>
      <div class="activity-list mb-2" style="max-height:140px;">
        ${notes.length ? notes.map(n => `<div class="activity-item">${escapeHTML(n.text)}<div class="activity-meta">${toJalaliString(n.date)} • ${escapeHTML(n.by || '')}</div></div>`).join('') : '<div class="text-muted">یادداشتی ثبت نشده است.</div>'}
      </div>

      <h3 class="card-title mb-1">تاریخچه جلسات (${formatNum(sessions.length)})</h3>
      <div class="table-wrapper">
        <table>
          <thead><tr><th>تاریخ</th><th>ساعت</th><th>وضعیت</th><th>توضیحات</th></tr></thead>
          <tbody>
            ${sessions.map(x => `<tr><td>${toJalaliString(x.date)}</td><td>${x.startTime} - ${x.endTime}</td><td>${x.status}</td><td>${escapeHTML(x.notes || '—')}</td></tr>`).join('') || '<tr><td colspan="4" class="text-muted">جلسه‌ای ثبت نشده</td></tr>'}
          </tbody>
        </table>
      </div>
    `,
    footerHTML: `<button class="btn btn-secondary" onclick="document.getElementById('modal-close-btn').click()">بستن</button>`,
    onMount(box) {
      box.querySelector('#add-note-btn').addEventListener('click', () => {
        const text = box.querySelector('#new-note-input').value.trim();
        if (!text) return;
        const actor = getActorInfo(db);
        const updatedNotes = [{ text, date: new Date().toISOString(), by: actor.name }, ...notes];
        db.update('students', s.id, { notes: updatedNotes });
        showToast('یادداشت ثبت شد.', 'success');
        openStudentProfile(s.id, container);
      });
    }
  });
}
