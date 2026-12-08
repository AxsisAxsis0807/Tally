// Broadcast display settings. Background + panel are applied to the shared
// frame; everything that needs tool content is stored with an explicit
// "not connected" status.
import { note, sectionHeading, selectRow, toggleRow, sliderRow, colorRow } from '../controls.js';

export function renderBroadcast(body, ctx) {
  const { t, store, applyStage } = ctx;
  const value = (key) => store.get(`broadcast.${key}`);
  const set = (patch) => {
    store.set({ broadcast: patch });
    applyStage();
  };
  const deferred = t('status.unconnected');

  body.append(
    selectRow({
      label: t('broadcast.background'),
      hint: t('broadcast.modeNote'),
      value: value('screenBackground'),
      options: [
        { value: 'normal', label: t('broadcast.bg.normal') },
        { value: 'transparent', label: t('broadcast.bg.transparent') },
        { value: 'green', label: t('broadcast.bg.green') },
        { value: 'blue', label: t('broadcast.bg.blue') },
      ],
      onChange: (next) => set({ screenBackground: next }),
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
