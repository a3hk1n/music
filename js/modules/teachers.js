import { db } from '../database.js';
import { getActorInfo } from '../permissions.js';
import { validateTeacher } from '../services/validation-service.js';
import { SCHEDULE_TYPES, WEEKDAYS_FA } from '../utils/constants.js';
import { escapeHTML, formatNum, fullName } from '../utils/format.js';
import { toJalaliString } from '../utils/date.js';
import { openModal, closeModal, showToast } from '../utils/helpers.js';

export function renderTeachers(container) {
  const teachers = db.getCollection('teachers');
  const students = db.getCollection('students');
  const sessions = db.getCollection('sessions');

  container.innerHTML = `
    <div class="toolbar">
      <div class="text-secondary">مدیریت اساتید، سازهای آموزشی و مدل برنامه‌ریزی</div>
      <button id="add-teacher-btn" class="btn btn-primary">+ ثبت استاد جدید</button>
    </div>
    <div class="card">
      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>نام استاد</th>
              <th>شماره تماس</th>
              <th>سازهای آموزشی</th>
              <th>مدل برنامه‌ریزی</th>
              <th>تعداد هنرجو</th>
              <th>کل جلسات</th>
              <th>وضعیت</th>
              <th>عملیات</th>
            </tr>
          </thead>
          <tbody>
            ${teachers.map(t => {
              const stCount = students.filter(s => s.primaryTeacherId === t.id).length;
              const sesCount = sessions.filter(s => s.teacherId === t.id).length;
              return `<tr>
                <td class="fw-600">${escapeHTML(fullName(t))}</td>
                <td>${escapeHTML(t.phone)}</td>
                <td>${(t.instruments || []).map(i => `<span class="badge badge-accent">${escapeHTML(i)}</span>`).join(' ')}</td>
                <td>${SCHEDULE_TYPES[t.schedulePreferences] || 'ترکیبی'}</td>
                <td>${formatNum(stCount)}</td>
                <td>${formatNum(sesCount)}</td>
                <td><span class="badge ${t.status === 'active' ? 'badge-success' : 'badge-muted'}">${t.status === 'active' ? 'فعال' : 'غیرفعال'}</span></td>
                <td>
                  <button class="btn btn-secondary btn-sm" data-view="${t.id}">پرونده</button>
                  <button class="btn btn-secondary btn-sm" data-edit="${t.id}">ویرایش</button>
                </td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  container.querySelector('#add-teacher-btn').addEventListener('click', () => openTeacherForm(null, container));
  container.querySelectorAll('[data-view]').forEach(btn => btn.addEventListener('click', () => openTeacherProfile(btn.dataset.view)));
  container.querySelectorAll('[data-edit]').forEach(btn => btn.addEventListener('click', () => {
    const t = db.getCollection('teachers').find(x => x.id === btn.dataset.edit);
    openTeacherForm(t, container);
  }));
}

function openTeacherForm(teacher, container) {
  const instruments = db.getAll().settings.instruments || [];
  const isEdit = Boolean(teacher);

  openModal({
    title: isEdit ? `ویرایش استاد: ${fullName(teacher)}` : 'ثبت استاد جدید',
    bodyHTML: `
      <form id="teacher-form" class="form-grid">
        <div class="form-group"><label>نام *</label><input class="form-control" name="firstName" value="${escapeHTML(teacher?.firstName || '')}" required /></div>
        <div class="form-group"><label>نام خانوادگی *</label><input class="form-control" name="lastName" value="${escapeHTML(teacher?.lastName || '')}" required /></div>
        <div class="form-group"><label>شماره تماس *</label><input class="form-control" name="phone" value="${escapeHTML(teacher?.phone || '')}" required /></div>
        <div class="form-group"><label>مدل برنامه‌ریزی</label>
          <select class="form-control" name="schedulePreferences">
            <option value="Regular" ${teacher?.schedulePreferences === 'Regular' ? 'selected' : ''}>روتین (هفتگی)</option>
            <option value="Flexible" ${teacher?.schedulePreferences === 'Flexible' ? 'selected' : ''}>شناور</option>
            <option value="Hybrid" ${!teacher || teacher?.schedulePreferences === 'Hybrid' ? 'selected' : ''}>ترکیبی</option>
          </select>
        </div>
        <div class="form-group full"><label>سازهای قابل آموزش *</label>
          <div class="flex flex-wrap gap-1">
            ${instruments.map(inst => `
              <label style="display:flex;align-items:center;gap:5px;background:var(--card);padding:6px 10px;border-radius:8px;cursor:pointer;">
                <input type="checkbox" name="instruments" value="${escapeHTML(inst)}" ${(teacher?.instruments || []).includes(inst) ? 'checked' : ''} />
                <span>${escapeHTML(inst)}</span>
              </label>
            `).join('')}
          </div>
        </div>
        <div class="form-group"><label>شروع ساعت کاری</label><input type="time" class="form-control" name="workStart" value="${teacher?.workingHours?.start || '10:00'}" /></div>
        <div class="form-group"><label>پایان ساعت کاری</label><input type="time" class="form-control" name="workEnd" value="${teacher?.workingHours?.end || '20:00'}" /></div>
        <div class="form-group full"><label>توضیحات</label><textarea class="form-control" name="notes" rows="2">${escapeHTML(teacher?.notes || '')}</textarea></div>
      </form>
    `,
    footerHTML: `
      <button class="btn btn-secondary" onclick="document.getElementById('modal-close-btn').click()">انصراف</button>
      <button id="save-teacher-btn" class="btn btn-primary">${isEdit ? 'ذخیره' : 'ثبت استاد'}</button>
    `,
    onMount(box) {
      box.querySelector('#save-teacher-btn').addEventListener('click', () => {
        const form = box.querySelector('#teacher-form');
        const fd = new FormData(form);
        const insts = fd.getAll('instruments');
        const data = {
          firstName: fd.get('firstName').trim(),
          lastName: fd.get('lastName').trim(),
          phone: fd.get('phone').trim(),
          instruments: insts,
          schedulePreferences: fd.get('schedulePreferences'),
          workingHours: { start: fd.get('workStart'), end: fd.get('workEnd') },
          workingDays: teacher?.workingDays || [0, 1, 2, 3, 4, 5, 6],
          notes: fd.get('notes'),
          status: teacher?.status || 'active',
        };
        const err = validateTeacher(data);
        if (err) return showToast(err, 'danger');
        const actor = getActorInfo(db);
        if (isEdit) {
          db.update('teachers', teacher.id, data);
          db.logActivity({ action: 'teacher_updated', entityType: 'teacher', entityId: teacher.id, description: `اطلاعات استاد ${fullName(data)} ویرایش شد.`, actorRole: actor.role, actorId: actor.id });
        } else {
          const created = db.add('teachers', data);
          db.logActivity({ action: 'teacher_created', entityType: 'teacher', entityId: created.id, description: `استاد جدید ${fullName(created)} ثبت شد.`, actorRole: actor.role, actorId: actor.id });
        }
        showToast('اطلاعات استاد ذخیره شد.', 'success');
        closeModal();
        renderTeachers(container);
      });
    }
  });
}

function openTeacherProfile(teacherId) {
  const t = db.getCollection('teachers').find(x => x.id === teacherId);
  if (!t) return;
  const students = db.getCollection('students').filter(s => s.primaryTeacherId === t.id);
  const leaves = db.getCollection('leaves').filter(l => l.teacherId === t.id);
  const sessions = db.getCollection('sessions').filter(s => s.teacherId === t.id);

  openModal({
    title: `پرونده استاد: ${fullName(t)}`,
    large: true,
    bodyHTML: `
      <div class="detail-grid">
        <div class="detail-item"><div class="detail-label">شماره تماس</div><div class="detail-value">${escapeHTML(t.phone)}</div></div>
        <div class="detail-item"><div class="detail-label">مدل برنامه‌ریزی</div><div class="detail-value">${SCHEDULE_TYPES[t.schedulePreferences] || 'ترکیبی'}</div></div>
        <div class="detail-item"><div class="detail-label">ساعت کاری</div><div class="detail-value">${t.workingHours?.start || '—'} تا ${t.workingHours?.end || '—'}</div></div>
        <div class="detail-item"><div class="detail-label">تعداد جلسات</div><div class="detail-value">${formatNum(sessions.length)}</div></div>
      </div>
      <div class="mb-2"><strong>روزهای کاری:</strong> ${(t.workingDays || []).map(d => WEEKDAYS_FA[d]).join('، ')}</div>
      <h3 class="card-title mb-1">هنرجویان (${formatNum(students.length)})</h3>
      <div class="flex flex-wrap gap-1 mb-2">
        ${students.map(s => `<span class="badge badge-info">${escapeHTML(fullName(s))} (${escapeHTML(s.instrument)})</span>`).join('') || '<span class="text-muted">هنرجویی ثبت نشده</span>'}
      </div>
      <h3 class="card-title mb-1">مرخصی‌ها (${formatNum(leaves.length)})</h3>
      <div class="activity-list">
        ${leaves.map(l => `<div class="activity-item">${toJalaliString(l.startDate)} تا ${toJalaliString(l.endDate)} — علت: ${escapeHTML(l.reason)}</div>`).join('') || '<div class="text-muted">مرخصی ثبت نشده است.</div>'}
      </div>
    `,
    footerHTML: `<button class="btn btn-secondary" onclick="document.getElementById('modal-close-btn').click()">بستن</button>`
  });
}
