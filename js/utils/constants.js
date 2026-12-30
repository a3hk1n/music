export const STORAGE_KEY = 'maestro_academy_db_v1';
export const SCHEMA_VERSION = 1;

export const SESSION_STATUS = {
  Scheduled: { label: 'برنامه‌ریزی‌شده', badge: 'badge-accent' },
  Completed: { label: 'برگزارشده', badge: 'badge-success' },
  CancelledWithMakeup: { label: 'لغو با حق جبرانی', badge: 'badge-warning' },
  CancelledForfeited: { label: 'لغو با سوختن جلسه', badge: 'badge-danger' },
  Rescheduled: { label: 'منتقل‌شده', badge: 'badge-info' },
  Pending: { label: 'در انتظار تعیین وضعیت', badge: 'badge-muted' },
};

export const MAKEUP_STATUS = {
  PendingScheduling: { label: 'در انتظار برنامه‌ریزی', badge: 'badge-warning' },
  Scheduled: { label: 'برنامه‌ریزی‌شده', badge: 'badge-info' },
  Completed: { label: 'برگزارشده', badge: 'badge-success' },
  Cancelled: { label: 'لغوشده', badge: 'badge-danger' },
  Closed: { label: 'بسته‌شده', badge: 'badge-muted' },
};

export const CANCELLATION_REASONS = [
  'درخواست هنرجو',
  'غیبت استاد',
  'مشکل شخصی',
  'تعطیلی آموزشگاه',
  'شرایط اضطراری',
  'سایر موارد',
];

export const SCHEDULE_TYPES = {
  Regular: 'روتین (هفتگی)',
  Flexible: 'شناور',
  Hybrid: 'ترکیبی',
};

export const WEEKDAYS_FA = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه', 'شنبه'];
export const PERSIAN_WEEKDAYS = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه'];
export const JALALI_MONTHS = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
];

export const DEFAULT_INSTRUMENTS = ['پیانو', 'ویولن', 'گیتار کلاسیک', 'تار', 'سه‌تار', 'سنتور', 'آواز', 'درامز'];
