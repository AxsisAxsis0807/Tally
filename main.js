// Host entry: composes TOOL_CONFIG (Tally) with the shared MAIN_UI.
// The dependency direction is host -> MAIN_UI only.
import { createMainUI } from './MAIN_UI/index.js';
import { TOOL_CONFIG } from './TOOL_CONFIG/index.js';

const ui = createMainUI(TOOL_CONFIG);
ui.mount(document.getElementById('app'));

document.title = TOOL_CONFIG.tool.name;

if (import.meta && import.meta.hot) {
  import.meta.hot.dispose(() => ui.destroy());
}
