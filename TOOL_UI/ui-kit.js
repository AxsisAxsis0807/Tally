// Small DOM helpers shared by Tally-only settings pages (visual previews only).
export function el(doc, tag, text) { const n = doc.createElement(tag); if (text !== undefined) n.textContent = text; return n; }
export function row(doc, caption, hint) {
 const r = el(doc, 'div');
 r.style.cssText = 'display:grid;gap:5px;margin:10px 0;min-width:0';
 r.append(el(doc, 'span', caption));
 if (hint) { const h = el(doc, 'small', hint); h.style.cssText = 'color:var(--mui-text-muted);margin:0'; r.append(h); }
 return r;
}
export function noteText(doc, text) {
 const p = el(doc, 'p', text);
 p.style.cssText = 'font-size:.85rem;color:var(--mui-text-muted);margin:6px 0;overflow-wrap:anywhere';
 return p;
}
export function checkbox(doc, caption, value, onChange) {
 const c = el(doc, 'input');
 c.type = 'checkbox';
 c.checked = Boolean(value);
 c.setAttribute('aria-label', caption);
 c.style.cssText = 'max-width:100%;min-width:0;font:inherit';
 c.addEventListener('change', () => onChange(c.checked));
 return c;
}
export function checkboxRow(doc, caption, value, onChange, hint) {
 const r = row(doc, caption, hint);
 r.append(checkbox(doc, caption, value, onChange));
 return r;
}
export function textInput(doc, caption, value, onChange, maxLength = 40) {
 const i = el(doc, 'input');
 i.type = 'text';
 i.value = value;
 i.maxLength = maxLength;
 i.setAttribute('aria-label', caption);
 i.style.cssText = 'max-width:100%;min-width:0;font:inherit';
 i.addEventListener('input', () => onChange(i.value));
 return i;
}
export function numberInput(doc, caption, value, onChange, rule) {
 const i = el(doc, 'input');
 i.type = 'number';
 i.value = String(value);
 i.min = String(rule.min);
 i.max = String(rule.max);
 i.step = String(rule.step || 1);
 i.setAttribute('aria-label', caption);
 i.style.cssText = 'max-width:100%;min-width:0;font:inherit';
 const commit = () => {
  const n = Number(i.value);
  if (i.value.trim() === '' || !Number.isFinite(n)) { i.value = String(value); return; }
  const next = Math.min(rule.max, Math.max(rule.min, Math.round(n * 100) / 100));
  i.value = String(next);
  if (next !== value) onChange(next);
 };
 i.addEventListener('change', commit);
 return i;
}
export function selectInput(doc, caption, options, value, onChange) {
 const s = el(doc, 'select');
 s.className = 'mui-select';
 s.setAttribute('aria-label', caption);
 s.style.cssText = 'max-width:100%;width:100%;min-width:0';
 for (const option of options) {
  const o = el(doc, 'option', option.label);
  o.value = option.value;
  s.append(o);
 }
 s.value = value;
 s.addEventListener('change', () => onChange(s.value));
 return s;
}
export function sampleButton(doc, caption, onClick) {
 const b = el(doc, 'button', caption);
 b.type = 'button';
 b.className = 'mui-button';
 if (onClick) b.addEventListener('click', onClick);
 else b.disabled = true;
 return b;
}
export function group(doc, caption, open = false) {
 const d = el(doc, 'details');
 d.open = open;
 d.style.cssText = 'border:1px solid var(--mui-border);border-radius:8px;padding:8px;margin:8px 0;min-width:0';
 d.append(el(doc, 'summary', caption));
 return d;
}
