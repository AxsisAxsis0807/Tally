// General display settings (right drawer). Shared items are real; tool items
// are only shown when the host registers them.
import { el } from '../../core/dom.js';
import { note, row, sectionHeading, selectRow, badge } from '../controls.js';
import { menuItem } from '../menu-list.js';

export function renderGeneral(body, ctx, api) {
  const { t, store, config, i18n, theme, setLanguage, setTheme, resolveSectionTitle } = ctx;
  const sections = config.generalSettings || [];

  body.append(
    selectRow({
      label: t('general.language'),
      value: i18n.lang,
      options: i18n.available.map((entry) => ({ value: entry.code, label: entry.label })),
      onChange: (next) => setLanguage(next),
    }),
    selectRow({
      label: t('general.theme'),
      value: theme(),
      options: [
        { value: 'light', label: t('general.themeLight') },
        { value: 'dark', label: t('general.themeDark') },
      ],
      onChange: (next) => setTheme(next),
    }),
    note(t('general.savedNote')),
    sectionHeading(t('general.toolSection')),
  );

  if (sections.length === 0) {
    body.appendChild(note(t('general.toolEmpty')));
  } else {
    const list = el('div', { class: 'mui-menu-list' });
    for (const section of sections) {
      list.appendChild(menuItem({
        id: `tool:${section.id}`,
        label: resolveSectionTitle(section),
        chevron: true,
        onClick: (event) => api.goto(`tool:${section.id}`, event.currentTarget),
      }));
    }
    body.appendChild(list);
  }

  const privacyStatus = badge(t('status.unconnected'));
  body.append(
    sectionHeading(t('settings.general')),
    row(t('general.privacy'), privacyStatus, { hint: t('general.privacyPending') }),
  );

  // Keep the exported store reference used so hosts can read the current state
  // from a registered section without importing MAIN_UI internals.
  void store;
}
