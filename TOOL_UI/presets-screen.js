import { el, noteText, textInput, sampleButton, row, group } from './ui-kit.js';
import { getPreviewContext } from './preview-registry.js';
import { TEMPLATES, DUPLICATE_MODES, createPresetState, currentPreset, selectPreset, addPreset, renamePreset, duplicatePreset, toggleFavorite, removePreset, movePreset } from './presets.js';
import { label } from './preview-i18n.js';

function badge(doc, text, tone) {
 const b = el(doc, 'span', text);
 b.style.cssText = 'display:inline-block;font-size:.72rem;padding:1px 7px;border-radius:999px;border:1px solid var(--mui-border);color:var(--mui-text-muted);margin-inline-start:6px;white-space:nowrap';
 if (tone === 'accent') { b.style.borderColor = 'var(--mui-accent)'; b.style.color = 'var(--mui-accent)'; }
 return b;
}

export function appendPresetScreen(parent, doc) {
 const p = getPreviewContext(doc);
 const t = (key) => label(doc.documentElement.lang, key);
 if (!p) { parent.append(noteText(doc, t('anim_no_preview'))); return; }
 if (!p.toolSettings.presets) p.toolSettings.presets = createPresetState();
 const state = p.toolSettings.presets;

 const rebuild = () => {
  parent.replaceChildren();
  parent.append(noteText(doc, t('ps_note')));
  const current = currentPreset(state);

  const head = el(doc, 'div');
  head.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:8px 0;min-width:0';
  const name = el(doc, 'strong', current ? current.name : t('ps_empty'));
  name.style.overflowWrap = 'anywhere';
  head.append(el(doc, 'span', t('ps_current') + ':'), name);
  if (current) head.append(badge(doc, t('tpl_' + current.template), 'accent'), badge(doc, t(current.saved === 'draft' ? 'ps_draft' : 'ps_saved')));
  parent.append(head);
  parent.append(noteText(doc, t('ps_unsavedNote')));

  // Rename the current preset.
  if (current) {
   const renameRow = row(doc, t('ps_rename'));
   const actions = el(doc, 'div');
   actions.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;min-width:0';
   const input = textInput(doc, t('ps_name'), current.name, () => {}, 24);
   const apply = sampleButton(doc, t('ps_apply'), () => {
    Object.assign(state, renamePreset(state, current.id, input.value));
    rebuild();
   });
   actions.append(input, apply);
   renameRow.append(actions);
   parent.append(renameRow);
  }

  const listGroup = group(doc, t('ps_list'), true);
  const list = el(doc, 'div');
  for (const preset of state.items) {
   const r = el(doc, 'div');
   r.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:7px 0;padding:6px;border:1px solid ' + (preset.id === state.currentId ? 'var(--mui-accent)' : 'var(--mui-border)') + ';border-radius:8px;min-width:0';
   const star = sampleButton(doc, preset.favorite ? '★' : '☆', () => { Object.assign(state, toggleFavorite(state, preset.id)); rebuild(); });
   star.setAttribute('aria-label', t('ps_favorite') + ' ' + preset.name);
   const pick = el(doc, 'button', preset.name);
   pick.type = 'button';
   pick.className = 'mui-button';
   pick.style.cssText = 'flex:1 1 100px;min-width:0;text-align:start;overflow-wrap:anywhere';
   pick.addEventListener('click', () => { Object.assign(state, selectPreset(state, preset.id)); rebuild(); });
   const up = sampleButton(doc, '↑', () => { Object.assign(state, movePreset(state, preset.id, -1)); rebuild(); });
   up.setAttribute('aria-label', t('ps_moveUp') + ' ' + preset.name);
   const down = sampleButton(doc, '↓', () => { Object.assign(state, movePreset(state, preset.id, 1)); rebuild(); });
   down.setAttribute('aria-label', t('ps_moveDown') + ' ' + preset.name);
   const remove = sampleButton(doc, t('ps_delete'), () => {
    if (state.items.length <= 1) return;
    Object.assign(state, removePreset(state, preset.id));
    rebuild();
   });
   remove.disabled = state.items.length <= 1;
   r.append(star, pick, badge(doc, t('tpl_' + preset.template)), up, down, remove);
   list.append(r);
  }
  if (state.items.length <= 1) list.append(noteText(doc, t('ps_deleteLast')));
  listGroup.append(list);
  parent.append(listGroup);

  const dupGroup = el(doc, 'div');
  dupGroup.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin:10px 0';
  dupGroup.append(sampleButton(doc, t('ps_duplicateSettings'), () => {
   Object.assign(state, duplicatePreset(state, state.currentId, DUPLICATE_MODES[0]));
   rebuild();
  }), sampleButton(doc, t('ps_duplicateFull'), () => {
   Object.assign(state, duplicatePreset(state, state.currentId, DUPLICATE_MODES[1]));
   rebuild();
  }));
  parent.append(dupGroup);

  const templates = group(doc, t('ps_templates'), true);
  templates.append(noteText(doc, t('ps_templateHint')));
  const grid = el(doc, 'div');
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;min-width:0';
  for (const template of TEMPLATES) {
   const card = el(doc, 'button');
   card.type = 'button';
   card.className = 'mui-button';
   card.style.cssText = 'display:grid;gap:4px;text-align:start;min-width:0;height:auto;padding:10px;white-space:normal';
   card.append(el(doc, 'strong', t('tpl_' + template)), el(doc, 'small', t('tpl_' + template + 'Desc')));
   card.addEventListener('click', () => {
    Object.assign(state, addPreset(state, t('tpl_' + template), template));
    rebuild();
   });
   grid.append(card);
  }
  templates.append(grid);
  parent.append(templates);
  parent.append(el(doc, 'p', t('ps_newHint')));
 };
 rebuild();
}
