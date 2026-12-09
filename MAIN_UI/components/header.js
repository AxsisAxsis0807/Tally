// Shared header. Order is fixed: hamburger | logo | name | other tools |
// flexible space | language | theme | gear. No tool name, colour or glyph is
// hard-coded; everything comes from the host configuration.
import { el } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { LANGUAGES } from '../core/i18n.js';

export function createHeader(options) {
  const {
    t, tool, theme, language, toolsHubUrl,
    onOpenMenu, onOpenGeneral, onToggleTheme, onLanguageChange, onUnavailable,
  } = options;

  const doc = document;
  let closeLangMenu = () => {};
  let onDocumentPointerDown = null;

  const menuButton = el('button', {
    class: 'mui-icon-btn mui-header__menu',
    type: 'button',
    attrs: { 'aria-label': t('header.openMenu'), title: t('header.openMenu'), 'aria-haspopup': 'dialog' },
  }, icon('menu'));
  menuButton.addEventListener('click', (ev) => onOpenMenu(ev.currentTarget));

  const logo = el('span', { class: 'mui-logo', text: tool.logoText || '#', attrs: { 'aria-hidden': 'true' } });
  // The full name is always rendered. A long name truncates with an ellipsis
  // (title keeps the whole text) so the header actions never leave the screen.
  const name = el('span', { class: 'mui-tool-name', text: tool.name, attrs: { title: tool.name } });

  // Never abbreviated: small screens shrink spacing and the tool name instead.
  const toolsLabel = el('span', { class: 'mui-tools-link__label', text: t('header.otherTools') });

  let toolsLink;
  if (toolsHubUrl) {
    toolsLink = el('a', {
      class: 'mui-tools-link',
      href: toolsHubUrl,
      target: '_blank',
      rel: 'noopener noreferrer',
      attrs: { title: `${t('header.otherTools')} — ${t('tools.openHint')}` },
    }, toolsLabel);
  } else {
    toolsLink = el('button', {
      class: 'mui-tools-link is-unavailable',
      type: 'button',
      attrs: { 'aria-disabled': 'true', title: t('header.toolsNotPublished') },
    }, toolsLabel);
    toolsLink.addEventListener('click', () => onUnavailable(t('header.toolsNotPublished')));
  }

  const currentLanguage = LANGUAGES.find((entry) => entry.code === language) || LANGUAGES[1];
  const langButton = el('button', {
    class: 'mui-icon-btn mui-lang-btn',
    type: 'button',
    text: currentLanguage.short,
    attrs: {
      'aria-haspopup': 'listbox',
      'aria-expanded': 'false',
      'aria-label': `${t('header.language')}: ${currentLanguage.label}`,
      title: t('header.language'),
    },
  });

  const langMenu = el('div', {
    class: 'mui-lang-menu',
    attrs: { role: 'listbox', 'aria-label': t('header.language') },
  });
  langMenu.hidden = true;

  const optionButtons = LANGUAGES.map((entry) => {
    const button = el('button', {
      class: 'mui-lang-option',
      type: 'button',
      attrs: { role: 'option', 'aria-selected': entry.code === language ? 'true' : 'false' },
    }, [
      el('span', { class: 'mui-lang-option__label', text: entry.label }),
      el('span', { class: 'mui-lang-option__code', text: entry.short }),
    ]);
    button.dataset.muiFocus = `language:${entry.code}`;
    button.addEventListener('click', () => {
      closeLangMenu();
      langButton.focus();
      onLanguageChange(entry.code);
    });
    return button;
  });
  langMenu.append(...optionButtons);

  function openLangMenu() {
    if (!langMenu.hidden) return;
    langMenu.hidden = false;
    langButton.setAttribute('aria-expanded', 'true');
    onDocumentPointerDown = (ev) => {
      if (!langWrap.contains(ev.target)) closeLangMenu();
    };
    doc.addEventListener('pointerdown', onDocumentPointerDown, true);
    const selected = optionButtons.find((node) => node.getAttribute('aria-selected') === 'true');
    (selected || optionButtons[0]).focus();
  }

  closeLangMenu = (returnFocus = false) => {
    langMenu.hidden = true;
    langButton.setAttribute('aria-expanded', 'false');
    if (onDocumentPointerDown) {
      doc.removeEventListener('pointerdown', onDocumentPointerDown, true);
      onDocumentPointerDown = null;
    }
    if (returnFocus) langButton.focus();
  };

  langButton.addEventListener('click', () => {
    if (langMenu.hidden) openLangMenu();
    else closeLangMenu();
  });

  langButton.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowDown' || ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault();
      openLangMenu();
    }
  });

  langMenu.addEventListener('keydown', (ev) => {
    const index = optionButtons.indexOf(doc.activeElement);
    if (ev.key === 'Escape') {
      ev.preventDefault();
      closeLangMenu(true);
      return;
    }
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      ev.preventDefault();
      const delta = ev.key === 'ArrowDown' ? 1 : -1;
      const next = optionButtons[(index + delta + optionButtons.length) % optionButtons.length];
      next.focus();
      return;
    }
    if (ev.key === 'Home' || ev.key === 'End') {
      ev.preventDefault();
      optionButtons[ev.key === 'Home' ? 0 : optionButtons.length - 1].focus();
    }
  });

  const langWrap = el('div', { class: 'mui-lang-wrap' }, [langButton, langMenu]);

  const themeButton = el('button', {
    class: 'mui-icon-btn',
    type: 'button',
    attrs: {
      'aria-label': theme === 'dark' ? t('header.themeToLight') : t('header.themeToDark'),
      title: theme === 'dark' ? t('header.themeToLight') : t('header.themeToDark'),
      'aria-pressed': theme === 'dark' ? 'true' : 'false',
    },
  }, icon(theme === 'dark' ? 'sun' : 'moon'));
  themeButton.addEventListener('click', () => onToggleTheme());

  const gearButton = el('button', {
    class: 'mui-icon-btn',
    type: 'button',
    attrs: {
      'aria-label': t('header.generalSettings'),
      title: t('header.generalSettings'),
      'aria-haspopup': 'dialog',
    },
  }, icon('gear'));
  gearButton.addEventListener('click', (ev) => onOpenGeneral(ev.currentTarget));

  const header = el('header', { class: 'mui-header' }, [
    menuButton,
    logo,
    name,
    toolsLink,
    el('div', { class: 'mui-header__spacer' }),
    el('div', { class: 'mui-header__actions' }, [langWrap, themeButton, gearButton]),
  ]);

  menuButton.dataset.muiFocus = 'menu';
  toolsLink.dataset.muiFocus = 'tools';
  langButton.dataset.muiFocus = 'language';
  themeButton.dataset.muiFocus = 'theme';
  gearButton.dataset.muiFocus = 'general';
  return {
    element: header,
    destroy() {
      closeLangMenu();
      if (onDocumentPointerDown) {
        doc.removeEventListener('pointerdown', onDocumentPointerDown, true);
        onDocumentPointerDown = null;
      }
      header.remove();
    },
  };
}
