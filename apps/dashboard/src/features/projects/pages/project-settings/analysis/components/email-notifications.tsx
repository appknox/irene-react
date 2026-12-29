import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { ProfileService, type ApiVaNotifEmail } from '@irene/api/services/profile';
import { getApiErrorMessage } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkChip } from '@irene/ui/ak-chip';
import { AkInput } from '@irene/ui/ak-input';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';

import { vaNotifEmailsOptions } from '@/features/projects/queries/project-settings';

// How many addresses are read in one go, which is more than a project is ever given.
const EMAIL_PAGE_SIZE = 100;

/*
  The shape a browser's own `type="email"` accepts: one `@`, no spaces, and a
  dot in the domain. The server has the last word, so this only keeps an
  obvious mistake from becoming a request.
*/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;

interface EmailNotificationsProps {
  profileId: number | string;
}

/**
 * The addresses told when a scan of this project finishes.
 *
 * An address already on the list is refused here rather than at the server,
 * which answers a duplicate with a message the reader cannot act on.
 *
 * @param props.profileId - The project's active profile, which the addresses are stored against.
 */
export function EmailNotifications({ profileId }: Readonly<EmailNotificationsProps>) {
  const [typedEmail, setTypedEmail] = useState('');

  const {
    data: emailPage,
    isError,
    refetch: reloadEmails,
  } = useQuery(vaNotifEmailsOptions(profileId, { limit: EMAIL_PAGE_SIZE }));

  const emails = emailPage?.items ?? [];

  const addEmail = useMutation({
    mutationFn: (email: string) => ProfileService.addVaNotifEmail(profileId, email),

    onSuccess: async (_saved, email) => {
      setTypedEmail('');
      await reloadEmails();
      akNotify.success(`${email} ${akMT('addedSuccessfully')}`);
    },

    onError: (error, email) => akNotify.error(getApiErrorMessage(error) ?? email),
  });

  const removeEmail = useMutation({
    mutationFn: (email: ApiVaNotifEmail) => ProfileService.deleteVaNotifEmail(profileId, email.id),

    onSuccess: async () => {
      await reloadEmails();
      akNotify.success(akMT('emailDeleted'));
    },

    onError: (error) =>
      akNotify.error(getApiErrorMessage(error) ?? akMT('problemWhileDeletingEmail')),
  });

  // A list that cannot be read is reported, because an empty list would read as none set.
  useEffect(() => {
    if (isError) {
      akNotify.error(akMT('problemWhileFetchingEmails'));
    }
  }, [isError]);

  // Adds the typed address once it looks like an address and is not already on the list.
  const addTypedEmail = () => {
    const email = typedEmail.trim().toLowerCase();

    if (!EMAIL_PATTERN.test(email)) {
      akNotify.error(akMT('invalidEmailAddress'));

      return;
    }

    const isAlreadyAdded = emails.some((existing) => existing.email.toLowerCase() === email);

    if (isAlreadyAdded) {
      akNotify.error(akMT('emailAlreadyAdded'));
    } else {
      addEmail.mutate(email);
    }
  };

  return (
    <div className="flex w-9/12 flex-col" data-test-email-notifications>
      <AkTypography tag="h3" variant="h5" gutterBottom>
        {akMT('emailNotifications')}
      </AkTypography>

      <AkTypography variant="body2" color="textSecondary">
        {akMT('emailNotificationsDescription')}
      </AkTypography>

      <div className="mt-3.5 flex max-w-100 items-end gap-3.5">
        <AkInput
          type="email"
          value={typedEmail}
          placeholder="example@mail.com"
          aria-label={akMT('emailNotifications')}
          wrapperClassName="w-8/12"
          onChange={(event) => setTypedEmail(event.target.value)}
          data-test-email-notifications-input
        />

        <AkButton
          disabled={typedEmail.trim() === ''}
          loading={addEmail.isPending}
          onClick={addTypedEmail}
          data-test-email-notifications-save
        >
          {akMT('addEmail')}
        </AkButton>
      </div>

      <div className="mt-3.5 flex flex-wrap gap-2.5">
        {emails.map((email) => (
          <AkChip
            key={email.id}
            variant="outlined"
            label={email.email}
            onDelete={() => removeEmail.mutate(email)}
            data-test-email-notifications-chip={email.email}
          />
        ))}
      </div>
    </div>
  );
}
