// External integrations: connection points are documented, nothing pretends
// to work. No URL is generated, no test send, no fake success state.
import { badge, note, row, sectionHeading } from '../controls.js';

export function renderIntegrations(body, ctx) {
  const { t } = ctx;
  const status = t('status.unconnected');

  body.append(
    sectionHeading(t('settings.integrations')),
    row(t('integrations.obs'), badge(status), { hint: t('integrations.obsHint') }),
    row(t('integrations.remote'), badge(status), { hint: t('integrations.remoteHint') }),
    row(t('integrations.trigger'), badge(status), { hint: t('integrations.triggerHint') }),
    note(t('integrations.notConnected')),
    note(t('integrations.sync')),
    note(t('integrations.noSecrets')),
    note(t('integrations.noCharge')),
  );
}
