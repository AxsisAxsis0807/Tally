// U10: display-only animation settings. Effects never change a value or record.
export const ANIMATION_EVENTS = Object.freeze(['valueChange','gauge','checkpoint','goal','failure']);
export const ANIMATION_TYPES = Object.freeze({
 valueChange: Object.freeze(['pop','slide','flash','none']),
 gauge: Object.freeze(['smooth','overshoot','pulse','none']),
 checkpoint: Object.freeze(['ripple','flash','glow','none']),
 goal: Object.freeze(['confetti','burst','glow','none']),
 failure: Object.freeze(['shake','flash','fade','none'])
});
export const ANIMATION_LIMITS = Object.freeze({
 speed: Object.freeze({ min: 0.25, max: 3, step: 0.25, initial: 1 }),
 duration: Object.freeze({ min: 100, max: 3000, step: 50, initial: 600 }),
 intensity: Object.freeze({ min: 0, max: 100, step: 5, initial: 50 })
});
const DEFAULTS = Object.freeze({
 valueChange: Object.freeze({ type: 'pop', duration: 300, intensity: 35, color: '#FBBF24' }),
 gauge: Object.freeze({ type: 'smooth', duration: 500, intensity: 40, color: '#FBBF24' }),
 checkpoint: Object.freeze({ type: 'ripple', duration: 1200, intensity: 50, color: '#60A5FA' }),
 goal: Object.freeze({ type: 'confetti', duration: 2600, intensity: 70, color: '#22C55E' }),
 failure: Object.freeze({ type: 'shake', duration: 700, intensity: 60, color: '#EF4444' })
});
export function createAnimationSettings(event) {
 const d = DEFAULTS[event] || DEFAULTS.valueChange;
 return { enabled: true, type: d.type, duration: d.duration, intensity: d.intensity, color: d.color, speed: ANIMATION_LIMITS.speed.initial };
}
export function createAnimations() {
 return Object.fromEntries(ANIMATION_EVENTS.map((event) => [event, createAnimationSettings(event)]));
}
export function normalizeAnimationNumber(key, raw, previous, commit = false) {
 const rule = ANIMATION_LIMITS[key];
 if (!rule || !Object.hasOwn(ANIMATION_LIMITS, key)) return previous;
 if (!['number','string'].includes(typeof raw) || String(raw).trim() === '') return previous;
 const n = Number(raw);
 if (!Number.isFinite(n)) return previous;
 const stepped = Math.round((n - rule.min) / rule.step) * rule.step + rule.min;
 const clamped = Math.min(rule.max, Math.max(rule.min, Math.round(stepped * 100) / 100));
 return commit || clamped === n ? clamped : previous;
}
export function isEffectType(event, type) {
 return Object.hasOwn(ANIMATION_TYPES, event) && ANIMATION_TYPES[event].includes(type);
}
export function eventForState(state) {
 if (state === 'checkpoint') return 'checkpoint';
 if (state === 'success') return 'goal';
 if (state === 'failure') return 'failure';
 return null;
}
export function effectFor(settings, event) {
 if (!Object.hasOwn(ANIMATION_TYPES, event) || !settings || !Object.hasOwn(settings, event)) return null;
 const s = settings[event];
 if (!s || s.enabled === false) return null;
 const type = isEffectType(event, s.type) ? s.type : ANIMATION_TYPES[event][0];
 if (type === 'none') return null;
 const defaults = DEFAULTS[event];
 const duration = normalizeAnimationNumber('duration', s.duration, defaults.duration, true);
 const speed = normalizeAnimationNumber('speed', s.speed, ANIMATION_LIMITS.speed.initial, true);
 const intensity = normalizeAnimationNumber('intensity', s.intensity, defaults.intensity, true);
 const color = typeof s.color === 'string' && /^#[0-9a-f]{6}$/i.test(s.color) ? s.color.toUpperCase() : defaults.color;
 return { event, type, color, intensity, duration: Math.round(duration / speed) };
}
// Deterministic particle geometry: previews stay testable and never use random input.
export function particleLayout(event, intensity, count) {
 const total = Math.max(0, Math.min(40, Math.round(count === undefined ? 6 + intensity / 3 : count)));
 let seed = 0;
 for (const ch of String(event)) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
 const next = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
 return Array.from({ length: total }, () => {
  const r = next();
  const r2 = next();
  return {
   left: Math.round(r * 100),
   delay: Math.round(r2 * 40) / 100,
   drift: Math.round((r - 0.5) * 60),
   rotate: Math.round(r2 * 720),
   scale: Math.round((40 + r2 * 60)) / 100
  };
 });
}
export function createEffectLayer(doc) {
 const layer = doc.createElement('div');
 layer.className = 'tally-fx-layer';
 layer.setAttribute('aria-hidden', 'true');
 return layer;
}
export function playEffect(root, doc, settings, event, win) {
 const effect = effectFor(settings, event);
 if (!root || !effect) return null;
 const view = win || doc.defaultView;
 if (view && typeof view.matchMedia === 'function' && view.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
 let layer = root.querySelector('.tally-fx-layer');
 if (!layer) { layer = createEffectLayer(doc); root.append(layer); }
 for (const previous of [...layer.children]) previous.remove();
 delete root.dataset.fx;
 // Force a restart so repeated previews replay from the first frame.
 void root.offsetWidth;
 root.dataset.fx = effect.event;
 root.dataset.fxType = effect.type;
 root.style.setProperty('--fx-color', effect.color);
 root.style.setProperty('--fx-duration', effect.duration + 'ms');
 root.style.setProperty('--fx-intensity', String(effect.intensity));

 const node = doc.createElement('div');
 node.className = 'tally-fx tally-fx--' + effect.type;
 if (effect.type === 'ripple') {
  for (let i = 0; i < 3; i += 1) {
   const ring = doc.createElement('span');
   ring.className = 'tally-fx-ring';
   ring.style.borderColor = effect.color;
   ring.style.animationDelay = (i * 0.18).toFixed(2) + 's';
   node.append(ring);
  }
 } else if (effect.type === 'confetti' || effect.type === 'burst') {
  const pieces = particleLayout(effect.event, effect.intensity);
  pieces.forEach((piece, index) => {
   const el = doc.createElement('span');
   el.className = 'tally-fx-piece';
   el.style.background = effect.color;
   el.style.animationDelay = piece.delay + 's';
   el.style.width = Math.round(6 + piece.scale * 6) + 'px';
   el.style.height = Math.round(4 + piece.scale * 6) + 'px';
   if (effect.type === 'burst') {
    const angle = (index / pieces.length) * Math.PI * 2;
    const radius = 40 + effect.intensity * 2;
    el.style.left = '50%';
    el.style.top = '50%';
    el.style.setProperty('--fx-bx', Math.round(Math.cos(angle) * radius) + 'px');
    el.style.setProperty('--fx-by', Math.round(Math.sin(angle) * radius) + 'px');
   } else {
    el.style.left = piece.left + '%';
    el.style.setProperty('--fx-drift', piece.drift + 'px');
    el.style.setProperty('--fx-rotate', piece.rotate + 'deg');
   }
   node.append(el);
  });
 }
 layer.append(node);
 const timer = view ? view.setTimeout(() => {
  node.remove();
  if (root.dataset.fx === effect.event) delete root.dataset.fx;
 }, effect.duration + 250) : null;
 return {
  cancel() {
   if (timer !== null && view) view.clearTimeout(timer);
   node.remove();
   if (root.dataset.fx === effect.event) delete root.dataset.fx;
  }
 };
}
