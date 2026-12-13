import { el, row, noteText, checkbox, checkboxRow, textInput, numberInput, selectInput, sampleButton, group } from './ui-kit.js';
import { getPreviewContext } from './preview-registry.js';
import { PANELS } from './preview-model.js';
import { END_CONDITIONS, LIMIT_KEYS, LOCK_KEYS, CHECKPOINT_LIMITS, orderedStats, toggleInterval, addManualCheckpoint, removeManualCheckpoint, moveStat } from './settings-model.js';
import { label } from './preview-i18n.js';

function setup(doc) {
 const p = getPreviewContext(doc);
 return {
  p,
  t: (key) => label(doc.documentElement.lang, key),
  refresh: () => { if (p && typeof p.requestRender === 'function') p.requestRender(); }
 };
}

export function appendCounterSettings(parent, doc) {
 const { p, t, refresh } = setup(doc);
 if (!p) { parent.append(noteText(doc, t('anim_no_preview'))); return; }
 const model = p.toolSettings.counter;
 parent.append(noteText(doc, t('ct_note')));
 const main = group(doc, t('ct_main'), true);
 const mainName = row(doc, t('name'));
 mainName.append(textInput(doc, t('name'), model.mainName, (value) => {
  model.mainName = value;
  p.settings.main.name = value.trim() || 'WIN';
  refresh();
 }, 12));
 main.append(mainName);
 const mainGoal = row(doc, t('ct_mainGoal'), t('ct_sample'));
 mainGoal.append(numberInput(doc, t('ct_mainGoal'), model.mainGoal, (value) => { model.mainGoal = value; }, { min: 1, max: 100000, step: 1 }));
 main.append(mainGoal);
 parent.append(main);

 const subGroup = group(doc, t('ct_sub'), true);
 subGroup.append(checkboxRow(doc, t('ct_subEnabled'), model.subEnabled, (value) => {
  model.subEnabled = value;
  p.settings.sub = value;
  refresh();
 }));
 const subName = row(doc, t('name'));
 subName.append(textInput(doc, t('name'), model.subName, (value) => {
  model.subName = value;
  p.settings.secondary.name = value.trim() || 'LOSE';
  refresh();
 }, 12));
 subGroup.append(subName);
 const subGoal = row(doc, t('ct_subGoal'), t('ct_sample'));
 subGoal.append(numberInput(doc, t('ct_subGoal'), model.subGoal, (value) => { model.subGoal = value; }, { min: 1, max: 100000, step: 1 }));
 subGroup.append(subGoal);
 const side = row(doc, t('ct_side'));
 side.append(selectInput(doc, t('ct_side'), [{ value: 'left', label: t('left') }, { value: 'right', label: t('right') }], p.settings.side, (value) => {
  p.settings.side = value;
  model.side = value;
  refresh();
 }));
 subGroup.append(side);
 parent.append(subGroup);

 const panelGroup = group(doc, t('ct_panel'), true);
 const panel = row(doc, t('ct_panel'));
 panel.append(selectInput(doc, t('ct_panel'), PANELS.map((value) => ({ value, label: t(value) })), p.settings.panel, (value) => {
  p.settings.panel = value;
  model.panel = value;
  refresh();
 }));
 panelGroup.append(panel);
 parent.append(panelGroup);

 const end = group(doc, t('ct_endCondition'));
 const endRow = row(doc, t('ct_endCondition'), t('ct_endHint'));
 endRow.append(selectInput(doc, t('ct_endCondition'), END_CONDITIONS.map((value) => ({ value, label: t('end_' + value) })), model.endCondition, (value) => { model.endCondition = value; }));
 end.append(endRow);
 parent.append(end);

 const limits = group(doc, t('ct_limits'));
 for (const key of LIMIT_KEYS) {
  limits.append(checkboxRow(doc, t('ct_' + key), model.limits[key], (value) => { model.limits[key] = value; }));
 }
 limits.append(noteText(doc, t('ct_limitsNote')));
 parent.append(limits);
}

export function appendCheckpointSettings(parent, doc) {
 const { p, t } = setup(doc);
 if (!p) { parent.append(noteText(doc, t('anim_no_preview'))); return; }
 const model = p.toolSettings.checkpoint;
 const rebuild = () => {
  parent.replaceChildren();
  parent.append(noteText(doc, t('cp_note')));
  parent.append(checkboxRow(doc, t('cp_enabled'), model.enabled, (value) => { model.enabled = value; rebuild(); }));
  const auto = group(doc, t('cp_auto'), true);
  for (const value of [25, 50, 75]) {
   auto.append(checkboxRow(doc, value + '%', model.intervals.includes(value), () => { Object.assign(model, toggleInterval(model, value)); rebuild(); }));
  }
  const every = row(doc, t('cp_interval'), t('cp_intervalHint'));
  every.append(numberInput(doc, t('cp_interval'), model.interval, (value) => { model.interval = value; }, CHECKPOINT_LIMITS.interval));
  auto.append(every);
  if (model.enabled) parent.append(auto);

  const manual = group(doc, t('cp_manual'));
  const list = el(doc, 'div');
  model.manual.forEach((entry, index) => {
   const r = el(doc, 'div');
   r.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:6px 0;min-width:0';
   const swatch = el(doc, 'span');
   swatch.style.cssText = 'width:14px;height:14px;border-radius:4px;flex:0 0 auto';
   swatch.style.background = entry.color;
   const labelText = el(doc, 'span', entry.value + ' ' + entry.name);
   labelText.style.flex = '1 1 auto';
   const remove = sampleButton(doc, t('remove'), () => { Object.assign(model, removeManualCheckpoint(model, index)); rebuild(); });
   r.append(swatch, labelText, remove);
   list.append(r);
  });
  if (!model.manual.length) list.append(noteText(doc, t('cp_empty')));
  manual.append(list);
  const valueField = numberInput(doc, t('cp_value'), 25, () => {}, CHECKPOINT_LIMITS.value);
  const nameField = textInput(doc, t('cp_label'), 'WIN', () => {}, 12);
  const addRow = el(doc, 'div');
  addRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:end;min-width:0';
  addRow.append(valueField, nameField, sampleButton(doc, t('cp_add'), () => {
   Object.assign(model, addManualCheckpoint(model, { value: valueField.value, name: nameField.value, color: '#60A5FA' }));
   rebuild();
  }));
  manual.append(addRow);
  if (model.enabled) parent.append(manual);
 };
 rebuild();
}

export function appendTimerSettings(parent, doc) {
 const { p, t, refresh } = setup(doc);
 if (!p) { parent.append(noteText(doc, t('anim_no_preview'))); return; }
 const model = p.toolSettings.timer;
 parent.append(noteText(doc, t('tm_note')));
 parent.append(checkboxRow(doc, t('tm_show'), p.settings.timer, (value) => {
  p.settings.timer = value;
  model.show = value;
  refresh();
 }));
 const position = row(doc, t('tm_position'));
 position.append(selectInput(doc, t('tm_position'), [{ value: 'top', label: t('top') }, { value: 'bottom', label: t('bottom') }], p.settings.timerPosition, (value) => {
  p.settings.timerPosition = value;
  model.position = value;
  refresh();
 }));
 parent.append(position);
 parent.append(checkboxRow(doc, t('tm_splits'), p.settings.splits, (value) => {
  p.settings.splits = value;
  model.splits = value;
  refresh();
 }));
 parent.append(checkboxRow(doc, t('tm_autoStart'), model.autoStart, (value) => { model.autoStart = value; }));
 parent.append(checkboxRow(doc, t('tm_elapsed'), model.elapsed, (value) => { model.elapsed = value; }));
}

export function appendStatsSettings(parent, doc) {
 const { p, t, refresh } = setup(doc);
 if (!p) { parent.append(noteText(doc, t('anim_no_preview'))); return; }
 const model = p.toolSettings.stats;
 const rebuild = () => {
  parent.replaceChildren();
  parent.append(noteText(doc, t('st_note')));
  parent.append(checkboxRow(doc, t('st_enabled'), p.settings.stats, (value) => {
   p.settings.stats = value;
   model.enabled = value;
   refresh();
  }));
  const list = group(doc, t('st_items'), true);
  for (const item of orderedStats(model)) {
   const r = el(doc, 'div');
   r.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:6px 0;min-width:0';
   const name = el(doc, 'span', t('st_' + item.id));
   name.style.flex = '1 1 90px';
   const up = sampleButton(doc, '↑', () => { Object.assign(model, moveStat(model, item.id, -1)); rebuild(); });
   up.setAttribute('aria-label', t('st_up') + ' ' + t('st_' + item.id));
   const down = sampleButton(doc, '↓', () => { Object.assign(model, moveStat(model, item.id, 1)); rebuild(); });
   down.setAttribute('aria-label', t('st_down') + ' ' + t('st_' + item.id));
   r.append(name, checkbox(doc, t('st_show') + ' ' + t('st_' + item.id), item.enabled, (value) => {
    item.enabled = value;
   }), up, down);
   list.append(r);
  }
  parent.append(list);
 };
 rebuild();
}

export function appendLockSettings(parent, doc) {
 const { p, t } = setup(doc);
 if (!p) { parent.append(noteText(doc, t('anim_no_preview'))); return; }
 const model = p.toolSettings.lock;
 parent.append(noteText(doc, t('lk_note')));
 for (const key of LOCK_KEYS) {
  parent.append(checkboxRow(doc, t('lk_' + key), model[key], (value) => { model[key] = value; }));
 }
}
