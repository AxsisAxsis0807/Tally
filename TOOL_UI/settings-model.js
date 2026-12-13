// Visual-preview settings for Tally-only pages. Nothing here is persisted or
// judged; Phase 2 connects the same controls to real behaviour.
export const END_CONDITIONS = Object.freeze(['either','mainOnly','subOnly','both','none']);
export const LIMIT_KEYS = Object.freeze(['overGoal','negative','decimals','resetConfirm']);
export const CHECKPOINT_LIMITS = Object.freeze({ value: Object.freeze({ min: 0, max: 100000, step: 1 }), interval: Object.freeze({ min: 5, max: 100, step: 5 }) });
export const LOCK_KEYS = Object.freeze(['reset','direct','goal','preset','design','shortcuts']);
export const STAT_ITEMS = Object.freeze(['winRate','totalMatches','winsPerHour','eta','remaining','avgMatch','rpPerHour','winStreak','bestStreak']);
export const DEFAULT_INTERVALS = Object.freeze([25, 50, 75]);
export const DEFAULT_MANUAL_CHECKPOINTS = Object.freeze([
 Object.freeze({ value: 10, name: 'WIN', color: '#60A5FA' }),
 Object.freeze({ value: 50, name: 'WIN', color: '#60A5FA' })
]);
export function createCounterSettings() {
 return {
  mainName: 'WIN', subName: 'LOSE', mainGoal: 100, subGoal: 10,
  subEnabled: false, side: 'right', panel: 'standard', endCondition: 'either',
  limits: { overGoal: false, negative: false, decimals: false, resetConfirm: true }
 };
}
export function createCheckpointSettings() {
 return { enabled: true, auto: true, interval: 25, intervals: [...DEFAULT_INTERVALS], manual: DEFAULT_MANUAL_CHECKPOINTS.map((c) => ({ ...c })) };
}
export function createTimerSettings() {
 return { show: false, position: 'bottom', autoStart: true, elapsed: true, splits: false };
}
export function createStatsSettings() {
 return { enabled: false, items: STAT_ITEMS.map((id, index) => ({ id, enabled: index < 4, order: index })) };
}
export function createLockSettings() {
 return Object.fromEntries(LOCK_KEYS.map((key) => [key, false]));
}
export function createToolSettings() {
 return {
  counter: createCounterSettings(), checkpoint: createCheckpointSettings(),
  timer: createTimerSettings(), stats: createStatsSettings(), lock: createLockSettings()
 };
}
export function toggleInterval(settings, value) {
 const has = settings.intervals.includes(value);
 if (has && settings.intervals.length === 1) return settings;
 return { ...settings, intervals: has ? settings.intervals.filter((v) => v !== value).sort((a, b) => a - b) : [...settings.intervals, value].sort((a, b) => a - b) };
}
export function addManualCheckpoint(settings, entry) {
 const value = Math.max(0, Math.min(CHECKPOINT_LIMITS.value.max, Math.round(Number(entry.value) || 0)));
 const name = String(entry.name || '').slice(0, 12) || 'WIN';
 const color = /^#[0-9a-f]{6}$/i.test(entry.color || '') ? entry.color.toUpperCase() : '#60A5FA';
 if (settings.manual.length >= 12) return settings;
 return { ...settings, manual: [...settings.manual, { value, name, color }].sort((a, b) => a.value - b.value) };
}
export function removeManualCheckpoint(settings, index) {
 if (!Number.isInteger(index) || index < 0 || index >= settings.manual.length) return settings;
 return { ...settings, manual: settings.manual.filter((_, i) => i !== index) };
}
export function moveStat(settings, id, direction) {
 const items = [...settings.items].sort((a, b) => a.order - b.order);
 const from = items.findIndex((item) => item.id === id);
 const to = from + direction;
 if (from < 0 || to < 0 || to >= items.length) return settings;
 [items[from], items[to]] = [items[to], items[from]];
 return { ...settings, items: items.map((item, index) => ({ ...item, order: index })) };
}
export function orderedStats(settings) {
 return [...settings.items].sort((a, b) => a.order - b.order);
}
