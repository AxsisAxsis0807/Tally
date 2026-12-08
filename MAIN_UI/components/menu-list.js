// Shared drawer menu rows: navigation, unavailable entries with a reason.
import { el } from '../core/dom.js';
import { icon } from '../core/icons.js';

export function menuItem({ id, label, chevron = false, badge, reason, disabled = false, onClick }) {
  const top = el('span', { class: 'mui-menu-item__main' }, [
    el('span', { class: 'mui-menu-item__label', text: label }),
    badge ? el('span', { class: 'mui-menu-item__badge', text: badge }) : null,
    chevron ? el('span', { class: 'mui-menu-item__chevron' }, icon('chevronRight', 16)) : null,
  ]);
  const node = el('button', {
    class: `mui-menu-item${disabled ? ' is-disabled' : ''}`,
    type: 'button',
    attrs: disabled ? { 'aria-disabled': 'true' } : {},
  }, [top]);
  if (id) node.dataset.muiFocusId = id;
  if (reason) node.appendChild(el('span', { class: 'mui-menu-item__reason', text: reason }));
  if (!disabled && typeof onClick === 'function') node.addEventListener('click', onClick);
  return node;
}
