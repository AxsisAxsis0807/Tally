// U13: preset list model. Display only; nothing is saved, published or shared.
export const TEMPLATES = Object.freeze(['simple','endurance','winLose','rp','timeAttack','custom']);
export const DUPLICATE_MODES = Object.freeze(['settings','full']);
const NAME_MAX = 24;
export function createPreset(id, name, template = 'simple') {
 return { id: String(id), name: String(name).slice(0, NAME_MAX), template: TEMPLATES.includes(template) ? template : 'custom', favorite: false, saved: 'saved' };
}
export function createPresetState() {
 const first = createPreset('p1', 'シンプル', 'simple');
 return { items: [first], currentId: first.id, savedAt: '12:00', dirty: false };
}
export function nextPresetId(state) {
 const numbers = state.items.map((item) => Number(String(item.id).replace(/[^0-9]/g, '')) || 0);
 return 'p' + (Math.max(0, ...numbers) + 1);
}
export function currentPreset(state) {
 return state.items.find((item) => item.id === state.currentId) || state.items[0] || null;
}
export function selectPreset(state, id) {
 if (!state.items.some((item) => item.id === id)) return state;
 return { ...state, currentId: id };
}
export function addPreset(state, name, template) {
 if (state.items.length >= 20) return state;
 const preset = createPreset(nextPresetId(state), name, template);
 return { ...state, items: [...state.items, preset], currentId: preset.id, dirty: true };
}
export function renamePreset(state, id, name) {
 const next = String(name).trim().slice(0, NAME_MAX);
 if (!next) return state;
 if (!state.items.some((item) => item.id === id)) return state;
 return { ...state, items: state.items.map((item) => (item.id === id ? { ...item, name: next, saved: 'draft' } : item)), dirty: true };
}
export function duplicatePreset(state, id, mode) {
 const source = state.items.find((item) => item.id === id);
 if (!source || state.items.length >= 20) return state;
 const suffix = mode === 'full' ? ' (完全複製)' : ' (設定のみ)';
 const copy = { ...source, id: nextPresetId(state), name: (source.name + suffix).slice(0, NAME_MAX + 12), favorite: false, saved: 'draft' };
 return { ...state, items: [...state.items, copy], currentId: copy.id, dirty: true };
}
export function toggleFavorite(state, id) {
 if (!state.items.some((item) => item.id === id)) return state;
 return { ...state, items: state.items.map((item) => (item.id === id ? { ...item, favorite: !item.favorite } : item)) };
}
export function removePreset(state, id) {
 if (state.items.length <= 1 || !state.items.some((item) => item.id === id)) return state;
 const items = state.items.filter((item) => item.id !== id);
 const currentId = state.currentId === id ? items[0].id : state.currentId;
 return { ...state, items, currentId };
}
export function movePreset(state, id, direction) {
 const index = state.items.findIndex((item) => item.id === id);
 const target = index + direction;
 if (index < 0 || target < 0 || target >= state.items.length) return state;
 const items = [...state.items];
 [items[index], items[target]] = [items[target], items[index]];
 return { ...state, items };
}
export function presetSortKey(preset) {
 return (preset.favorite ? '0' : '1') + String(preset.template) + preset.id;
}
