import { db } from '../database.js';
import { timesOverlap, getWeekdayIndex, addDaysISO } from '../utils/date.js';
import { fullName } from '../utils/format.js';

export function checkConflicts({ date, startTime, endTime, teacherId, studentId, roomId, excludeSessionId = null }) {
  const conflicts = [];
  const sessions = db.getCollection('sessions').filter(s =>
    s.date === date &&
    s.id !== excludeSessionId &&
    !['Rescheduled', 'CancelledWithMakeup', 'CancelledForfeited'].includes(s.status)
  );
  const leaves = db.getCollection('leaves');
  const teachers = db.getCollection('teachers');
  const students = db.getCollection('students');

  const teacher = teachers.find(t => t.id === teacherId);
  if (teacher) {
    const wd = getWeekdayIndex(date);
    if (teacher.workingDays && !teacher.workingDays.includes(wd)) {
      conflicts.push({ severity: 'warning', message: `روز انتخاب‌شده خارج از روزهای کاری استاد ${fullName(teacher)} است.` });
    }
    const onLeave = leaves.some(l => l.teacherId === teacherId && date >= l.startDate && date <= l.endDate);
    if (onLeave) {
      conflicts.push({ severity: 'danger', message: `استاد ${fullName(teacher)} در این تاریخ مرخصی دارد.` });
    }
  }

  for (const s of sessions) {
    if (!timesOverlap(startTime, endTime, s.startTime, s.endTime)) continue;
    if (s.teacherId === teacherId) {
      conflicts.push({ severity: 'danger', message: `تداخل زمانی استاد با جلسه ساعت ${s.startTime} تا ${s.endTime}` });
    }
    if (s.studentId === studentId) {
      const st = students.find(x => x.id === studentId);
      conflicts.push({ severity: 'danger', message: `هنرجو ${fullName(st)} در همین بازه کلاس دیگری دارد.` });
    }
    if (roomId && s.roomId === roomId) {
      conflicts.push({ severity: 'warning', message: `اتاق انتخاب‌شده در ساعت ${s.startTime} تا ${s.endTime} رزرو است.` });
    }
  }

  return conflicts;
}

export function generateRecurringSessions(schedule, actor) {
  const sessions = db.getCollection('sessions');
  const students = db.getCollection('students');
  const st = students.find(x => x.id === schedule.studentId);
  let created = 0;
  let cur = schedule.startDate;
  while (cur <= schedule.endDate) {
    if (getWeekdayIndex(cur) === Number(schedule.weekday)) {
      const exists = sessions.some(s =>
        s.studentId === schedule.studentId &&
        s.teacherId === schedule.teacherId &&
        s.date === cur &&
        s.startTime === schedule.startTime &&
        s.status !== 'Rescheduled'
      );
      if (!exists) {
        db.add('sessions', {
          studentId: schedule.studentId,
          teacherId: schedule.teacherId,
          assignmentId: null,
          date: cur,
          startTime: schedule.startTime,
          endTime: schedule.endTime,
          instrument: st?.instrument || 'پیانو',
          roomId: schedule.roomId || '',
          scheduleType: 'Regular',
          status: 'Scheduled',
          createdBy: actor,
          cancellationReason: '',
          cancellationType: '',
          originalSessionId: null,
          makeupObligationId: null,
          notes: `ایجادشده از برنامه روتین (${schedule.id})`,
        });
        created++;
      }
    }
    cur = addDaysISO(cur, 1);
  }
  return created;
}
