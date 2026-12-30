import { SCHEMA_VERSION, DEFAULT_INSTRUMENTS } from './utils/constants.js';
import { todayISO, addDaysISO } from './utils/date.js';

export function buildSeedData() {
  const today = todayISO();
  const now = new Date().toISOString();

  const rooms = [
    { id: 'room_1', name: 'اتاق ۱ - پیانو آکوستیک', description: 'طبقه اول، عایق صوتی', status: 'active' },
    { id: 'room_2', name: 'اتاق ۲ - زهی و کلاسیک', description: 'مناسب ویولن و گیتار', status: 'active' },
    { id: 'room_3', name: 'اتاق ۳ - موسیقی ایرانی', description: 'تار، سه‌تار و سنتور', status: 'active' },
    { id: 'room_4', name: 'اتاق ۴ - آواز و تئوری', description: 'مجهز به کیبورد و سیستم صوتی', status: 'active' },
  ];

  const teachers = [
    {
      id: 't_1', firstName: 'مهرداد', lastName: 'محمدی', phone: '09121112201',
      instruments: ['پیانو'], workingDays: [0, 2, 4, 6],
      workingHours: { start: '10:00', end: '20:00' }, schedulePreferences: 'Hybrid',
      roomId: 'room_1', status: 'active', notes: 'استاد ارشد پیانو کلاسیک', createdAt: now, updatedAt: now
    },
    {
      id: 't_2', firstName: 'سارا', lastName: 'فرهادی', phone: '09121112202',
      instruments: ['ویولن'], workingDays: [1, 3, 5],
      workingHours: { start: '14:00', end: '20:30' }, schedulePreferences: 'Regular',
      roomId: 'room_2', status: 'active', notes: 'متخصص آموزش کودک و نوجوان', createdAt: now, updatedAt: now
    },
    {
      id: 't_3', firstName: 'پویا', lastName: 'رضوی', phone: '09121112203',
      instruments: ['تار', 'سه‌تار'], workingDays: [0, 1, 3, 4],
      workingHours: { start: '13:00', end: '21:00' }, schedulePreferences: 'Hybrid',
      roomId: 'room_3', status: 'active', notes: 'ردیف‌نواز و مدرس موسیقی دستگاهی', createdAt: now, updatedAt: now
    },
    {
      id: 't_4', firstName: 'نیلوفر', lastName: 'کاظمی', phone: '09121112204',
      instruments: ['گیتار کلاسیک'], workingDays: [2, 4, 6],
      workingHours: { start: '15:00', end: '21:00' }, schedulePreferences: 'Flexible',
      roomId: 'room_2', status: 'active', notes: 'برنامه‌ریزی شناور با هماهنگی هنرجو', createdAt: now, updatedAt: now
    },
    {
      id: 't_5', firstName: 'امیرحسین', lastName: 'نادری', phone: '09121112205',
      instruments: ['سنتور', 'آواز'], workingDays: [0, 3, 6],
      workingHours: { start: '11:00', end: '19:00' }, schedulePreferences: 'Regular',
      roomId: 'room_4', status: 'active', notes: 'مدرس سنتور و صداسازی', createdAt: now, updatedAt: now
    },
  ];

  const students = [
    ['s_1', 'علی', 'رضایی', '09151001001', 'پیانو', 't_1', -90],
    ['s_2', 'زهرا', 'موسوی', '09151001002', 'پیانو', 't_1', -75],
    ['s_3', 'کیان', 'احمدی', '09151001003', 'پیانو', 't_1', -60],
    ['s_4', 'مریم', 'حسینی', '09151001004', 'ویولن', 't_2', -120],
    ['s_5', 'پارسا', 'نوری', '09151001005', 'ویولن', 't_2', -45],
    ['s_6', 'نگار', 'شریفی', '09151001006', 'ویولن', 't_2', -30],
    ['s_7', 'آرش', 'کریمی', '09151001007', 'تار', 't_3', -150],
    ['s_8', 'هلیا', 'صادقی', '09151001008', 'سه‌تار', 't_3', -80],
    ['s_9', 'سینا', 'جلالی', '09151001009', 'تار', 't_3', -40],
    ['s_10', 'دریا', 'مهدوی', '09151001010', 'گیتار کلاسیک', 't_4', -65],
    ['s_11', 'سامان', 'اکبری', '09151001011', 'گیتار کلاسیک', 't_4', -50],
    ['s_12', 'تیام', 'قاسمی', '09151001012', 'گیتار کلاسیک', 't_4', -20],
    ['s_13', 'مهسا', 'طاهری', '09151001013', 'سنتور', 't_5', -100],
    ['s_14', 'رادین', 'بهرامی', '09151001014', 'آواز', 't_5', -35],
    ['s_15', 'آوا', 'سلیمانی', '09151001015', 'سنتور', 't_5', -15],
  ].map(([id, firstName, lastName, phone, instrument, primaryTeacherId, regOffset], idx) => ({
    id, firstName, lastName, phone, alternatePhone: '', instrument, primaryTeacherId,
    registrationDate: addDaysISO(today, regOffset),
    status: idx === 14 ? 'inactive' : 'active',
    notes: [],
    createdAt: now, updatedAt: now
  }));

  const assignments = students.map((s, i) => ({
    id: `asg_${i + 1}`,
    studentId: s.id,
    teacherId: s.primaryTeacherId,
    instrument: s.instrument,
    scheduleType: i % 3 === 0 ? 'Regular' : (i % 3 === 1 ? 'Flexible' : 'Hybrid'),
    startDate: s.registrationDate,
    endDate: null,
    status: 'active',
  }));

  const recurringSchedules = [
    { id: 'rec_1', studentId: 's_1', teacherId: 't_1', weekday: 0, startTime: '16:00', endTime: '17:00', startDate: addDaysISO(today, -14), endDate: addDaysISO(today, 28), roomId: 'room_1', status: 'active' },
    { id: 'rec_2', studentId: 's_4', teacherId: 't_2', weekday: 1, startTime: '17:00', endTime: '18:00', startDate: addDaysISO(today, -14), endDate: addDaysISO(today, 28), roomId: 'room_2', status: 'active' },
    { id: 'rec_3', studentId: 's_7', teacherId: 't_3', weekday: 3, startTime: '18:00', endTime: '19:00', startDate: addDaysISO(today, -14), endDate: addDaysISO(today, 28), roomId: 'room_3', status: 'active' },
  ];

  const sessions = [
    { id: 'ses_1', studentId: 's_1', teacherId: 't_1', assignmentId: 'asg_1', date: today, startTime: '16:00', endTime: '17:00', instrument: 'پیانو', roomId: 'room_1', scheduleType: 'Regular', status: 'Scheduled', createdBy: { role: 'secretary', id: 'sec_1', name: 'منشی آموزشگاه' }, cancellationReason: '', cancellationType: '', originalSessionId: null, makeupObligationId: null, notes: 'تمرین سونات بتهوون', createdAt: now, updatedAt: now },
    { id: 'ses_2', studentId: 's_4', teacherId: 't_2', assignmentId: 'asg_4', date: today, startTime: '17:30', endTime: '18:30', instrument: 'ویولن', roomId: 'room_2', scheduleType: 'Regular', status: 'Scheduled', createdBy: { role: 'secretary', id: 'sec_1', name: 'منشی آموزشگاه' }, cancellationReason: '', cancellationType: '', originalSessionId: null, makeupObligationId: null, notes: '', createdAt: now, updatedAt: now },
    { id: 'ses_3', studentId: 's_10', teacherId: 't_4', assignmentId: 'asg_10', date: today, startTime: '18:30', endTime: '19:30', instrument: 'گیتار کلاسیک', roomId: 'room_2', scheduleType: 'Flexible', status: 'Pending', createdBy: { role: 'teacher', id: 't_4', name: 'نیلوفر کاظمی' }, cancellationReason: '', cancellationType: '', originalSessionId: null, makeupObligationId: null, notes: 'هماهنگی مستقیم با هنرجو', createdAt: now, updatedAt: now },
    { id: 'ses_4', studentId: 's_2', teacherId: 't_1', assignmentId: 'asg_2', date: addDaysISO(today, -2), startTime: '15:00', endTime: '16:00', instrument: 'پیانو', roomId: 'room_1', scheduleType: 'Regular', status: 'Completed', createdBy: { role: 'secretary', id: 'sec_1', name: 'منشی آموزشگاه' }, cancellationReason: '', cancellationType: '', originalSessionId: null, makeupObligationId: null, notes: 'جلسه عالی برگزار شد', createdAt: now, updatedAt: now },
    { id: 'ses_5', studentId: 's_7', teacherId: 't_3', assignmentId: 'asg_7', date: addDaysISO(today, -3), startTime: '18:00', endTime: '19:00', instrument: 'تار', roomId: 'room_3', scheduleType: 'Regular', status: 'Completed', createdBy: { role: 'secretary', id: 'sec_1', name: 'منشی آموزشگاه' }, cancellationReason: '', cancellationType: '', originalSessionId: null, makeupObligationId: null, notes: '', createdAt: now, updatedAt: now },
    { id: 'ses_6', studentId: 's_5', teacherId: 't_2', assignmentId: 'asg_5', date: addDaysISO(today, -1), startTime: '16:00', endTime: '17:00', instrument: 'ویولن', roomId: 'room_2', scheduleType: 'Flexible', status: 'CancelledWithMakeup', createdBy: { role: 'secretary', id: 'sec_1', name: 'منشی آموزشگاه' }, cancellationReason: 'درخواست هنرجو', cancellationType: 'makeup', originalSessionId: null, makeupObligationId: 'mk_1', notes: 'اطلاع قبلی داده شد', createdAt: now, updatedAt: now },
    { id: 'ses_7', studentId: 's_13', teacherId: 't_5', assignmentId: 'asg_13', date: addDaysISO(today, -4), startTime: '14:00', endTime: '15:00', instrument: 'سنتور', roomId: 'room_4', scheduleType: 'Regular', status: 'CancelledForfeited', createdBy: { role: 'secretary', id: 'sec_1', name: 'منشی آموزشگاه' }, cancellationReason: 'درخواست هنرجو', cancellationType: 'forfeited', originalSessionId: null, makeupObligationId: null, notes: 'لغو در آخرین لحظه', createdAt: now, updatedAt: now },
    { id: 'ses_8', studentId: 's_3', teacherId: 't_1', assignmentId: 'asg_3', date: addDaysISO(today, 1), startTime: '16:00', endTime: '17:00', instrument: 'پیانو', roomId: 'room_1', scheduleType: 'Regular', status: 'Scheduled', createdBy: { role: 'secretary', id: 'sec_1', name: 'منشی آموزشگاه' }, cancellationReason: '', cancellationType: '', originalSessionId: null, makeupObligationId: null, notes: '', createdAt: now, updatedAt: now },
    { id: 'ses_9', studentId: 's_8', teacherId: 't_3', assignmentId: 'asg_8', date: addDaysISO(today, 2), startTime: '17:00', endTime: '18:00', instrument: 'سه‌تار', roomId: 'room_3', scheduleType: 'Hybrid', status: 'Scheduled', createdBy: { role: 'teacher', id: 't_3', name: 'پویا رضوی' }, cancellationReason: '', cancellationType: '', originalSessionId: null, makeupObligationId: null, notes: 'ثبت مستقیم توسط استاد', createdAt: now, updatedAt: now },
    { id: 'ses_10', studentId: 's_11', teacherId: 't_4', assignmentId: 'asg_11', date: addDaysISO(today, 3), startTime: '19:00', endTime: '20:00', instrument: 'گیتار کلاسیک', roomId: 'room_2', scheduleType: 'Flexible', status: 'Scheduled', createdBy: { role: 'secretary', id: 'sec_1', name: 'منشی آموزشگاه' }, cancellationReason: '', cancellationType: '', originalSessionId: null, makeupObligationId: null, notes: '', createdAt: now, updatedAt: now },
  ];

  const makeups = [
    {
      id: 'mk_1',
      originalSessionId: 'ses_6',
      studentId: 's_5',
      teacherId: 't_2',
      reason: 'درخواست هنرجو',
      status: 'PendingScheduling',
      scheduledSessionId: null,
      createdAt: now,
      completedAt: null,
    }
  ];

  const leaves = [
    {
      id: 'lv_1',
      teacherId: 't_5',
      startDate: addDaysISO(today, 5),
      endDate: addDaysISO(today, 7),
      reason: 'سفر کاری',
      status: 'approved',
      createdBy: { role: 'secretary', id: 'sec_1', name: 'منشی آموزشگاه' },
      createdAt: now,
    }
  ];

  const activityLogs = [
    { id: 'log_1', action: 'session_created', entityType: 'session', entityId: 'ses_3', description: 'استاد نیلوفر کاظمی یک جلسه جدید برای هنرجوی دریا مهدوی ثبت کرد.', actorRole: 'teacher', actorId: 't_4', timestamp: now, metadata: {} },
    { id: 'log_2', action: 'session_cancelled', entityType: 'session', entityId: 'ses_6', description: 'جلسه پارسا نوری با حق جبرانی لغو شد و تعهد جبرانی ایجاد گردید.', actorRole: 'secretary', actorId: 'sec_1', timestamp: now, metadata: {} },
    { id: 'log_3', action: 'leave_created', entityType: 'leave', entityId: 'lv_1', description: 'مرخصی استاد امیرحسین نادری ثبت شد.', actorRole: 'secretary', actorId: 'sec_1', timestamp: now, metadata: {} },
  ];

  const settings = {
    academyName: 'آموزشگاه موسیقی اوشیدا (Oshida Academy)',
    phone: '021-88001234',
    address: 'تهران، خیابان ولیعصر، پلاک ۱۲۰',
    workingHoursStart: '09:00',
    workingHoursEnd: '21:00',
    holidays: [],
    instruments: [...DEFAULT_INSTRUMENTS],
    recurringWeeksAhead: 4,
    calendarDefaultView: 'week',
  };

  return {
    schemaVersion: SCHEMA_VERSION,
    students,
    teachers,
    studentTeacherAssignments: assignments,
    courses: [],
    sessions,
    recurringSchedules,
    makeups,
    leaves,
    rooms,
    activityLogs,
    settings,
  };
}
