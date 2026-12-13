// TOOL_CONFIG — everything Tally-specific that MAIN_UI must not know about:
// display name, logo glyph, accent colour, storage namespace, action IDs and
// Tally-only wording.
import { renderToolSlot, renderDisplayPreview } from '../TOOL_UI/index.js';
import { appendAnimationSettings } from '../TOOL_UI/animation-settings.js';
import { previewStrings } from '../TOOL_UI/preview-i18n.js';

export const TOOL_CONFIG = {
  tool: {
    id: 'tally',
    // Frame name only. The tool itself is not implemented in Phase 1.
    name: 'Tally',
    logoText: '#',
    accentColor: '#FBBF24',
  },

  // Versioned storage namespace: `tally:mainui:v1`.
  storage: { namespace: 'tally', version: 1 },

  links: {
    // Tools Hub URL is not decided yet. While this is empty the header shows
    // "not published" and never navigates to a made-up address.
    toolsHubUrl: '',
  },

  // Action IDs + default keys are defined here, never inside MAIN_UI.
  // Handlers are intentionally absent: counting is a later phase.
  actions: [
    { id: 'increment', labelKey: 'tool.action.increment', defaultKeys: ['ArrowUp'] },
    { id: 'decrement', labelKey: 'tool.action.decrement', defaultKeys: ['ArrowDown'] },
    { id: 'customIncrement', labelKey: 'tool.action.customIncrement', defaultKeys: [] },
    { id: 'customDecrement', labelKey: 'tool.action.customDecrement', defaultKeys: [] },
    { id: 'reset', labelKey: 'tool.action.reset', defaultKeys: [] },
    { id: 'undo', labelKey: 'tool.action.undo', defaultKeys: [] },
    { id: 'toggleOverlay', labelKey: 'tool.action.toggleOverlay', defaultKeys: [] },
  ],

  // Phase 1 display preview registration; actual settings persist in Phase 2.
  generalSettings: [{ id: 'tally-preview', titleKey: 'tool.preview.appearance', render: renderDisplayPreview }],

  // Tally-only pages in the left drawer. Shared pages (keys, broadcast, sound)
  // stay owned by MAIN_UI.
  menuSettings: [
    {
      id: 'tally-animation',
      titleKey: 'tool.menu.animation',
      render: (body, api) => appendAnimationSettings(body, body.ownerDocument, api),
    },
  ],

  slots: {
    isolated: true,
    tool: renderToolSlot,
    // footer: (el) => {} // reserved for the shared footer/ad slot
  },

  strings: {
    ja: {
      ...previewStrings.ja,
      'tool.menu.animation': 'Tally演出',
      'tool.action.increment': '増やす（+1）',
      'tool.action.decrement': '減らす（−1）',
      'tool.action.customIncrement': 'カスタム増加',
      'tool.action.customDecrement': 'カスタム減少',
      'tool.action.reset': 'リセット',
      'tool.action.undo': '元に戻す',
      'tool.action.toggleOverlay': 'オーバーレイ表示切替',
    },
    en: {
      ...previewStrings.en,
      'tool.menu.animation': 'Tally effects',
      'tool.action.increment': 'Increment (+1)',
      'tool.action.decrement': 'Decrement (−1)',
      'tool.action.customIncrement': 'Custom increase',
      'tool.action.customDecrement': 'Custom decrease',
      'tool.action.reset': 'Reset',
      'tool.action.undo': 'Undo',
      'tool.action.toggleOverlay': 'Toggle overlay',
    },
    ko: {
      ...previewStrings.ko,
      'tool.menu.animation': 'Tally 연출',
      'tool.action.increment': '증가 (+1)',
      'tool.action.decrement': '감소 (−1)',
      'tool.action.customIncrement': '사용자 증가',
      'tool.action.customDecrement': '사용자 감소',
      'tool.action.reset': '초기화',
      'tool.action.undo': '실행 취소',
      'tool.action.toggleOverlay': '오버레이 전환',
    },
    zh: {
      ...previewStrings.zh,
      'tool.menu.animation': 'Tally 演出',
      'tool.action.increment': '增加（+1）',
      'tool.action.decrement': '减少（−1）',
      'tool.action.customIncrement': '自定义增加',
      'tool.action.customDecrement': '自定义减少',
      'tool.action.reset': '重置',
      'tool.action.undo': '撤销',
      'tool.action.toggleOverlay': '切换叠加显示',
    },
    es: {
      ...previewStrings.es,
      'tool.menu.animation': 'Efectos de Tally',
      'tool.action.increment': 'Incrementar (+1)',
      'tool.action.decrement': 'Decrementar (−1)',
      'tool.action.customIncrement': 'Aumento personalizado',
      'tool.action.customDecrement': 'Reducción personalizada',
      'tool.action.reset': 'Reiniciar',
      'tool.action.undo': 'Deshacer',
      'tool.action.toggleOverlay': 'Alternar superposición',
    },
  },
};
