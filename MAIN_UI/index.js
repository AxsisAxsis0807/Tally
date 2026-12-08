// MAIN_UI — the shared, portable UI for every tool in the family.
//
// Public interface:
//   createMainUI(config).mount(element)
//   config.tool   { id, name, logoText, accentColor }
//   config.storage{ namespace, version }
//   config.links  { toolsHubUrl }
//   config.actions[{ id, labelKey, defaultKeys, handler? }]
//   config.strings{ ja|en|ko|zh|es: { key: text } }
//   config.generalSettings[{ id, title|titleKey, render(container, api) }]
//   config.slots  { tool?(el), footer?(el) }
//
// This module must never import TOOL_CONFIG, TOOL_UI or TOOL_CORE.
import { el, clear } from './core/dom.js';
import { createSafeStorage } from './core/storage.js';
import { createStore, DEFAULT_SETTINGS } from './core/store.js';
import { createI18n, detectLanguage, isSupportedLanguage } from './core/i18n.js';
import { createKeybindManager } from './core/keybind-manager.js';
import { applyTheme, resolveTheme } from './core/theme.js';
import { dictionaries } from './i18n/index.js';
import { createHeader } from './components/header.js';
import { createNotifier } from './components/toast.js';
import { createStage, applyBroadcastSettings } from './components/stage.js';
import { createDrawer } from './components/drawer.js';
import { buildMenuViews } from './components/menu-drawer.js';
import { buildGeneralViews } from './components/general-drawer.js';

export const MAIN_UI_VERSION = '1.0.0';

// The host must link this stylesheet (or copy the styles into its own bundle).
export const STYLESHEET_HREF = './MAIN_UI/styles/index.css';

function normalizeConfig(raw) {
  const config = raw || {};
  const tool = config.tool || {};
  if (!tool.name) {
    throw new Error('MAIN_UI: config.tool.name is required.');
  }
  const id = tool.id || 'tool';
  return {
    tool: {
      id,
      name: String(tool.name),
      logoText: tool.logoText === undefined ? '#' : String(tool.logoText),
      accentColor: tool.accentColor || '#64748B',
    },
    storage: {
      namespace: (config.storage && config.storage.namespace) || id,
      version: Number(config.storage && config.storage.version) || 1,
    },
    links: { toolsHubUrl: (config.links && config.links.toolsHubUrl) || '' },
    actions: Array.isArray(config.actions) ? config.actions : [],
    strings: config.strings || {},
    generalSettings: Array.isArray(config.generalSettings) ? config.generalSettings : [],
    slots: config.slots || {},
  };
}

class MainUI {
  constructor(rawConfig) {
    this.config = normalizeConfig(rawConfig);
    const win = globalThis.window;
    this.win = win;
    this.doc = win.document;

    this.storage = createSafeStorage(win);
    this.store = createStore({
      namespace: this.config.storage.namespace,
      version: this.config.storage.version,
      storage: this.storage,
      defaults: DEFAULT_SETTINGS,
    });

    const savedLanguage = this.store.get('language', null);
    const detected = detectLanguage(win.navigator && win.navigator.language);
    this.i18n = createI18n({
      lang: isSupportedLanguage(savedLanguage) ? savedLanguage : detected,
      dicts: dictionaries,
      strings: this.config.strings,
    });

    this.theme = resolveTheme(this.store.get('theme', null), win);
    this.keybinds = createKeybindManager({ actions: this.config.actions, store: this.store });
    this.obsMode = false;

    const t = this.i18n.t;
    this.ctx = {
      t,
      store: this.store,
      keybinds: this.keybinds,
      actions: this.keybinds.actions,
      config: this.config,
      i18n: this.i18n,
      theme: () => this.theme,
      setTheme: (next) => this.setTheme(next),
      setLanguage: (next) => this.setLanguage(next),
      applyStage: () => this.applyStage(),
      applyMotion: () => this.applyMotion(),
      notify: (message) => this.notifier && this.notifier.notify(message),
      resolveActionLabel: (action) => {
        if (action && action.labelKey && this.i18n.has(action.labelKey)) return t(action.labelKey);
        return (action && (action.id || action.labelKey)) || '';
      },
    };
  }

  mount(host) {
    if (!host) throw new Error('MAIN_UI: a mount element is required.');
    this.host = host;
    this.obsMode = new URLSearchParams(this.win.location.search).get('obs') === 'true';

    applyTheme(this.doc.documentElement, this.theme);
    this.doc.documentElement.lang = this.i18n.lang;

    this.root = el('div', { class: this.obsMode ? 'mui-root mui-obs' : 'mui-root' });
    this.root.style.setProperty('--mui-accent', this.config.tool.accentColor);
    this.applyMotion();

    this.shell = el('div', { class: 'mui-shell' });
    this.root.appendChild(this.shell);
    host.appendChild(this.root);

    this.notifier = createNotifier(this.root);
    this.renderShell();

    const leftView = buildMenuViews(this.ctx);
    const rightView = buildGeneralViews(this.ctx);
    this.drawers = {
      left: createDrawer({
        host: this.root,
        side: 'left',
        t: this.i18n.t,
        views: leftView.views,
        rootId: leftView.rootId,
      }),
      right: createDrawer({
        host: this.root,
        side: 'right',
        t: this.i18n.t,
        views: rightView.views,
        rootId: rightView.rootId,
      }),
    };

    this.bindGlobalKeys();
    if (this.obsMode) this.renderObsExit();
    return this;
  }

  renderShell() {
    if (!this.shell) return;
    if (this.headerHandle) {
      this.headerHandle.destroy();
      this.headerHandle = null;
    }
    clear(this.shell);

    if (!this.obsMode) {
      this.headerHandle = createHeader({
        t: this.i18n.t,
        tool: this.config.tool,
        theme: this.theme,
        language: this.i18n.lang,
        toolsHubUrl: this.config.links.toolsHubUrl,
        onOpenMenu: (trigger) => this.openDrawer('left', trigger),
        onOpenGeneral: (trigger) => this.openDrawer('right', trigger),
        onToggleTheme: () => this.setTheme(this.theme === 'dark' ? 'light' : 'dark'),
        onLanguageChange: (code) => this.setLanguage(code),
        onUnavailable: (message) => this.notifier.notify(message),
      });
      this.shell.appendChild(this.headerHandle.element);
    }

    this.stage = createStage({ config: this.config });
    this.shell.appendChild(this.stage.element);
    this.applyStage();
  }

  applyStage() {
    applyBroadcastSettings(this.stage, this.store.get('broadcast', {}));
  }

  applyMotion() {
    if (!this.root) return;
    const enabled = this.store.get('animation.enabled', true) !== false;
    this.root.dataset.motion = enabled ? 'on' : 'off';
  }

  openDrawer(side, trigger) {
    if (!this.drawers) return;
    const other = side === 'left' ? this.drawers.right : this.drawers.left;
    const target = side === 'left' ? this.drawers.left : this.drawers.right;
    other.close();
    target.open(trigger);
  }

  isAnyDrawerOpen() {
    return Boolean(this.drawers && (this.drawers.left.isOpen || this.drawers.right.isOpen));
  }

  setLanguage(code) {
    if (!isSupportedLanguage(code)) return;
    this.store.set({ language: code });
    this.i18n.setLang(code);
    this.doc.documentElement.lang = code;
    this.renderShell();
    if (this.drawers) {
      this.drawers.left.refresh();
      this.drawers.right.refresh();
    }
  }

  setTheme(next) {
    const theme = next === 'dark' ? 'dark' : 'light';
    this.theme = theme;
    this.store.set({ theme });
    applyTheme(this.doc.documentElement, theme);
    this.renderShell();
    if (this.drawers) this.drawers.right.refresh();
  }

  bindGlobalKeys() {
    this.onKeyDown = (ev) => {
      if (this.isAnyDrawerOpen()) return;
      const action = this.keybinds.matchEvent(ev);
      if (!action) return;
      ev.preventDefault();
      if (typeof action.handler === 'function') {
        action.handler(ev);
      } else {
        this.notifier.notify(this.i18n.t('status.notAvailableYet'));
      }
    };
    this.win.addEventListener('keydown', this.onKeyDown);
  }

  renderObsExit() {
    const button = el('button', {
      class: 'mui-obs-exit',
      type: 'button',
      text: this.i18n.t('obs.exit'),
    });
    button.addEventListener('click', () => {
      const url = new URL(this.win.location.href);
      url.searchParams.delete('obs');
      this.win.location.replace(url.toString());
    });
    this.root.appendChild(button);
    this.obsExitButton = button;
  }

  destroy() {
    if (this.onKeyDown) this.win.removeEventListener('keydown', this.onKeyDown);
    if (this.headerHandle) this.headerHandle.destroy();
    if (this.drawers) {
      this.drawers.left.destroy();
      this.drawers.right.destroy();
    }
    if (this.notifier) this.notifier.destroy();
    if (this.obsExitButton) this.obsExitButton.remove();
    if (this.root) this.root.remove();
  }
}

export function createMainUI(config) {
  return new MainUI(config);
}
