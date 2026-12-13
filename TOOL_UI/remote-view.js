// U16: remote panel appearance only. No connection, auth or control is active.
import { previewFixture } from './preview-model.js';

function node(doc, tag, cls, text) { const n = doc.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }
function button(doc, text, cls = 'tally-btn') {
 const b = node(doc, 'button', cls, text);
 b.type = 'button';
 b.disabled = true;
 return b;
}

export function renderRemote(root, doc, t) {
 const fixture = previewFixture('normal');
 root.className = 'tally-preview tally-remote';
 root.replaceChildren();
 const head = node(doc, 'div', 'tally-remote-head');
 const badge = node(doc, 'span', 'tally-remote-badge', t('rv_badge'));
 head.append(node(doc, 'strong', 'tally-remote-title', t('rv_title')), badge);
 root.append(head);

 const panel = node(doc, 'div', 'tally-remote-panel');
 function counter(name, value, goal, color) {
  const card = node(doc, 'section', 'tally-remote-counter');
  card.style.setProperty('--counter-color', color);
  card.append(node(doc, 'div', 'tally-name', name));
  const amount = node(doc, 'div', 'tally-remote-amount');
  amount.append(node(doc, 'span', 'tally-remote-value', String(value)), node(doc, 'span', 'tally-goal', '/ ' + goal));
  card.append(amount);
  const controls = node(doc, 'div', 'tally-remote-controls');
  controls.append(button(doc, '−1'), button(doc, '+1'));
  card.append(controls);
  return card;
 }
 panel.append(counter('WIN', fixture.win, 100, '#FBBF24'), counter('LOSE', fixture.lose, 10, '#EF4444'));
 root.append(panel);

 const tools = node(doc, 'div', 'tally-remote-tools');
 tools.append(button(doc, t('rv_custom')), button(doc, t('undo')), button(doc, t('redo')), button(doc, t('reset')));
 root.append(tools);
 const timer = node(doc, 'div', 'tally-remote-timer');
 timer.append(node(doc, 'span', 'tally-muted', t('elapsed')), node(doc, 'div', 'tally-time', fixture.elapsed));
 root.append(timer);
 root.append(node(doc, 'p', 'tally-muted tally-remote-note', t('rv_note')));
}
