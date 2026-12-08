// Broadcast display settings. The chosen background is previewed here and
// applied to the broadcast display; applying it to the normal screen is a
// separate, explicit switch so the normal screen never changes by surprise.
import { el } from '../../core/dom.js';
import { note, sectionHeading, selectRow, toggleRow, sliderRow, colorRow } from '../controls.js';

const BACKGROUNDS = ['normal', 'transparent', 'green', 'blue'];

export function renderBroadcast(body, ctx) {
  const { t, store, applyStage } = ctx;
  const value = (key) => store.get(`broadcast.${key}`);
  const set = (patch) => {
    store.set({ broadcast: patch });
    applyStage();
  };
  const deferred = t('status.unconnected');
  const currentBackground = () =>
    (BACKGROUNDS.includes(value('screenBackground')) ? value('screenBackground') : 'normal');

  // A background can be checked here without touching the normal screen.
  const preview = el('div', {
    class: 'mui-preview__screen',
    dataset: { bg: currentBackground() },
    attrs: { 'aria-hidden': 'true' },
  });
  const previewBlock = el('div', { class: 'mui-preview' }, [
    preview,
    el('span', { class: 'mui-preview__label', text: t('broadcast.previewLabel') }),
  ]);

  const backgroundRow = selectRow({
      label: t('broadcast.background'),
      hint: t('broadcast.modeNote'),
      value: value('screenBackground'),
      options: [
        { value: 'normal', label: t('broadcast.bg.normal') },
        { value: 'transparent', label: t('broadcast.bg.transparent') },
        { value: 'green', label: t('broadcast.bg.green') },
        { value: 'blue', label: t('broadcast.bg.blue') },
      ],
      onChange: (next) => {
        preview.dataset.bg = next;
        set({ screenBackground: next });
      },
    });
  backgroundRow.classList.add('mui-row--broadcast-background');

  body.append(
    backgroundRow,
    previewBlock,
    toggleRow({
      label: t('broadcast.applyToNormal'),
      hint: t('broadcast.applyToNormalHint'),
      checked: value('applyToNormalView'),
      onChange: (next) => set({ applyToNormalView: next }),
    }),
    toggleRow({
      label: t('broadcast.panel'),
      hint: t('broadcast.panelHint'),
      checked: value('panelEnabled'),
      onChange: (next) => set({ panelEnabled: next }),
    }),
    sliderRow({
      label: t('broadcast.panelOpacity'),
      value: value('panelOpacity'),
      min: 0,
      max: 100,
      step: 1,
      unit: '%',
      onChange: (next) => set({ panelOpacity: next }),
    }),
    note(t('broadcast.live'), 'success'),
    sectionHeading(t('settings.broadcast')),
    colorRow({
      label: t('broadcast.textColor'),
      value: value('textColor'),
      status: deferred,
      onChange: (next) => set({ textColor: next }),
    }),
    toggleRow({
      label: t('broadcast.outline'),
      status: deferred,
      checked: value('textOutline'),
      onChange: (next) => set({ textOutline: next }),
    }),
    sliderRow({
      label: t('broadcast.size'),
      value: value('sizeScale'),
      min: 50,
      max: 200,
      step: 5,
      unit: '%',
      status: deferred,
      onChange: (next) => set({ sizeScale: next }),
    }),
    toggleRow({
      label: t('broadcast.shadow'),
      status: deferred,
      checked: value('shadow'),
      onChange: (next) => set({ shadow: next }),
    }),
    toggleRow({
      label: t('broadcast.standby'),
      hint: t('broadcast.standbyHint'),
      status: deferred,
      checked: value('standbyAppear'),
      onChange: (next) => set({ standbyAppear: next }),
    }),
    toggleRow({
      label: t('broadcast.autoHide'),
      hint: t('broadcast.autoHideHint'),
      status: deferred,
      checked: value('autoHide'),
      onChange: (next) => set({ autoHide: next }),
    }),
    note(t('broadcast.deferred')),
  );
}
