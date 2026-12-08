// Right drawer: normal-view appearance and content only.
import { renderGeneral } from './settings/general.js';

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
      title: () => (typeof section.title === 'function' ? section.title() : section.title || section.id),
      render: (body, api) => section.render(body, { ...ctx, api }),
    };
  }

  return { views, rootId: 'general' };
}
