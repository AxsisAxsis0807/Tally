// Right drawer: normal-view appearance and content only.
import { renderGeneral } from './settings/general.js';

// A tool section may carry a literal `title`, a function, or a `titleKey` that
// is resolved through the shared + tool dictionaries on every render, so a
// language switch updates both the list and the page title (UI-15).
export function resolveSectionTitle(section, t) {
  if (!section) return '';
  if (section.titleKey && typeof t === 'function') {
    const translated = t(section.titleKey);
    if (translated && translated !== section.titleKey) return translated;
  }
  if (typeof section.title === 'function') return section.title();
  return section.title || section.id || '';
}

export function buildGeneralViews(ctx) {
  const views = {
    general: {
      title: () => ctx.t('settings.general'),
      render: (body, api) => renderGeneral(body, ctx, api),
    },
  };

  // Host-registered display settings. A tool that registers nothing shows an
  // honest empty note instead of placeholder rows.
  for (const section of ctx.config.generalSettings || []) {
    views[`tool:${section.id}`] = {
      title: () => resolveSectionTitle(section, ctx.t),
      render: (body, api) => section.render(body, { ...ctx, api }),
    };
  }

  return { views, rootId: 'general' };
}
