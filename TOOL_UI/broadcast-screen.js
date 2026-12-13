import { el, row, noteText, textInput, selectInput, sampleButton, group } from './ui-kit.js';
import { label } from './preview-i18n.js';
import { REMOTE_LAYOUTS, OVERLAY_BACKGROUNDS } from './broadcast-model.js';

export function appendBroadcastScreen(parent, doc) {
 const t = (key) => label(doc.documentElement.lang, key);
 parent.append(noteText(doc, t('bc_note')));
 let tab = 'overlay';

 const rebuild = () => {
  parent.replaceChildren();
  parent.append(noteText(doc, t('bc_note')));
  const tabs = el(doc, 'div');
  tabs.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin:8px 0';
  for (const key of ['overlay','remote']) {
   const b = sampleButton(doc, t('bc_' + key), () => { tab = key; rebuild(); });
   b.setAttribute('aria-pressed', String(tab === key));
   if (tab === key) b.style.outline = '2px solid var(--mui-accent)';
   tabs.append(b);
  }
  parent.append(tabs);

  if (tab === 'overlay') {
   const info = group(doc, t('bc_overlay'), true);
   info.append(noteText(doc, t('bc_overlayNote')));
   const urlRow = row(doc, t('ac_url'), t('ac_urlHint'));
   const url = textInput(doc, t('ac_url'), '', () => {}, 200);
   url.readOnly = true;
   url.placeholder = t('ac_urlEmpty');
   urlRow.append(url, sampleButton(doc, t('ac_copy')));
   info.append(urlRow);
   const bgRow = row(doc, t('ds_background'));
   bgRow.append(selectInput(doc, t('ds_background'), OVERLAY_BACKGROUNDS.map((value) => ({ value, label: t('bg_' + value) })), 'transparent', () => {}));
   info.append(bgRow);
   info.append(noteText(doc, t('bc_obsHint')));
   const preview = el(doc, 'div');
   preview.style.cssText = 'position:relative;display:grid;place-items:center;gap:6px;margin:12px 0;padding:18px;border-radius:10px;background-image:conic-gradient(#d4d4d8 25%,#f4f4f5 0 50%,#d4d4d8 0 75%,#f4f4f5 0);background-size:14px 14px;overflow:hidden';
   preview.append(el(doc, 'strong', '100 / 100'), el(doc, 'span', '✦ GOAL COMPLETE! ✦'), el(doc, 'small', '02:58:37'));
   info.append(preview);
   info.append(noteText(doc, t('bc_checkerNote')));
   parent.append(info);
  } else {
   const info = group(doc, t('bc_remote'), true);
   info.append(noteText(doc, t('bc_remoteNote')));
   const state = el(doc, 'div');
   state.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:8px 0';
   state.append(el(doc, 'span', t('ac_sync')), el(doc, 'span', 'tally-muted', t('ac_unconnected')));
   info.append(state);

   const qr = el(doc, 'div');
   qr.setAttribute('role', 'img');
   qr.setAttribute('aria-label', t('bc_qr'));
   qr.style.cssText = 'width:104px;height:104px;margin:8px 0;border:1px solid var(--mui-border);border-radius:8px;background:repeating-conic-gradient(var(--mui-text) 0 25%,transparent 0 50%) 0 0/12px 12px;opacity:.35';
   info.append(qr);
   info.append(el(doc, 'p', t('bc_qrHint')));

   const layoutRow = row(doc, t('bc_layout'), t('bc_layoutHint'));
   const buttons = el(doc, 'div');
   buttons.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px';
   for (const layout of REMOTE_LAYOUTS) buttons.append(sampleButton(doc, t('rl_' + layout)));
   layoutRow.append(buttons);
   info.append(layoutRow);

   const permRow = row(doc, t('bc_permission'));
   permRow.append(selectInput(doc, t('bc_permission'), [{ value: 'control', label: t('bc_allowControl') }, { value: 'view', label: t('bc_viewOnly') }], 'control', () => {}));
   info.append(permRow);
   const actions = el(doc, 'div');
   actions.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px';
   const disconnect = sampleButton(doc, t('bc_disconnect'));
   disconnect.disabled = true;
   actions.append(disconnect, sampleButton(doc, t('bc_openRemote')));
   info.append(actions);
   info.append(noteText(doc, t('bc_remoteSafety')));
   parent.append(info);
  }
 };
 rebuild();
}
