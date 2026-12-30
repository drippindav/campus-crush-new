export const PROMPTS = ['My favourite campus spot is…', 'A song I have on repeat…', 'My ideal study break…', 'A hobby I could talk about for hours…'];
export const REACTION_EMOJI = ['❤️', '😂', '👍', '✨'];

export function readLocal(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
export function writeLocal(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Storage may be unavailable. */ }
}
export function preferenceKey(id) { return `campus-crush:preferences:${id}`; }
export function notificationKey(id) { return `campus-crush:notifications:${id}`; }
export function defaultPreferences() {
  return { theme: 'light', matchNotifications: true, browserNotifications: false, readReceipts: true, typing: true };
}
export function dailyScore(id, interests = [], mine = [], day = new Date().toISOString().slice(0, 10)) {
  const shared = interests.filter(i => mine.includes(i)).length;
  let hash = 2166136261;
  for (const ch of `${day}:${id}`) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619) >>> 0;
  return shared * 2 + hash / 4294967296;
}
export function sharedInterests(interests = [], mine = []) {
  return Array.isArray(interests) && Array.isArray(mine) ? interests.filter(i => mine.includes(i)) : [];
}
export function completionPercent(profile = {}) {
  const fields = [profile.display_name, profile.age, profile.gender, profile.department, profile.faculty,
    profile.academic_level, profile.bio, profile.balance_range, profile.interests?.length,
    profile.profile_photos?.length, profile.profile_prompts?.some(p => p.answer?.trim())];
  return Math.round(fields.filter(Boolean).length / fields.length * 100);
}
export async function getBlockedIds(client, userId) {
  const { data, error } = await client.from('campus_blocks').select('blocker_id,blocked_id')
    .or(`blocker_id.eq.${userId},blocked_id.eq.${userId}`);
  if (error) throw error;
  return (data || []).map(row => row.blocker_id === userId ? row.blocked_id : row.blocker_id);
}
