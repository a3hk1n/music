import { db } from '../database.js';
import { fullName } from '../utils/format.js';

export function createMakeupObligation(session, reason, actor) {
  const existing = db.getCollection('makeups').find(m => m.originalSessionId === session.id);
  if (existing) return existing;

  const makeup = db.add('makeups', {
    originalSessionId: session.id,
    studentId: session.studentId,
    teacherId: session.teacherId,
    reason,
    status: 'PendingScheduling',
    scheduledSessionId: null,
    completedAt: null,
  });

  db.update('sessions', session.id, { makeupObligationId: makeup.id });

  const st = db.getCollection('students').find(s => s.id === session.studentId);
  db.logActivity({
    action: 'makeup_created',
    entityType: 'makeup',
    entityId: makeup.id,
    description: `تعهد جبرانی برای ${fullName(st)} به علت «${reason}» ایجاد شد.`,
    actorRole: actor.role,
    actorId: actor.id,
  });
  return makeup;
}

export function scheduleMakeupSession(makeupId, { date, startTime, endTime, roomId }, actor) {
  const makeup = db.getCollection('makeups').find(m => m.id === makeupId);
  if (!makeup) throw new Error('تعهد جبرانی یافت نشد.');
  const st = db.getCollection('students').find(s => s.id === makeup.studentId);

  const session = db.add('sessions', {
    studentId: makeup.studentId,
    teacherId: makeup.teacherId,
    assignmentId: null,
    date, startTime, endTime,
    instrument: st?.instrument || '',
    roomId: roomId || '',
    scheduleType: 'Flexible',
    status: 'Scheduled',
    createdBy: actor,
    cancellationReason: '',
    cancellationType: '',
    originalSessionId: makeup.originalSessionId,
    makeupObligationId: makeup.id,
    notes: 'جلسه جبرانی',
  });

  db.update('makeups', makeup.id, {
    status: 'Scheduled',
    scheduledSessionId: session.id,
  });

  db.logActivity({
    action: 'makeup_scheduled',
    entityType: 'makeup',
    entityId: makeup.id,
    description: `جلسه جبرانی ${fullName(st)} برای تاریخ ${date} ساعت ${startTime} برنامه‌ریزی شد.`,
    actorRole: actor.role,
    actorId: actor.id,
  });
  return session;
}

export function completeMakeupBySession(sessionId) {
  const makeup = db.getCollection('makeups').find(m => m.scheduledSessionId === sessionId);
  if (!makeup) return null;
  return db.update('makeups', makeup.id, { status: 'Completed', completedAt: new Date().toISOString() });
}
