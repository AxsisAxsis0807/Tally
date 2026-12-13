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
//   config.menuSettings[{ id, title|titleKey, render(container, api) }]
//   config.slots  { tool?(el|shadowRoot), footer?(el), isolated? }
//   config.toolSettings { defaults, arrayItems?, validate(path, value) }
//
// This module must never import TOOL_CONFIG, TOOL_UI or TOOL_CORE.
import { el } from './core/dom.js';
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
import { buildGeneralViews, resolveSectionTitle } from './components/general-drawer.js';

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
    menuSettings: Array.isArray(config.menuSettings) ? config.menuSettings : [],
    slots: config.slots || {},
    toolSettings: config.toolSettings || null,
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
      // A failed write must never look like a successful save.
      onPersistError: () => this.notifySaveFailure(),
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
    this.toolStore = this.config.toolSettings ? createStore({
      namespace: this.config.storage.namespace, version: this.config.storage.version,
      kind: 'tool', storage: this.storage, defaults: this.config.toolSettings.defaults || {},
      arrayItems: this.config.toolSettings.arrayItems || {},
      validate: this.config.toolSettings.validate || (() => true),
      onPersistError: () => this.notifySaveFailure(),
    }) : null;
    this.obsMode = false;

    const t = this.i18n.t;
    this.ctx = {
      t,
      store: this.store,
      toolStore: this.toolStore,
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
      // Tool display sections may name themselves with titleKey; resolved on
      // every render so a language switch reaches list and page title.
      resolveSectionTitle: (section) => resolveSectionTitle(section, t),
      resolveActionLabel: (action) => {
        if (action && action.labelKey && this.i18n.has(action.labelKey)) return t(action.labelKey);
        return (action && (action.id || action.labelKey)) || '';
      },
    };
  }

  mount(host) {
    if (!host) throw new Error('MAIN_UI: a mount element is required.');
    if (this.root) this.destroy();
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

    this.notifier = createNotifier(this.root, { silent: this.obsMode });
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

  // Shown on every failed write, in the current language. Repeated failures
  // (a slider drag, for example) collapse into one notice.
  notifySaveFailure() {
    if (!this.notifier || this.obsMode) return;
    const now = Date.now();
    if (this.lastSaveWarningAt && now - this.lastSaveWarningAt < 4000) return;
    this.lastSaveWarningAt = now;
    this.notifier.notify(this.i18n.t('status.saveFailed'));
  }

  renderShell() {
    if (!this.shell) return;
    const active = this.doc.activeElement;
    const oldHeader = this.headerHandle && this.headerHandle.element;
    const oldFocus = oldHeader && oldHeader.contains(active) ? active.dataset.muiFocus : null;
    if (this.headerHandle) this.headerHandle.destroy();
    this.headerHandle = null;
    if (!this.obsMode) {
      this.headerHandle = createHeader({
        t: this.i18n.t, tool: this.config.tool, theme: this.theme,
        language: this.i18n.lang, toolsHubUrl: this.config.links.toolsHubUrl,
        onOpenMenu: (trigger) => this.openDrawer('left', trigger),
        onOpenGeneral: (trigger) => this.openDrawer('right', trigger),
        onToggleTheme: () => this.setTheme(this.theme === 'dark' ? 'light' : 'dark'),
        onLanguageChange: (code) => this.setLanguage(code),
        onUnavailable: (message) => this.notifier.notify(message),
      });
      this.shell.insertBefore(this.headerHandle.element, this.stage?.element || null);
      if (oldFocus) this.headerHandle.element.querySelector(`[data-mui-focus="${oldFocus}"]`)?.focus();
    }
    // Stage and tool/footer slots are created once per mount. This preserves
    // inputs, listeners, media state and host-owned subscriptions.
    if (!this.stage) {
      this.stage = createStage({ config: this.config, obsMode: this.obsMode });
      this.shell.appendChild(this.stage.element);
    }
    this.applyStage();
  }

  applyStage() {
    if (!this.stage) return;
    const result = applyBroadcastSettings(this.stage, this.store.get('broadcast', {}), {
      obsMode: this.obsMode,
    });
    // A transparent broadcast display must not keep an opaque html/body/root
    // behind the capture. Only the OBS display drops them; the normal browser
    // keeps its themed page and its transparency checkerboard.
    this.doc.documentElement.classList.toggle(
      'mui-obs-transparent',
      Boolean(result.obsMode && result.applied === 'transparent'),
    );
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
    if (this.drawers) {
      this.drawers.left.refresh();
      this.drawers.right.refresh();
    }
  }

  bindGlobalKeys() {
    this.onKeyDown = (ev) => {
      if (this.isAnyDrawerOpen()) return;
      if (this.headerHandle?.element.querySelector('.mui-lang-menu:not([hidden])')) return;
      const action = this.keybinds.matchEvent(ev);
      if (!action) return;
      ev.preventDefault();
      if (typeof action.handler === 'function') {
        action.handler(ev);
      } else if (!this.obsMode) {
        // A broadcast capture must not show a notice nobody asked for.
        this.notifier.notify(this.i18n.t('status.notAvailableYet'));
      }
    };
    this.win.addEventListener('keydown', this.onKeyDown);
  }

  // The OBS display is a capture: nothing may be drawn into it permanently.
  // The exit control is therefore invisible until the user moves a pointer or
  // focuses it, and Esc always leaves without painting anything.
  renderObsExit() {
    const button = el('button', {
      class: 'mui-obs-exit',
      type: 'button',
      text: this.i18n.t('obs.exit'),
      attrs: { title: this.i18n.t('obs.exit') },
    });
    button.addEventListener('click', () => this.exitObsMode());
    this.root.appendChild(button);
    this.obsExitButton = button;

    this.revealObsExit = () => {
      button.classList.add('is-visible');
      if (this.obsExitTimer) clearTimeout(this.obsExitTimer);
      this.obsExitTimer = setTimeout(() => {
        button.classList.remove('is-visible');
        this.obsExitTimer = null;
      }, 2600);
    };
    button.addEventListener('focus', this.revealObsExit);
    this.win.addEventListener('pointermove', this.revealObsExit);
    this.win.addEventListener('touchstart', this.revealObsExit);

    this.onObsKeyDown = (ev) => {
      if (ev.key !== 'Escape') return;
      ev.preventDefault();
      this.exitObsMode();
    };
    this.win.addEventListener('keydown', this.onObsKeyDown);
  }

  exitObsMode() {
    const url = new URL(this.win.location.href);
    url.searchParams.delete('obs');
    this.win.location.replace(url.toString());
  }

  destroy() {
    const cleanup = (fn) => {
      try { fn?.(); } catch (error) { console.error('MAIN_UI: cleanup failed', error); }
    };
    const onKeyDown = this.onKeyDown;
    const onObsKeyDown = this.onObsKeyDown;
    this.onKeyDown = null;
    this.onObsKeyDown = null;
    if (onKeyDown) cleanup(() => this.win.removeEventListener('keydown', onKeyDown));
    if (onObsKeyDown) cleanup(() => this.win.removeEventListener('keydown', onObsKeyDown));
    if (this.revealObsExit) {
      cleanup(() => this.win.removeEventListener('pointermove', this.revealObsExit));
      cleanup(() => this.win.removeEventListener('touchstart', this.revealObsExit));
      if (this.obsExitTimer) cleanup(() => clearTimeout(this.obsExitTimer));
      this.obsExitTimer = null;
    }
    cleanup(() => this.doc.documentElement.classList.remove('mui-obs-transparent'));
    if (this.headerHandle) cleanup(() => this.headerHandle.destroy());
    if (this.drawers) {
      cleanup(() => this.drawers.left.destroy());
      cleanup(() => this.drawers.right.destroy());
    }
    if (this.notifier) cleanup(() => this.notifier.destroy());
    if (this.obsExitButton) cleanup(() => this.obsExitButton.remove());
    if (this.stage) cleanup(() => this.stage.destroy());
    if (this.root) cleanup(() => this.root.remove());
    this.stage = null; this.root = null; this.shell = null;
    this.drawers = null; this.notifier = null; this.headerHandle = null;
    this.obsExitButton = null; this.revealObsExit = null;
  }
}

export function createMainUI(config) {
  return new MainUI(config);
}
