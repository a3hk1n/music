import { db } from '../database.js';
import { cancelSession } from './session-service.js';
import { fullName } from '../utils/format.js';

export function findAffectedSessions(teacherId, startDate, endDate) {
  return db.getCollection('sessions').filter(s =>
    s.teacherId === teacherId &&
    s.date >= startDate &&
    s.date <= endDate &&
    ['Scheduled', 'Pending'].includes(s.status)
  );
}

export function registerLeaveWithBulkActions({ teacherId, startDate, endDate, reason, decisions }, actor) {
  const teacher = db.getCollection('teachers').find(t => t.id === teacherId);
  const leave = db.add('leaves', {
    teacherId, startDate, endDate, reason,
    status: 'approved',
    createdBy: actor,
  });

  let makeupCount = 0;
  let forfeitedCount = 0;

  for (const [sessionId, action] of Object.entries(decisions || {})) {
    if (action === 'makeup') {
      cancelSession(sessionId, `مرخصی استاد: ${reason}`, 'makeup', actor);
      makeupCount++;
    } else if (action === 'forfeited') {
      cancelSession(sessionId, `مرخصی استاد: ${reason}`, 'forfeited', actor);
      forfeitedCount++;
    }
  }

  db.logActivity({
    action: 'leave_created',
    entityType: 'leave',
    entityId: leave.id,
    description: `مرخصی استاد ${fullName(teacher)} ثبت شد (${makeupCount} لغو با جبرانی، ${forfeitedCount} سوختن).`,
    actorRole: actor.role,
    actorId: actor.id,
  });

  return { leave, makeupCount, forfeitedCount };
}
