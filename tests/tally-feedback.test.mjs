import test from 'node:test';
import assert from 'node:assert/strict';
import { FEEDBACK_TYPES, FEEDBACK_SCOPES, FEEDBACK_STATUSES, emptyFeedbackSummary, formatAverage, filterAdminRows } from '../TOOL_UI/feedback-model.js';
import { label } from '../TOOL_UI/preview-i18n.js';

test('feedback starts empty with no invented reviews', () => {
 const s = emptyFeedbackSummary();
 assert.equal(s.count, 0);
 assert.deepEqual(s.reviews, []);
 assert.equal(formatAverage(s), '--');
 assert.equal(formatAverage(null), '--');
 assert.equal(formatAverage({ count: 3, average: 4.26 }), '4.3');
 assert.equal(FEEDBACK_TYPES.length, 4);
 assert.equal(FEEDBACK_STATUSES.length, 5);
 assert.equal(FEEDBACK_SCOPES.length, 2);
});

test('admin filters match tool, type and status safely', () => {
 const rows = [
  { tool: 'tally', type: 'bug', status: 'new' },
  { tool: 'tally', type: 'impression', status: 'done' },
  { tool: 'other', type: 'bug', status: 'new' }
 ];
 assert.equal(filterAdminRows(rows, { tool: 'all', type: 'all', status: 'all' }).length, 3);
 assert.equal(filterAdminRows(rows, { tool: 'tally', type: 'all', status: 'all' }).length, 2);
 assert.equal(filterAdminRows(rows, { tool: 'all', type: 'bug', status: 'all' }).length, 2);
 assert.equal(filterAdminRows(rows, { tool: 'tally', type: 'bug', status: 'new' }).length, 1);
 assert.deepEqual(filterAdminRows(null, {}), []);
 assert.equal(filterAdminRows(rows, { tool: '__proto__' }).length, 0);
});

test('all account, feedback and admin labels exist in five languages', () => {
 for (const lang of ['ja','en','ko','zh','es']) {
  for (const key of ['ac_account','ac_google','ac_email','ac_login','ac_guest','ac_sync','ac_links','ac_url','ac_copy','ac_ads','ac_adTop','ac_adBottom','ac_feedback','ac_rating','ac_reviews0','ac_emptyReviews','ac_type','ac_body','ac_anonymous','ac_scope','ac_attach','ac_confirm','ac_submit','ac_phase3','admin_list','admin_tool','admin_type','admin_status','admin_all','admin_count','admin_empty','admin_refresh']) assert.notEqual(label(lang, key), key);
  for (const type of FEEDBACK_TYPES) assert.notEqual(label(lang, 'fb_' + type), 'fb_' + type);
  for (const status of FEEDBACK_STATUSES) assert.notEqual(label(lang, 'sts_' + status), 'sts_' + status);
 }
});
