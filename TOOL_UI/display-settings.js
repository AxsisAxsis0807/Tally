import { row, noteText, checkboxRow, selectInput, group } from './ui-kit.js';
import { getPreviewContext } from './preview-registry.js';
import { BACKGROUNDS, ALIGNMENTS, DISPLAY_LIMITS, normalizeDisplayNumber } from './settings-model.js';
import { label } from './preview-i18n.js';
import { createControlRow } from './control-row.js';

export function appendDisplaySettings(parent, doc) {
 const p = getPreviewContext(doc);
 const t = (key) => label(doc.documentElement.lang, key);
 if (!p) { parent.append(noteText(doc, t('anim_no_preview'))); return; }
 const model = p.toolSettings.display;
 const refresh = () => { if (typeof p.requestRender === 'function') p.requestRender(); };
 parent.append(noteText(doc, t('ds_note')));

 const background = row(doc, t('ds_background'), t('ds_backgroundHint'));
 background.append(selectInput(doc, t('ds_background'), BACKGROUNDS.map((value) => ({ value, label: t('bg_' + value) })), model.background, (value) => {
  model.background = value;
  refresh();
 }));
 parent.append(background);

 const align = row(doc, t('ds_align'));
 align.append(selectInput(doc, t('ds_align'), ALIGNMENTS.map((value) => ({ value, label: t('align_' + value) })), model.align, (value) => {
  model.align = value;
  refresh();
 }));
 parent.append(align);

 const panelGroup = group(doc, t('ds_panel'), true);
 panelGroup.append(checkboxRow(doc, t('ds_panelShow'), model.panel, (value) => { model.panel = value; refresh(); }));
 panelGroup.append(createControlRow(doc, 'panelOpacity', t('ds_panelOpacity'), model.panelOpacity, DISPLAY_LIMITS, (value) => {
  model.panelOpacity = normalizeDisplayNumber('panelOpacity', value, model.panelOpacity, true);
  refresh();
 }));
 parent.append(panelGroup);

 const spacing = group(doc, t('ds_spacing'), true);
 for (const key of ['paddingY','paddingX','gap']) {
  spacing.append(createControlRow(doc, key, t('ds_' + key), model[key], DISPLAY_LIMITS, (value) => {
   model[key] = normalizeDisplayNumber(key, value, model[key], true);
   refresh();
  }, t('ds_auto')));
 }
 parent.append(spacing);

 const text = group(doc, t('ds_text'));
 text.append(createControlRow(doc, 'textShadow', t('ds_textShadow'), model.textShadow, DISPLAY_LIMITS, (value) => {
  model.textShadow = normalizeDisplayNumber('textShadow', value, model.textShadow, true);
  refresh();
 }));
 text.append(noteText(doc, t('ds_textHint')));
 parent.append(text);
}
