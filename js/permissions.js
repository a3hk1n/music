let state = {
  role: 'admin', // admin | secretary | teacher
  teacherId: 't_1',
};

export function getAuthState() {
  return { ...state };
}

export function setRole(role, teacherId = null) {
  state.role = role;
  if (teacherId) state.teacherId = teacherId;
}

export function getActorInfo(db) {
  if (state.role === 'admin') return { role: 'admin', id: 'admin_1', name: 'مدیر آموزشگاه' };
  if (state.role === 'secretary') return { role: 'secretary', id: 'sec_1', name: 'منشی آموزشگاه' };
  const t = db.getCollection('teachers').find(x => x.id === state.teacherId);
  return { role: 'teacher', id: state.teacherId, name: t ? `${t.firstName} ${t.lastName}` : 'استاد' };
}

const ROLE_ACCESS = {
  admin: ['dashboard', 'calendar', 'students', 'teachers', 'sessions', 'makeups', 'leaves', 'reports', 'settings'],
  secretary: ['dashboard', 'calendar', 'students', 'teachers', 'sessions', 'makeups', 'leaves', 'reports'],
  teacher: ['dashboard', 'calendar', 'students', 'sessions', 'leaves'],
};

export function canAccessPage(page) {
  const allowed = ROLE_ACCESS[state.role] || [];
  return allowed.includes(page);
}

export function getAllowedPages() {
  return ROLE_ACCESS[state.role] || [];
}

export function canManageSettings() {
  return state.role === 'admin';
}
