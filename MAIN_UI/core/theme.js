// Theme resolution + application. Stored choice wins; otherwise OS preference.
export function resolveTheme(stored, win) {
  if (stored === 'light' || stored === 'dark') return stored;
  try {
    const mql = win && win.matchMedia && win.matchMedia('(prefers-color-scheme: dark)');
    return mql && mql.matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function applyTheme(rootElement, theme) {
  if (!rootElement) return;
  rootElement.setAttribute('data-theme', theme);
  rootElement.style.colorScheme = theme;
}
