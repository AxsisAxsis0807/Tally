import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const mainUiDir = join(root, 'MAIN_UI');

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

const mainUiFiles = walk(mainUiDir);

test('required MAIN_UI structure exists', () => {
  for (const dir of ['components', 'styles', 'core', 'i18n', 'assets']) {
    assert.equal(existsSync(join(mainUiDir, dir)), true, `MAIN_UI/${dir}`);
  }
  for (const file of ['index.js', 'README.md', 'styles/index.css']) {
    assert.equal(existsSync(join(mainUiDir, file)), true, `MAIN_UI/${file}`);
  }
  for (const dir of ['TOOL_CONFIG', 'TOOL_UI', 'TOOL_CORE', 'tests']) {
    assert.equal(existsSync(join(root, dir)), true, dir);
  }
});

test('MAIN_UI never imports tool-owned folders', () => {
  const forbidden = /from\s+['"][^'"]*(TOOL_CONFIG|TOOL_UI|TOOL_CORE)[^'"]*['"]/;
  for (const file of mainUiFiles.filter((f) => f.endsWith('.js'))) {
    const source = readFileSync(file, 'utf8');
    assert.equal(forbidden.test(source), false, `${relative(root, file)} imports a tool folder`);
  }
});

test('MAIN_UI contains no tool name, tool colour or tool action ids', () => {
  const offenders = [];
  for (const file of mainUiFiles.filter((f) => /\.(js|css)$/.test(f))) {
    const source = readFileSync(file, 'utf8');
    if (/Tally/.test(source)) offenders.push(`${relative(root, file)}: tool name`);
    if (/#FBBF24/i.test(source)) offenders.push(`${relative(root, file)}: tool accent colour`);
    if (/\bincrement\b|\bdecrement\b|toggleOverlay/.test(source)) offenders.push(`${relative(root, file)}: tool action id`);
  }
  assert.deepEqual(offenders, []);
});

test('MAIN_UI does not ship fake counters or placeholder copy', () => {
  const banned = ['ツール固有エリア', '現段階では空白', 'demo button', 'lorem ipsum'];
  for (const file of mainUiFiles.filter((f) => /\.(js|css)$/.test(f))) {
    const source = readFileSync(file, 'utf8');
    for (const phrase of banned) assert.equal(source.includes(phrase), false, `${relative(root, file)}: ${phrase}`);
  }
});

test('every settings page is reachable from the menu hierarchy', () => {
  const source = readFileSync(join(mainUiDir, 'components/menu-drawer.js'), 'utf8');
  for (const id of ['keybinds', 'broadcast', 'sound', 'animation', 'integrations']) {
    assert.match(source, new RegExp(`id: '${id}'`), `missing settings page ${id}`);
  }
  for (const key of ['menu.broadcastMode', 'menu.copyObsUrl', 'menu.remoteWindow', 'menu.settings']) {
    assert.match(source, new RegExp(key.replace(/\./g, '\\.')), `missing menu entry ${key}`);
  }
});
