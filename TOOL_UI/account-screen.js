import { el, row, noteText, checkboxRow, textInput, selectInput, sampleButton, group } from './ui-kit.js';
import { label } from './preview-i18n.js';
import { FEEDBACK_TYPES, FEEDBACK_SCOPES } from './feedback-model.js';

function badge(doc, text, tone) {
 const b = el(doc, 'span', text);
 b.style.cssText = 'display:inline-block;font-size:.72rem;padding:1px 7px;border-radius:999px;border:1px solid var(--mui-border);color:var(--mui-text-muted);margin-inline-start:6px;white-space:nowrap';
 if (tone === 'accent') { b.style.borderColor = 'var(--mui-accent)'; b.style.color = 'var(--mui-accent)'; }
 return b;
}
function adSlot(doc, caption, key) {
 const slot = el(doc, 'div');
 slot.style.cssText = 'display:grid;place-items:center;min-height:70px;max-width:100%;margin:14px 0;padding:10px;overflow:hidden;border:1px dashed var(--mui-border);border-radius:10px;color:var(--mui-text-muted);font-size:.8rem;text-align:center';
 slot.dataset.ad = key;
 slot.append(el(doc, 'span', caption + ' · ' + label(doc.documentElement.lang, 'ac_adSample')));
 return slot;
}

export function appendAccountScreen(parent, doc) {
 const t = (key) => label(doc.documentElement.lang, key);
 parent.append(noteText(doc, t('ac_note')));

 const account = group(doc, t('ac_account'), true);
 const google = sampleButton(doc, t('ac_google'));
 google.disabled = true;
 const rowGoogle = row(doc, t('ac_account'));
 rowGoogle.append(google, badge(doc, t('ac_unconnected')));
 account.append(rowGoogle);
 const emailRow = row(doc, t('ac_email'), t('ac_emailHint'));
 const email = textInput(doc, t('ac_email'), '', () => {}, 120);
 email.type = 'email';
 email.disabled = true;
 emailRow.append(email, sampleButton(doc, t('ac_login')));
 account.append(emailRow);
 account.append(noteText(doc, t('ac_guest')));
 const sync = el(doc, 'div');
 sync.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:10px 0';
 sync.append(el(doc, 'span', t('ac_sync')), badge(doc, t('ac_unconnected')));
 const logout = sampleButton(doc, t('ac_logout'));
 logout.disabled = true;
 sync.append(logout);
 account.append(sync);
 parent.append(account);

 const links = group(doc, t('ac_links'));
 const urlRow = row(doc, t('ac_url'), t('ac_urlHint'));
 const url = textInput(doc, t('ac_url'), '', () => {}, 200);
 url.readOnly = true;
 url.value = '';
 url.placeholder = t('ac_urlEmpty');
 urlRow.append(url, sampleButton(doc, t('ac_copy')));
 links.append(urlRow);
 links.append(noteText(doc, t('ac_remoteHint')));
 parent.append(links);

 const ads = group(doc, t('ac_ads'));
 ads.append(adSlot(doc, t('ac_adTop'), 'top'));
 ads.append(adSlot(doc, t('ac_adBottom'), 'bottom'));
 ads.append(noteText(doc, t('ac_adsNote')));
 parent.append(ads);

 const feedback = group(doc, t('ac_feedback'), true);
 const summary = el(doc, 'div');
 summary.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:6px 0';
 const stars = el(doc, 'div');
 stars.setAttribute('role', 'group');
 stars.setAttribute('aria-label', t('ac_rating'));
 for (let value = 1; value <= 5; value += 1) {
  const star = sampleButton(doc, '☆');
  star.setAttribute('aria-label', t('ac_rating') + ' ' + value);
  star.setAttribute('aria-pressed', 'false');
  star.addEventListener('click', () => {
   for (const other of stars.children) { other.textContent = '☆'; other.setAttribute('aria-pressed', 'false'); }
   star.textContent = '★';
   star.setAttribute('aria-pressed', 'true');
  });
  stars.append(star);
 }
 summary.append(stars, el(doc, 'span', t('ac_reviews0')));
 feedback.append(summary);
 feedback.append(noteText(doc, t('ac_feedbackNote')));

 const typeRow = row(doc, t('ac_type'));
 typeRow.append(selectInput(doc, t('ac_type'), FEEDBACK_TYPES.map((value) => ({ value, label: t('fb_' + value) })), FEEDBACK_TYPES[0], () => {}));
 feedback.append(typeRow);
 const bodyRow = row(doc, t('ac_body'));
 const body = el(doc, 'textarea');
 body.rows = 3;
 body.maxLength = 1000;
 body.setAttribute('aria-label', t('ac_body'));
 body.style.cssText = 'width:100%;min-width:0;box-sizing:border-box;font:inherit;resize:vertical';
 bodyRow.append(body);
 feedback.append(bodyRow);
 feedback.append(checkboxRow(doc, t('ac_anonymous'), false, () => {}));
 const scopeRow = row(doc, t('ac_scope'));
 scopeRow.append(selectInput(doc, t('ac_scope'), FEEDBACK_SCOPES.map((value) => ({ value, label: t('ac_scope' + value.charAt(0).toUpperCase() + value.slice(1)) })), FEEDBACK_SCOPES[0], () => {}));
 feedback.append(scopeRow);
 const attach = sampleButton(doc, t('ac_attach'));
 attach.disabled = true;
 feedback.append(attach);
 feedback.append(checkboxRow(doc, t('ac_confirm'), false, () => {}));
 const submit = sampleButton(doc, t('ac_submit'));
 submit.disabled = true;
 feedback.append(submit);
 feedback.append(noteText(doc, t('ac_phase3')));
 parent.append(feedback);
}
