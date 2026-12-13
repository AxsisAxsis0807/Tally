// Left drawer: operations + broadcast menu, then the settings hierarchy.
// Every unconnected entry is disabled with a visible reason.
import { el } from '../core/dom.js';
import { menuItem } from './menu-list.js';
import { note } from './controls.js';
import { renderKeybinds } from './settings/keybinds.js';
import { renderBroadcast } from './settings/broadcast.js';
import { renderSound } from './settings/sound.js';
import { renderAnimation } from './settings/animation.js';
import { renderIntegrations } from './settings/integrations.js';

export function buildMenuViews(ctx) {
  const { t } = ctx;

  // Tool-owned pages are injected through the config registration port, so
  // MAIN_UI never imports TOOL_* and keeps its own pages untouched.
  const toolPages = (ctx.config.menuSettings || []).map((section) => ({
    id: `tool:${section.id}`,
    label: () => ctx.resolveSectionTitle(section),
    render: (body, api) => section.render(body, { ...ctx, api }),
  }));

  const settingsPages = [
    ...toolPages,
    { id: 'keybinds', label: () => t('settings.keybinds'), render: (body, api) => renderKeybinds(body, { ...ctx, api }) },
    { id: 'broadcast', label: () => t('settings.broadcast'), render: (body, api) => renderBroadcast(body, { ...ctx, api }) },
    { id: 'sound', label: () => t('settings.sound'), render: (body, api) => renderSound(body, { ...ctx, api }) },
    { id: 'animation', label: () => t('settings.animation'), render: (body, api) => renderAnimation(body, { ...ctx, api }) },
    { id: 'integrations', label: () => t('settings.integrations'), render: (body, api) => renderIntegrations(body, { ...ctx, api }) },
  ];

  const views = {
    main: {
      title: () => t('menu.title'),
      render: (body, api) => {
        const list = el('div', { class: 'mui-menu-list' });
        list.append(
          menuItem({
            id: 'main:broadcast-mode',
            label: t('menu.broadcastMode'),
            badge: t('status.unconnected'),
            reason: t('reason.broadcast'),
            disabled: true,
          }),
          menuItem({
            id: 'main:obs-url',
            label: t('menu.copyObsUrl'),
            badge: t('status.unconnected'),
            reason: t('reason.obs'),
            disabled: true,
          }),
          menuItem({
            id: 'main:remote',
            label: t('menu.remoteWindow'),
            badge: t('status.unconnected'),
            reason: t('reason.remote'),
            disabled: true,
          }),
          el('div', { class: 'mui-menu-divider' }),
          menuItem({
            id: 'main:settings',
            label: t('menu.settings'),
            chevron: true,
            onClick: (event) => api.goto('settings', event.currentTarget),
          }),
        );
        body.appendChild(list);
        body.appendChild(note(t('status.savedAutomatically')));
      },
    },
    settings: {
      title: () => t('settings.title'),
      render: (body, api) => {
        const list = el('div', { class: 'mui-menu-list' });
        for (const page of settingsPages) {
          list.appendChild(menuItem({
            id: `settings:${page.id}`,
            label: page.label(),
            chevron: true,
            onClick: (event) => api.goto(page.id, event.currentTarget),
          }));
        }
        body.appendChild(list);
      },
    },
  };

  for (const page of settingsPages) {
    views[page.id] = {
      title: page.label,
      render: page.render,
    };
  }

  return { views, rootId: 'main' };
}
