import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';

import { RaspService } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';
import { AkButton } from '@irene/ui/ak-button';
import { AkInput } from '@irene/ui/ak-input';
import { AkLabel } from '@irene/ui/ak-label';
import { AkRadio, AkRadioGroup } from '@irene/ui/ak-radio';
import { AkTypography } from '@irene/ui/ak-typography';

import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspSettingsKeys } from '@/features/rasp/queries/settings';
import { raspRefusalText } from '@/features/rasp/utils/refusal';

import { validateSdkEnrollment, type SdkEnrollmentField } from '../utils';

/** The form's fields, as typed. */
type SdkEnrollmentForm = Record<SdkEnrollmentField, string>;

const EMPTY_FORM: SdkEnrollmentForm = { appId: '', certSha256: '', releaseDigest: '' };

/** Each field's label, placeholder and input limits, in the order the form shows them. */
const FIELDS: { field: SdkEnrollmentField; label: () => string; placeholder: () => string }[] = [
  {
    field: 'appId',
    label: () => akMT('rasp.settings.sdk.appId'),
    placeholder: () => akMT('rasp.settings.sdk.appIdPlaceholder'),
  },
  {
    field: 'certSha256',
    label: () => akMT('rasp.settings.sdk.certSha256'),
    placeholder: () => akMT('rasp.settings.sdk.digestPlaceholder'),
  },
  {
    field: 'releaseDigest',
    label: () => akMT('rasp.settings.sdk.releaseDigest'),
    placeholder: () => akMT('rasp.settings.sdk.digestPlaceholder'),
  },
];

/**
 * One platform of the choice: its button, its name and what it means.
 *
 * @param props.value - The platform.
 * @param props.title - Its name.
 * @param props.description - What choosing it does, or why it cannot be chosen.
 * @param props.disabled - Whether it can be chosen.
 */
function PlatformChoice({
  value,
  title,
  description,
  disabled = false,
}: Readonly<{ value: string; title: string; description: string; disabled?: boolean }>) {
  const id = `rasp-sdk-platform-${value}`;

  return (
    <label
      htmlFor={id}
      className="
        flex flex-[1_1_240px] items-start gap-3 rounded-sm border border-border p-3
        has-data-[state=checked]:border-primary
        has-disabled:cursor-not-allowed
      "
    >
      <AkRadio
        id={id}
        value={value}
        disabled={disabled}
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-note`}
        className="mt-0.5"
      />

      <span className="flex flex-col">
        <AkTypography id={`${id}-title`} tag="span" variant="body2" fontWeight="bold">
          {title}
        </AkTypography>

        <AkTypography id={`${id}-note`} tag="span" variant="body2" color="textSecondary">
          {description}
        </AkTypography>
      </span>
    </label>
  );
}

/**
 * Registers a signed Android release: its application id, its signing
 * certificate's digest and its APK's digest. The release is declared, not
 * verified, and the page says so once it is created. iOS is shown but cannot
 * be chosen, since the enrollment API accepts Android releases only.
 */
export function RaspSdkEnrollForm() {
  const organizationId = useRaspOrganizationId();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<SdkEnrollmentForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<SdkEnrollmentField, string>>>({});

  const enroll = useMutation({
    mutationFn: (body: SdkEnrollmentForm) =>
      RaspService.enrollSdk(organizationId, { ...body, platform: 'android' }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: raspSettingsKeys.sdkEnrollments(organizationId) }),
  });

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const body = {
      appId: form.appId.trim(),
      certSha256: form.certSha256.trim(),
      releaseDigest: form.releaseDigest.trim(),
    };

    const found = validateSdkEnrollment(body);

    setErrors(found);

    if (Object.keys(found).length === 0) {
      enroll.mutate(body);
    }
  };

  return (
    <form noValidate className="flex flex-col gap-4" onSubmit={onSubmit} data-test-rasp-sdk-form>
      <fieldset className="flex flex-col gap-2">
        <AkTypography tag="legend" variant="body2" fontWeight="medium" className="mb-2">
          {akMT('rasp.settings.sdk.platform')}
        </AkTypography>

        <AkRadioGroup value="android" aria-label={akMT('rasp.settings.sdk.platform')}>
          <PlatformChoice
            value="android"
            title={akMT('rasp.settings.sdk.android')}
            description={akMT('rasp.settings.sdk.androidHint')}
          />

          <PlatformChoice
            value="ios"
            title={akMT('rasp.settings.sdk.ios')}
            description={akMT('rasp.settings.sdk.iosUnavailable')}
            disabled
          />
        </AkRadioGroup>
      </fieldset>

      <div className="flex flex-wrap items-start gap-4">
        {FIELDS.map(({ field, label, placeholder }) => (
          <div key={field} className="flex w-80 flex-col gap-1">
            <AkLabel htmlFor={`rasp-sdk-${field}`} size="small">
              {label()}
            </AkLabel>

            <AkInput
              id={`rasp-sdk-${field}`}
              value={form[field]}
              placeholder={placeholder()}
              maxLength={field === 'appId' ? 128 : 64}
              className={field === 'appId' ? undefined : 'font-mono'}
              errorMessage={errors[field]}
              onChange={(event) => setForm({ ...form, [field]: event.target.value })}
            />
          </div>
        ))}

        <AkButton type="submit" className="mt-5.5" loading={enroll.isPending}>
          {akMT('rasp.settings.sdk.register')}
        </AkButton>
      </div>

      {enroll.isSuccess && (
        <AkAlert variant="info" role="status" data-test-rasp-sdk-enrolled>
          <AkAlertDescription>
            {akMT('rasp.settings.sdk.enrolled', {
              ref: enroll.data.integration.enrollmentRef,
            })}
          </AkAlertDescription>
        </AkAlert>
      )}

      {enroll.isError && (
        <AkAlert variant="error" data-test-rasp-sdk-refused>
          <AkAlertDescription>
            {akMT('rasp.settings.sdk.refused', { reason: raspRefusalText(enroll.error) })}
          </AkAlertDescription>
        </AkAlert>
      )}
    </form>
  );
}
