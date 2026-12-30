import { db } from '../database.js';
import { escapeHTML } from '../utils/format.js';
import { downloadFile, showToast } from '../utils/helpers.js';

export function renderSettings(container) {
  const s = db.getAll().settings;

  container.innerHTML = `
    <div class="card mb-2">
      <div class="card-header"><h2 class="card-title">تنظیمات پایه آموزشگاه</h2></div>
      <form id="settings-form" class="form-grid">
        <div class="form-group"><label>نام آموزشگاه</label><input class="form-control" name="academyName" value="${escapeHTML(s.academyName)}" /></div>
        <div class="form-group"><label>شماره تماس</label><input class="form-control" name="phone" value="${escapeHTML(s.phone)}" /></div>
        <div class="form-group full"><label>آدرس</label><input class="form-control" name="address" value="${escapeHTML(s.address)}" /></div>
        <div class="form-group"><label>شروع ساعت کاری</label><input type="time" class="form-control" name="workingHoursStart" value="${s.workingHoursStart}" /></div>
        <div class="form-group"><label>پایان ساعت کاری</label><input type="time" class="form-control" name="workingHoursEnd" value="${s.workingHoursEnd}" /></div>
        <div class="form-group full"><button type="submit" class="btn btn-primary">ذخیره تنظیمات</button></div>
      </form>
    </div>

    <div class="card">
      <div class="card-header"><h2 class="card-title">پشتیبان‌گیری و بازنشانی داده‌ها</h2></div>
      <div class="flex flex-wrap gap-2">
        <button id="backup-btn" class="btn btn-primary">دانلود فایل پشتیبان (JSON)</button>
        <label class="btn btn-secondary" style="cursor:pointer;">
          بازیابی از فایل پشتیبان (Restore)
          <input type="file" id="restore-input" accept=".json" class="hidden" />
        </label>
        <button id="reset-btn" class="btn btn-danger">بازنشانی به داده‌های نمونه</button>
      </div>
    </div>
  `;

  container.querySelector('#settings-form').addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    db.updateSettings(Object.fromEntries(fd.entries()));
    showToast('تنظیمات ذخیره شد.', 'success');
  });

  container.querySelector('#backup-btn').addEventListener('click', () => {
    downloadFile(db.backup(), `maestro-backup-${Date.now()}.json`, 'application/json');
    showToast('فایل پشتیبان دانلود شد.', 'success');
  });

  container.querySelector('#restore-input').addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    if (!confirm('آیا از جایگزینی داده‌های فعلی با این فایل پشتیبان مطمئن هستید؟')) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        db.restore(reader.result);
        showToast('داده‌ها با موفقیت بازیابی شدند.', 'success');
        window.location.reload();
      } catch (err) {
        showToast(err.message || 'خطا در بازیابی فایل پشتیبان.', 'danger');
      }
    };
    reader.readAsText(file);
  });

  container.querySelector('#reset-btn').addEventListener('click', () => {
    if (!confirm('تمام تغییرات فعلی پاک و داده‌های نمونه بازسازی می‌شوند. ادامه می‌دهید؟')) return;
    db.reset();
    showToast('داده‌ها به حالت اولیه بازنشانی شدند.', 'warning');
    window.location.reload();
  });
}
