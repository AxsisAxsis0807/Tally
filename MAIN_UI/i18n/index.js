import ja from './ja.js';
import en from './en.js';
import ko from './ko.js';
import zh from './zh.js';
import es from './es.js';

// Shared UI wording for every tool. Tool-specific wording is supplied by the
// host through config.strings and merged on top of these dictionaries.
export const dictionaries = { ja, en, ko, zh, es };
