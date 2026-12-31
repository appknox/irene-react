import { useQuery } from '@tanstack/react-query';

import { akMT } from '@irene/translations/intl';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspAppsOptions } from '@/features/rasp/queries/common';

import { Choice } from './choice';

/** What the Apps field reads for every app, and for a choice of several it cannot make itself. */
const ALL_APPS = 'all';
const CURRENT_APPS = 'current';

/**
 * The Apps field: every app, or one.
 *
 * @param props.appIds - The apps chosen, empty for every app.
 * @param props.initial - Those chosen at first. Several can be kept, not made.
 * @param props.onChange - Called with the apps chosen.
 */
export function AppsChoice({
  appIds,
  initial,
  onChange,
}: Readonly<{ appIds: string[]; initial: string[]; onChange: (appIds: string[]) => void }>) {
  const apps = useQuery(raspAppsOptions(useRaspOrganizationId()));

  const listed =
    apps.data?.map(({ appId, name }) => ({ value: appId, label: name ?? appId })) ?? [];

  const [chosen] = appIds;

  /* An app the list does not hold, or not yet, is still the one the report covers. */
  const isUnlisted = appIds.length === 1 && !listed.some(({ value }) => value === chosen);

  return (
    <Choice
      label={akMT('rasp.reports.form.apps')}
      value={appIds.length > 1 ? CURRENT_APPS : (chosen ?? ALL_APPS)}
      options={[
        { value: ALL_APPS, label: akMT('rasp.reports.allApps') },
        ...(initial.length > 1
          ? [
              {
                value: CURRENT_APPS,
                label: akMT('rasp.reports.form.currentApps', { count: initial.length }),
              },
            ]
          : []),
        ...(isUnlisted ? [{ value: chosen, label: chosen }] : []),
        ...listed,
      ]}
      onChange={(value) => {
        if (value === CURRENT_APPS) {
          onChange(initial);
        } else {
          onChange(value === ALL_APPS ? [] : [value]);
        }
      }}
    />
  );
}
