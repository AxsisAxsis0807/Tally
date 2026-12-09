// Language registry + dictionary lookup for the shared UI.
export const LANGUAGES = [
  { code: 'ja', label: '日本語', short: 'JA' },
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'ko', label: '한국어', short: 'KO' },
  { code: 'zh', label: '中文（简体）', short: 'ZH' },
  { code: 'es', label: 'Español', short: 'ES' },
];

export const DEFAULT_LANGUAGE = 'en';

// navigator.language -> supported code. Only Simplified Chinese is offered;
// other Chinese variants fall back to English.
export function detectLanguage(navLang) {
  const raw = String(navLang || '').toLowerCase();
  if (raw.startsWith('ja')) return 'ja';
  if (raw.startsWith('ko')) return 'ko';
  if (raw.startsWith('es')) return 'es';
  if (raw === 'zh' || /^zh-(hans|cn|sg|my)\b/.test(raw)) return 'zh';
  if (raw.startsWith('zh')) return 'en';
  return DEFAULT_LANGUAGE;
}

export function isSupportedLanguage(code) {
  return LANGUAGES.some((entry) => entry.code === code);
}

export function createI18n({ lang, dicts, strings }) {
  const merged = {};
  for (const language of LANGUAGES) {
    merged[language.code] = { ...(dicts[language.code] || {}) };
  }
  for (const [code, extra] of Object.entries(strings || {})) {
    if (!merged[code]) continue;
    merged[code] = { ...merged[code], ...extra };
  }

  let current = isSupportedLanguage(lang) ? lang : DEFAULT_LANGUAGE;

  function t(key, vars) {
    if (!key) return '';
    const dict = merged[current] || {};
    let text = dict[key];
    if (text === undefined) text = merged[DEFAULT_LANGUAGE]?.[key];
    if (text === undefined) text = key;
    if (vars) {
      text = String(text).replace(/\{(\w+)\}/g, (match, name) =>
        Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match,
      );
    }
    return text;
  }

  return {
    get lang() {
      return current;
    },
    get available() {
      return LANGUAGES;
    },
    setLang(code) {
      if (!isSupportedLanguage(code)) return current;
      current = code;
      return current;
    },
    t,
    has(key) {
      return merged[current]?.[key] !== undefined || merged[DEFAULT_LANGUAGE]?.[key] !== undefined;
    },
    dictFor(code) {
      return merged[code] || {};
    },
  };
}
