// TOOL_CONFIG — everything Tally-specific that MAIN_UI must not know about:
// display name, logo glyph, accent colour, storage namespace, action IDs and
// Tally-only wording.
import { renderToolSlot, renderDisplayPreview } from '../TOOL_UI/index.js';
import { appendAnimationSettings } from '../TOOL_UI/animation-settings.js';
import { appendCounterSettings, appendCheckpointSettings, appendTimerSettings, appendStatsSettings, appendLockSettings } from '../TOOL_UI/settings-pages.js';
import { appendDisplaySettings } from '../TOOL_UI/display-settings.js';
import { appendPresetScreen } from '../TOOL_UI/presets-screen.js';
import { appendLayoutEditor } from '../TOOL_UI/layout-editor.js';
import { appendAccountScreen } from '../TOOL_UI/account-screen.js';
import { appendAdminScreen } from '../TOOL_UI/admin-screen.js';
import { appendBroadcastScreen } from '../TOOL_UI/broadcast-screen.js';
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
  generalSettings: [
    { id: 'tally-display', titleKey: 'tool.display.title', render: (body) => appendDisplaySettings(body, body.ownerDocument) },
    { id: 'tally-preview', titleKey: 'tool.preview.appearance', render: renderDisplayPreview },
    { id: 'tally-layout', titleKey: 'tool.layout.title', render: (body) => appendLayoutEditor(body, body.ownerDocument) },
  ],

  // Tally-only pages in the left drawer. Shared pages (keys, broadcast, sound)
  // stay owned by MAIN_UI.
  menuSettings: [
    { id: 'tally-counter', titleKey: 'tool.menu.counter', render: (body) => appendCounterSettings(body, body.ownerDocument) },
    { id: 'tally-checkpoint', titleKey: 'tool.menu.checkpoint', render: (body) => appendCheckpointSettings(body, body.ownerDocument) },
    { id: 'tally-timer', titleKey: 'tool.menu.timer', render: (body) => appendTimerSettings(body, body.ownerDocument) },
    { id: 'tally-presets', titleKey: 'tool.menu.presets', render: (body) => appendPresetScreen(body, body.ownerDocument) },
    { id: 'tally-stats', titleKey: 'tool.menu.stats', render: (body) => appendStatsSettings(body, body.ownerDocument) },
    { id: 'tally-animation', titleKey: 'tool.menu.animation', render: (body) => appendAnimationSettings(body, body.ownerDocument) },
    { id: 'tally-lock', titleKey: 'tool.menu.lock', render: (body) => appendLockSettings(body, body.ownerDocument) },
    { id: 'tally-broadcast', titleKey: 'tool.menu.broadcast', render: (body) => appendBroadcastScreen(body, body.ownerDocument) },
    { id: 'tally-account', titleKey: 'tool.menu.account', render: (body) => appendAccountScreen(body, body.ownerDocument) },
    { id: 'tally-admin', titleKey: 'tool.menu.admin', render: (body) => appendAdminScreen(body, body.ownerDocument) },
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
      'tool.display.title': '表示位置・背景・余白',
      'tool.layout.title': 'レイアウト編集（上級者）',
      'tool.menu.counter': 'カウンター・終了条件',
      'tool.menu.checkpoint': 'チェックポイント',
      'tool.menu.timer': 'タイマー',
      'tool.menu.presets': 'プリセット',
      'tool.menu.stats': '統計・自己ベスト',
      'tool.menu.lock': '操作ロック',
      'tool.menu.broadcast': '配信・リモート',
      'tool.menu.account': 'アカウント・外部連携',
      'tool.menu.admin': '開発者管理',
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
      'tool.display.title': 'Position, background and spacing',
      'tool.layout.title': 'Layout editor (advanced)',
      'tool.menu.counter': 'Counter and end conditions',
      'tool.menu.checkpoint': 'Checkpoints',
      'tool.menu.timer': 'Timer',
      'tool.menu.presets': 'Presets',
      'tool.menu.stats': 'Statistics and bests',
      'tool.menu.lock': 'Operation lock',
      'tool.menu.broadcast': 'Broadcast and remote',
      'tool.menu.account': 'Account and integrations',
      'tool.menu.admin': 'Developer admin',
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
      'tool.display.title': '위치·배경·여백',
      'tool.layout.title': '레이아웃 편집 (고급)',
      'tool.menu.counter': '카운터·종료 조건',
      'tool.menu.checkpoint': '체크포인트',
      'tool.menu.timer': '타이머',
      'tool.menu.presets': '프리셋',
      'tool.menu.stats': '통계·자기 최고',
      'tool.menu.lock': '조작 잠금',
      'tool.menu.broadcast': '방송·리모트',
      'tool.menu.account': '계정·외부 연동',
      'tool.menu.admin': '개발자 관리',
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
      'tool.display.title': '位置、背景与间距',
      'tool.layout.title': '布局编辑（高级）',
      'tool.menu.counter': '计数器与结束条件',
      'tool.menu.checkpoint': '检查点',
      'tool.menu.timer': '计时器',
      'tool.menu.presets': '预设',
      'tool.menu.stats': '统计与最佳记录',
      'tool.menu.lock': '操作锁定',
      'tool.menu.broadcast': '直播与远程',
      'tool.menu.account': '账户与外部联动',
      'tool.menu.admin': '开发者管理',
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
      'tool.display.title': 'Posición, fondo y espaciado',
      'tool.layout.title': 'Editor de diseño (avanzado)',
      'tool.menu.counter': 'Contador y fin',
      'tool.menu.checkpoint': 'Hitos',
      'tool.menu.timer': 'Temporizador',
      'tool.menu.presets': 'Preajustes',
      'tool.menu.stats': 'Estadísticas y récords',
      'tool.menu.lock': 'Bloqueo de operaciones',
      'tool.menu.broadcast': 'Emisión y remoto',
      'tool.menu.account': 'Cuenta e integraciones',
      'tool.menu.admin': 'Administración',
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
