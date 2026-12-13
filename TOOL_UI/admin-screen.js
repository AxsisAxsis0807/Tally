import { el, row, noteText, selectInput, sampleButton, group } from './ui-kit.js';
import { FEEDBACK_TYPES, FEEDBACK_STATUSES, ADMIN_TOOLS, filterAdminRows } from './feedback-model.js';
import { label } from './preview-i18n.js';

export function appendAdminScreen(parent, doc) {
 const t = (key) => label(doc.documentElement.lang, key);
 parent.append(noteText(doc, t('admin_note')));
 const filter = { tool: 'all', type: 'all', status: 'all' };
 const list = group(doc, t('admin_list'), true);
 const rebuild = () => {
  list.replaceChildren(el(doc, 'summary', t('admin_list')));
  const filters = el(doc, 'div');
  filters.style.cssText = 'display:grid;gap:8px;margin:8px 0;min-width:0';
  const all = { value: 'all', label: t('admin_all') };
  filters.append(selectInput(doc, t('admin_tool'), [all, ...ADMIN_TOOLS.map((value) => ({ value, label: value }))], filter.tool, (value) => { filter.tool = value; rebuild(); }));
  filters.append(selectInput(doc, t('admin_type'), [all, ...FEEDBACK_TYPES.map((value) => ({ value, label: t('fb_' + value) }))], filter.type, (value) => { filter.type = value; rebuild(); }));
  filters.append(selectInput(doc, t('admin_status'), [all, ...FEEDBACK_STATUSES.map((value) => ({ value, label: t('sts_' + value) }))], filter.status, (value) => { filter.status = value; rebuild(); }));
  list.append(filters);
  const rows = filterAdminRows([], filter);
  const count = el(doc, 'p', t('admin_count') + ': ' + rows.length);
  count.style.cssText = 'font-size:.85rem;margin:6px 0';
  list.append(count);
  if (!rows.length) list.append(noteText(doc, t('admin_empty')));
  const refresh = sampleButton(doc, t('admin_refresh'));
  refresh.disabled = true;
  list.append(refresh);
  list.append(noteText(doc, t('admin_note2')));
 };
 rebuild();
 parent.append(list);
}
