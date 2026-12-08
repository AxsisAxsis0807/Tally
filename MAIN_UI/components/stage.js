// Main area: one empty white panel + a footer insertion point.
// The centre must stay completely empty in Phase 1; the tool slot is the only
// thing that may render inside the panel, and TOOL_UI renders nothing.
import { el } from '../core/dom.js';

const BACKGROUNDS = ['normal', 'transparent', 'green', 'blue'];

export function createStage({ config }) {
  const slot = el('div', { class: 'mui-tool-slot' });
  const renderToolSlot = config.slots && config.slots.tool;
  if (typeof renderToolSlot === 'function') {
    try {
      renderToolSlot(slot);
    } catch (error) {
      console.error('MAIN_UI: tool slot renderer failed', error);
    }
  }

  const panel = el('section', { class: 'mui-panel', attrs: { 'data-role': 'tool-panel' } }, slot);
  const footer = el('div', { class: 'mui-footer-slot', attrs: { 'data-role': 'footer-slot' } });
  if (config.slots && typeof config.slots.footer === 'function') {
    try {
      config.slots.footer(footer);
    } catch (error) {
      console.error('MAIN_UI: footer slot renderer failed', error);
    }
  }

  const element = el('main', { class: 'mui-stage', dataset: { bg: 'normal' } }, [panel, footer]);
  return { element, panel, footer, slot };
}

// Only the parts the shared frame can honestly show are applied here.
// Text colour, size, standby, auto-hide and shadow wait for tool features.
export function applyBroadcastSettings(stage, settings) {
  if (!stage) return;
  const source = settings || {};
  const background = BACKGROUNDS.includes(source.screenBackground) ? source.screenBackground : 'normal';
  stage.element.dataset.bg = background;

  const panelEnabled = source.panelEnabled !== false;
  stage.panel.dataset.enabled = panelEnabled ? 'on' : 'off';
  const rawOpacity = Number(source.panelOpacity);
  const opacity = Number.isFinite(rawOpacity) ? Math.min(100, Math.max(0, rawOpacity)) : 100;
  stage.panel.style.opacity = String(opacity / 100);
}
