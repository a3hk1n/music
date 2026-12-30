import { db } from '../database.js';
import { getAuthState } from '../permissions.js';
import { fullName } from '../utils/format.js';

export function getAlerts() {
  const auth = getAuthState();
  const sessions = db.getCollection('sessions');
  const makeups = db.getCollection('makeups');
  const students = db.getCollection('students');
  const teachers = db.getCollection('teachers');
  const leaves = db.getCollection('leaves');

  const alerts = [];

  const filteredSessions = auth.role === 'teacher'
    ? sessions.filter(s => s.teacherId === auth.teacherId)
    : sessions;

  const pendingSessions = filteredSessions.filter(s => s.status === 'Pending');
  if (pendingSessions.length) {
    alerts.push({
      type: 'warning',
      title: `${pendingSessions.length} جلسه بدون تعیین وضعیت`,
      detail: 'لطفاً وضعیت برگزاری یا کنسلی جلسات معلق را مشخص کنید.',
    });
  }

  const pendingMakeups = makeups.filter(m =>
    m.status === 'PendingScheduling' && (auth.role !== 'teacher' || m.teacherId === auth.teacherId)
  );
  if (pendingMakeups.length) {
    alerts.push({
      type: 'info',
      title: `${pendingMakeups.length} تعهد جبرانی در انتظار برنامه‌ریزی`,
      detail: 'برای جلوگیری از تجمع جلسات جبرانی، زمان آن‌ها را مشخص کنید.',
    });
  }

  if (auth.role !== 'teacher') {
    const teacherCreated = sessions.filter(s => s.createdBy?.role === 'teacher' && s.status === 'Scheduled');
    if (teacherCreated.length) {
      const s = teacherCreated[0];
      const st = students.find(x => x.id === s.studentId);
      const tc = teachers.find(x => x.id === s.teacherId);
      alerts.push({
        type: 'accent',
        title: `${teacherCreated.length} جلسه ثبت‌شده مستقیم توسط اساتید`,
        detail: `آخرین مورد: استاد ${fullName(tc)} برای ${fullName(st)}`,
      });
    }
  }

  if (leaves.length) {
    alerts.push({
      type: 'danger',
      title: `${leaves.length} مرخصی استاد ثبت‌شده`,
      detail: 'برنامه جلسات متأثر از مرخصی را بررسی کنید.',
    });
  }

  return alerts;
}
