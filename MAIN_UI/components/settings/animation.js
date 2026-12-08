// Shared animation settings: only the transitions the shared UI owns.
import { note, toggleRow } from '../controls.js';

export function renderAnimation(body, ctx) {
  const { t, store, applyMotion } = ctx;
  const set = (patch) => {
    store.set({ animation: patch });
    applyMotion();
  };

  body.append(
    toggleRow({
      label: t('animation.enabled'),
      hint: t('animation.enabledHint'),
      checked: store.get('animation.enabled', true) !== false,
      onChange: (next) => set({ enabled: next }),
    }),
    note(t('animation.system')),
    note(t('animation.deferred')),
  );
}
