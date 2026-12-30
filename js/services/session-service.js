import { db } from '../database.js';
import { createMakeupObligation, completeMakeupBySession } from './makeup-service.js';
import { fullName } from '../utils/format.js';

export function createSession(payload, actor) {
  const session = db.add('sessions', {
    ...payload,
    status: payload.status || 'Scheduled',
    createdBy: actor,
    cancellationReason: '',
    cancellationType: '',
    originalSessionId: payload.originalSessionId || null,
    makeupObligationId: payload.makeupObligationId || null,
    notes: payload.notes || '',
  });
  const st = db.getCollection('students').find(s => s.id === session.studentId);
  const tc = db.getCollection('teachers').find(t => t.id === session.teacherId);
  db.logActivity({
    action: 'session_created',
    entityType: 'session',
    entityId: session.id,
    description: `${actor.name} یک جلسه جدید برای ${fullName(st)} (استاد ${fullName(tc)}) ثبت کرد.`,
    actorRole: actor.role,
    actorId: actor.id,
  });
  return session;
}

export function markSessionCompleted(sessionId, actor, notes = '') {
  const s = db.update('sessions', sessionId, {
    status: 'Completed',
    notes: notes || undefined,
    completedBy: actor,
    completedAt: new Date().toISOString(),
  });
  if (!s) return null;
  completeMakeupBySession(sessionId);
  const st = db.getCollection('students').find(x => x.id === s.studentId);
  db.logActivity({
    action: 'session_completed',
    entityType: 'session',
    entityId: s.id,
    description: `جلسه ${fullName(st)} توسط ${actor.name} به‌عنوان برگزارشده ثبت شد.`,
    actorRole: actor.role,
    actorId: actor.id,
  });
  return s;
}

export function cancelSession(sessionId, reason, cancelType, actor) {
  const status = cancelType === 'makeup' ? 'CancelledWithMakeup' : 'CancelledForfeited';
  const s = db.update('sessions', sessionId, {
    status,
    cancellationReason: reason,
    cancellationType: cancelType,
    cancelledBy: actor,
    cancelledAt: new Date().toISOString(),
  });
  if (!s) return null;
  if (cancelType === 'makeup') {
    createMakeupObligation(s, reason, actor);
  }
  const st = db.getCollection('students').find(x => x.id === s.studentId);
  db.logActivity({
    action: 'session_cancelled',
    entityType: 'session',
    entityId: s.id,
    description: `جلسه ${fullName(st)} لغو شد (${cancelType === 'makeup' ? 'با حق جبرانی' : 'سوختن جلسه'}) - علت: ${reason}`,
    actorRole: actor.role,
    actorId: actor.id,
  });
  return s;
}

export function rescheduleSession(sessionId, { date, startTime, endTime, roomId, reason }, actor) {
  const original = db.getCollection('sessions').find(x => x.id === sessionId);
  if (!original) return null;
  db.update('sessions', sessionId, {
    status: 'Rescheduled',
    cancellationReason: reason || 'جابه‌جایی زمان کلاس',
    rescheduledBy: actor,
    rescheduledAt: new Date().toISOString(),
  });
  const next = db.add('sessions', {
    studentId: original.studentId,
    teacherId: original.teacherId,
    assignmentId: original.assignmentId,
    date, startTime, endTime,
    instrument: original.instrument,
    roomId: roomId ?? original.roomId,
    scheduleType: original.scheduleType,
    status: 'Scheduled',
    createdBy: actor,
    cancellationReason: '',
    cancellationType: '',
    originalSessionId: original.id,
    makeupObligationId: original.makeupObligationId,
    notes: `منتقل‌شده از ${original.date} ساعت ${original.startTime}. ${reason || ''}`.trim(),
  });
  const st = db.getCollection('students').find(x => x.id === original.studentId);
  db.logActivity({
    action: 'session_rescheduled',
    entityType: 'session',
    entityId: next.id,
    description: `جلسه ${fullName(st)} به تاریخ ${date} ساعت ${startTime} منتقل شد.`,
    actorRole: actor.role,
    actorId: actor.id,
  });
  return next;
}
