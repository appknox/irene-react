import { useState, type FormEvent } from 'react';

import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';
import { AkButton } from '@irene/ui/ak-button';
import { AkInput } from '@irene/ui/ak-input';
import { AkLabel } from '@irene/ui/ak-label';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspMessageEntryRequest } from '@irene/api/services/rasp';

import { RaspPanel, RaspPanelBody } from '@/features/rasp/components/rasp-panel';

import {
  isRaspMessageValid,
  RASP_MESSAGE_KEY,
  RASP_MESSAGE_KEY_MAX_LENGTH,
  RASP_MESSAGE_LANGUAGES,
} from '../utils';

/** Props for `RaspMessageForm`. */
interface RaspMessageFormProps {
  isSaving: boolean;
  refusal: string;
  onSave: (entry: ApiRaspMessageEntryRequest, onSaved: () => void) => void;
}

/**
 * Adds or replaces one text of an app's table: a language, a key and the text
 * the customer sees. The key ships with the next wrap.
 *
 * @param props.isSaving - Whether a save is in flight.
 * @param props.refusal - Why the last save was refused, empty when it was not.
 * @param props.onSave - Saves the entry, then calls back so the form clears.
 */
export function RaspMessageForm({ isSaving, refusal, onSave }: Readonly<RaspMessageFormProps>) {
  const [language, setLanguage] = useState<string>(RASP_MESSAGE_LANGUAGES[0]);
  const [key, setKey] = useState('');
  const [text, setText] = useState('');

  const isKeyInvalid = key !== '' && !RASP_MESSAGE_KEY.test(key);

  const submit = (event: FormEvent) => {
    event.preventDefault();

    onSave({ language, key, text }, () => {
      setKey('');
      setText('');
    });
  };

  return (
    <RaspPanel title={akMT('rasp.policy.messages.add.title')}>
      <RaspPanelBody>
        <form
          className="flex flex-wrap items-start gap-4"
          onSubmit={submit}
          data-test-rasp-message-form
        >
          <div className="flex w-40 flex-col gap-1">
            <AkLabel id="rasp-message-language-label" size="small">
              {akMT('rasp.policy.messages.add.language')}
            </AkLabel>

            <AkSelect value={language} onValueChange={setLanguage}>
              <AkSelectTrigger aria-labelledby="rasp-message-language-label" className="h-9 w-full">
                <AkSelectValue />
              </AkSelectTrigger>

              <AkSelectContent position="popper">
                {RASP_MESSAGE_LANGUAGES.map((option) => (
                  <AkSelectItem key={option} value={option}>
                    {option}
                  </AkSelectItem>
                ))}
              </AkSelectContent>
            </AkSelect>
          </div>

          <div className="flex w-60 flex-col gap-1">
            <AkLabel htmlFor="rasp-message-key" size="small">
              {akMT('rasp.policy.messages.add.key')}
            </AkLabel>

            <AkInput
              id="rasp-message-key"
              value={key}
              maxLength={RASP_MESSAGE_KEY_MAX_LENGTH}
              placeholder="bank.warn.rooted"
              hasError={isKeyInvalid}
              onChange={(event) => setKey(event.target.value)}
            />
          </div>

          <div className="flex min-w-60 flex-1 flex-col gap-1">
            <AkLabel htmlFor="rasp-message-text" size="small">
              {akMT('rasp.policy.messages.add.text')}
            </AkLabel>

            <AkInput
              id="rasp-message-text"
              value={text}
              placeholder={akMT('rasp.policy.messages.add.text')}
              onChange={(event) => setText(event.target.value)}
            />
          </div>

          <AkButton
            type="submit"
            className="mt-5"
            loading={isSaving}
            disabled={isSaving || !isRaspMessageValid(key, text)}
          >
            {akMT('rasp.policy.messages.add.save')}
          </AkButton>
        </form>

        <AkTypography variant="body2" color={isKeyInvalid ? 'error' : 'textSecondary'}>
          {akMT('rasp.policy.messages.add.rules')}
        </AkTypography>

        {refusal && (
          <AkAlert variant="error" data-test-rasp-message-refused>
            <AkAlertDescription>{refusal}</AkAlertDescription>
          </AkAlert>
        )}
      </RaspPanelBody>
    </RaspPanel>
  );
}
