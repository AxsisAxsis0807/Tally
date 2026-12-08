// Shared sound settings: values only. Effect triggers belong to the tool.
import { note, toggleRow, sliderRow } from '../controls.js';

export function renderSound(body, ctx) {
  const { t, store } = ctx;
  const value = (key) => store.get(`sound.${key}`);
  const set = (patch) => store.set({ sound: patch });

  body.append(
    toggleRow({
      label: t('sound.mute'),
      checked: value('muted'),
      onChange: (next) => set({ muted: next }),
    }),
    sliderRow({
      label: t('sound.volume'),
      value: value('volume'),
      min: 0,
      max: 100,
      step: 1,
      unit: '%',
      onChange: (next) => set({ volume: next }),
    }),
    note(t('sound.deferred')),
  );
}
