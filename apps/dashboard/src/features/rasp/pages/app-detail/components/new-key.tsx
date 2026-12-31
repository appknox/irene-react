import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { RaspService } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';
import { AkButton } from '@irene/ui/ak-button';
import { AkCodeBlock } from '@irene/ui/ak-code-block';
import { AkDrawerBody, AkDrawerFooter } from '@irene/ui/ak-drawer';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';

import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { SidePanel } from '@/features/rasp/pages/integrations/components/side-panel';
import { TextField } from '@/features/rasp/pages/integrations/components/text-field';
import { raspAppsKeys } from '@/features/rasp/queries/apps';
import { raspRefusalText } from '@/features/rasp/utils/refusal';
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard';

/** The longest name rasp-api takes. */
const NAME_MAX_LENGTH = 40;

/**
 * The field that names a new API key and makes it. The key is then shown once,
 * in a panel that only its button closes.
 *
 * @param props.appId - The app the key builds.
 */
export function NewKey({ appId }: Readonly<{ appId: string }>) {
  const organizationId = useRaspOrganizationId();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [error, setError] = useState<string>();

  const { copy } = useCopyToClipboard({
    successMessage: akMT('rasp.apps.settings.keys.copied'),
  });

  const create = useMutation({
    mutationFn: (wanted: string) => RaspService.createAppKey(organizationId, appId, wanted),
    gcTime: 0,
    onSuccess: ({ key }) => {
      akNotify.success(akMT('rasp.apps.settings.keys.created', { name: key.name }));
      setName('');

      return queryClient.invalidateQueries({
        queryKey: raspAppsKeys.appKeys(organizationId, appId),
      });
    },
    onError: (refusal) => setError(raspRefusalText(refusal)),
  });

  return (
    <>
      <form
        className="flex flex-wrap items-start gap-3 border-t border-border p-4"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();

          const wanted = name.trim();

          if (wanted) {
            create.mutate(wanted);
          } else {
            setError(akMT('rasp.apps.settings.keys.nameNeeded'));
          }
        }}
      >
        <div className="w-80 max-w-full">
          <TextField
            label={akMT('rasp.apps.settings.keys.nameLabel')}
            value={name}
            maxLength={NAME_MAX_LENGTH}
            error={error}
            onChange={(next) => {
              setName(next);
              setError(undefined);
            }}
          />
        </div>

        <AkButton type="submit" variant="outlined" loading={create.isPending} className="mt-6">
          {akMT('rasp.apps.settings.keys.create')}
        </AkButton>
      </form>

      <SidePanel
        isOpen={create.isSuccess}
        title={akMT('rasp.apps.settings.keys.copyTitle')}
        isKept
        onClose={create.reset}
      >
        <AkDrawerBody className="flex flex-col gap-4">
          <AkAlert variant="warning">
            <AkAlertDescription>{akMT('rasp.apps.settings.keys.copyNow')}</AkAlertDescription>
          </AkAlert>

          <AkCodeBlock
            code={create.data?.secret ?? ''}
            copyLabel={akMT('rasp.apps.settings.keys.copy')}
            onCopy={(text) => void copy(text)}
          />

          <AkTypography variant="body2" color="textSecondary">
            {akMT('rasp.apps.settings.keys.copyHint')}
          </AkTypography>
        </AkDrawerBody>

        <AkDrawerFooter>
          <AkButton onClick={create.reset}>{akMT('rasp.apps.settings.keys.done')}</AkButton>
        </AkDrawerFooter>
      </SidePanel>
    </>
  );
}
