// Main area: one empty panel + a footer insertion point.
// The centre must stay completely empty in Phase 1; the tool slot is the only
// thing that may render inside the panel, and TOOL_UI renders nothing.
import { el } from '../core/dom.js';

const BACKGROUNDS = ['normal', 'transparent', 'green', 'blue'];

export function createStage({ config, obsMode = false }) {
  const slot = el('div', { class: 'mui-tool-slot' });
  // Hosts can opt into Shadow DOM for full two-way style isolation.
  const isolated = config.slots && config.slots.isolated === true;
  const toolTarget = isolated ? slot.attachShadow({ mode: 'open' }) : slot;
  let toolCleanup = null;
  const renderToolSlot = config.slots && config.slots.tool;
  if (typeof renderToolSlot === 'function') {
    try {
      toolCleanup = renderToolSlot(toolTarget);
    } catch (error) {
      console.error('MAIN_UI: tool slot renderer failed', error);
    }
  }

  // The background paints on its own layer underneath the content, so the
  // panel opacity can reach 0% while tool content stays fully opaque.
  const background = el('div', { class: 'mui-panel__bg', attrs: { 'aria-hidden': 'true' } });
  const panel = el('section', {
    class: 'mui-panel',
    attrs: { 'data-role': 'tool-panel' },
  }, [background, slot]);

  let footerCleanup = null;
  const footer = obsMode ? null : el('div', { class: 'mui-footer-slot', attrs: { 'data-role': 'footer-slot' } });
  if (footer && config.slots && typeof config.slots.footer === 'function') {
    try {
      footerCleanup = config.slots.footer(footer);
    } catch (error) {
      console.error('MAIN_UI: footer slot renderer failed', error);
    }
  }

  const element = el('main', { class: 'mui-stage', dataset: { bg: 'normal', obs: 'off' } }, footer ? [panel, footer] : [panel]);
  return { element, panel, background, footer, slot, destroy() {
    const callbacks = [toolCleanup, footerCleanup];
    toolCleanup = null;
    footerCleanup = null;
    for (const callback of callbacks) {
      if (typeof callback !== 'function') continue;
      try { callback(); } catch (error) { console.error('MAIN_UI: slot cleanup failed', error); }
    }
  } };
}

// Decides which background may be shown where:
//  * the OBS display always uses the chosen broadcast background;
//  * a normal browser keeps the theme background unless the user explicitly
//    applies the broadcast background to it as well (UI-06).
export function resolveBackground(settings, options = {}) {
  const source = settings || {};
  const background = BACKGROUNDS.includes(source.screenBackground) ? source.screenBackground : 'normal';
  const obsMode = Boolean(options.obsMode);
  const applied = obsMode || source.applyToNormalView === true ? background : 'normal';
  return { background, applied, obsMode };
}

// Only the parts the shared frame can honestly show are applied here.
// Text colour, size, standby, auto-hide and shadow wait for tool features.
export function applyBroadcastSettings(stage, settings, options = {}) {
  const resolution = resolveBackground(settings, options);
  if (!stage) return resolution;
  const source = settings || {};

  stage.element.dataset.bg = resolution.applied;
  stage.element.dataset.obs = resolution.obsMode ? 'on' : 'off';

  const panelEnabled = source.panelEnabled !== false;
  stage.panel.dataset.enabled = panelEnabled ? 'on' : 'off';
  const rawOpacity = Number(source.panelOpacity);
  const opacity = Number.isFinite(rawOpacity) ? Math.min(100, Math.max(0, rawOpacity)) : 100;
  // Only the background layer fades; the tool slot above it never inherits it.
  stage.background.style.opacity = String(opacity / 100);

  return resolution;
}
