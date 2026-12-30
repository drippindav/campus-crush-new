export const INTEREST_OPTIONS = ['Sports', 'Music', 'News', 'Dancing', 'Content Creation', 'Movies', 'Gaming', 'Reading', 'Travel', 'Foodie', 'Tech', 'Art'];
export const DEFAULT_FILTERS = { minAge: '', maxAge: '', gender: '', level: '', faculty: '', department: '', interests: [], sharedOnly: false };
export const GENDER_OPTIONS = [
  { value: '', label: 'Everyone' },
  { value: 'Female', label: 'Women' },
  { value: 'Male', label: 'Men' },
  { value: 'Other', label: 'Other genders' },
];

export function readGenderPreference(userId) {
  if (!userId) return '';
  try {
    const value = localStorage.getItem(`campus-crush:show-me:${userId}`) || '';
    return GENDER_OPTIONS.some(option => option.value === value) ? value : '';
  } catch { return ''; }
}

export function saveGenderPreference(userId, gender) {
  if (!userId || !GENDER_OPTIONS.some(option => option.value === gender)) return;
  try { localStorage.setItem(`campus-crush:show-me:${userId}`, gender); } catch { /* Storage may be unavailable. */ }
}
export function readSavedFilters(userId) {
  try {
    const saved = JSON.parse(localStorage.getItem(`campus-crush:filters:${userId}`));
    return { ...DEFAULT_FILTERS, ...saved, gender: readGenderPreference(userId) };
  } catch { return { ...DEFAULT_FILTERS, gender: readGenderPreference(userId) }; }
}
export function saveFilters(userId, filters) {
  saveGenderPreference(userId, filters.gender);
  try { localStorage.setItem(`campus-crush:filters:${userId}`, JSON.stringify(filters)); } catch { /* Storage may be unavailable. */ }
}

export function validateFilters(filters) {
  const min = filters.minAge === '' ? null : Number(filters.minAge);
  const max = filters.maxAge === '' ? null : Number(filters.maxAge);
  if ([min, max].some(n => n !== null && (!Number.isInteger(n) || n < 18 || n > 100))) return 'Enter ages between 18 and 100.';
  if (min !== null && max !== null && min > max) return 'Minimum age must be at most maximum age.';
  return '';
}

export function activeFilterCount(filters) {
  return Number(filters.minAge !== '' || filters.maxAge !== '') + Number(!!filters.gender) +
    Number(!!filters.level) + Number(!!filters.faculty?.trim()) + Number(!!filters.department.trim()) + Number(filters.interests.length > 0) + Number(filters.sharedOnly);
}

export function applyDiscoveryFilters(query, filters, myInterests = []) {
  if (filters.minAge !== '') query = query.gte('age', Number(filters.minAge));
  if (filters.maxAge !== '') query = query.lte('age', Number(filters.maxAge));
  if (filters.gender) query = query.eq('gender', filters.gender);
  if (filters.level) query = query.eq('academic_level', Number(filters.level));
  if (filters.faculty?.trim()) {
    const literal = filters.faculty.trim().replace(/[\\%_]/g, '\\$&');
    query = query.ilike('faculty', `%${literal}%`);
  }
  if (filters.department.trim()) {
    const literal = filters.department.trim().replace(/[\\%_]/g, '\\$&');
    query = query.ilike('department', `%${literal}%`);
  }
  if (filters.interests.length) query = query.overlaps('interests', filters.interests);
  if (filters.sharedOnly && myInterests.length) query = query.overlaps('interests', myInterests);
  return query;
}
