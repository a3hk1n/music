export function isValidPhone(phone) {
  return /^09\d{9}$/.test(String(phone || '').trim());
}

export function validateStudent(data, teachers) {
  if (!data.firstName?.trim()) return 'نام هنرجو الزامی است.';
  if (!data.lastName?.trim()) return 'نام خانوادگی هنرجو الزامی است.';
  if (!isValidPhone(data.phone)) return 'شماره تماس معتبر نیست (مثال: 09123456789).';
  if (!teachers.some(t => t.id === data.primaryTeacherId)) return 'لطفاً یک استاد معتبر انتخاب کنید.';
  return null;
}

export function validateTeacher(data) {
  if (!data.firstName?.trim()) return 'نام استاد الزامی است.';
  if (!data.lastName?.trim()) return 'نام خانوادگی استاد الزامی است.';
  if (!isValidPhone(data.phone)) return 'شماره تماس استاد معتبر نیست.';
  if (!data.instruments || !data.instruments.length) return 'حداقل یک ساز آموزشی انتخاب کنید.';
  return null;
}
