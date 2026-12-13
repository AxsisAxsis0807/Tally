import { ANIMATION_EVENTS, ANIMATION_TYPES, ANIMATION_LIMITS, createAnimationSettings, normalizeAnimationNumber, effectFor, playEffect } from './animations.js';
import { normalizeHex } from './appearance.js';
import { label } from './preview-i18n.js';
import { getPreviewContext } from './preview-registry.js';

function el(doc, tag, text) { const n = doc.createElement(tag); if (text !== undefined) n.textContent = text; return n; }
function row(doc, caption) {
 const n = el(doc, 'div');
 n.style.cssText = 'display:grid;gap:5px;margin:10px 0;min-width:0';
 n.append(el(doc, 'span', caption));
 return n;
}
function control(doc, type, caption) {
 const n = el(doc, 'input');
 n.type = type;
 n.setAttribute('aria-label', caption);
 n.style.cssText = 'max-width:100%;min-width:0;font:inherit';
 return n;
}
function button(doc, caption, fn) {
 const n = el(doc, 'button', caption);
 n.type = 'button';
 n.className = 'mui-button';
 n.addEventListener('click', fn);
 return n;
}
export function appendAnimationSettings(parent, doc) {
 const t = (key) => label(doc.documentElement.lang, key);
 const outer = el(doc, 'div');
 outer.append(el(doc, 'p', t('anim_note')));
 const preview = getPreviewContext(doc);
 for (const event of ANIMATION_EVENTS) {
  const group = el(doc, 'details');
  group.style.cssText = 'border:1px solid var(--mui-border);border-radius:8px;padding:8px;margin:8px 0;min-width:0';
  group.append(el(doc, 'summary', t('anim_' + event)));
  const fields = el(doc, 'div');
  group.append(fields);
  const rebuild = () => {
   fields.replaceChildren();
   const s = preview ? preview.settings.animation[event] : createAnimationSettings(event);
   const update = (key, value) => { if (preview) { preview.settings.animation[event][key] = value; } };
   const enabledRow = row(doc, t('anim_enabled'));
   const enabled = control(doc, 'checkbox', t('anim_enabled'));
   enabled.checked = s.enabled;
   enabled.addEventListener('change', () => update('enabled', enabled.checked));
   enabledRow.append(enabled);
   fields.append(enabledRow);

   const typeRow = row(doc, t('anim_type'));
   const select = el(doc, 'select');
   select.className = 'mui-select';
   select.style.cssText = 'width:100%;min-width:0';
   select.setAttribute('aria-label', t('anim_type'));
   for (const value of ANIMATION_TYPES[event]) {
    const option = el(doc, 'option', t('fx_' + value));
    option.value = value;
    select.append(option);
   }
   select.value = s.type;
   select.addEventListener('change', () => { if (ANIMATION_TYPES[event].includes(select.value)) update('type', select.value); });
   typeRow.append(select);
   fields.append(typeRow);

   const colorRow = row(doc, t('anim_color'));
   const picker = control(doc, 'color', t('anim_color'));
   const hex = control(doc, 'text', t('anim_color') + ' HEX');
   picker.value = s.color;
   hex.value = s.color;
   picker.addEventListener('input', () => { const next = normalizeHex(picker.value, s.color); hex.value = next; update('color', next); });
   hex.addEventListener('input', () => { if (/^#[0-9a-f]{6}$/i.test(hex.value)) { const next = normalizeHex(hex.value, s.color); picker.value = next; update('color', next); } });
   hex.addEventListener('change', () => { hex.value = s.color; });
   colorRow.append(picker, hex);
   fields.append(colorRow);

   for (const key of ['speed','duration','intensity']) {
    const rule = ANIMATION_LIMITS[key];
    const r = row(doc, t('anim_' + key));
    const slider = control(doc, 'range', t('anim_' + key) + ' slider');
    const number = control(doc, 'number', t('anim_' + key) + ' number');
    slider.className = 'mui-slider';
    for (const input of [slider, number]) {
     input.min = String(rule.min);
     input.max = String(rule.max);
     input.step = String(rule.step);
     input.value = String(s[key]);
    }
    const commit = (raw) => {
     const next = normalizeAnimationNumber(key, raw, s[key], true);
     slider.value = number.value = String(next);
     update(key, next);
    };
    slider.addEventListener('input', () => commit(slider.value));
    number.addEventListener('input', () => { const next = normalizeAnimationNumber(key, number.value, s[key], false); if (next !== s[key]) { slider.value = String(next); update(key, next); } });
    number.addEventListener('change', () => commit(number.value));
    r.append(slider, number, button(doc, t('resetItem'), () => commit(createAnimationSettings(event)[key])));
    fields.append(r);
   }

   const play = button(doc, t('anim_preview'), () => {
    if (preview) playEffect(preview.root, doc, preview.settings.animation, event, doc.defaultView);
   });
   play.disabled = !preview;
   fields.append(play);
   if (!preview) fields.append(el(doc, 'p', t('anim_no_preview')));
   fields.append(button(doc, t('anim_reset'), () => {
    if (preview) preview.settings.animation[event] = createAnimationSettings(event);
    rebuild();
   }));
  };
  rebuild();
  outer.append(group);
 }
 parent.append(outer);
}
