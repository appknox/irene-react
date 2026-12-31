import { RaspService } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';

import { answerText } from './utils';

/**
 * Asks Splunk whether it takes a token, before the token is saved.
 *
 * @param organizationId - The organization whose console it is.
 * @param splunk - Splunk's address and the token.
 * @throws An error that says why, when it does not or cannot be asked.
 */
export async function checkSplunk(
  organizationId: string,
  { url, token }: { url: string; token: string }
) {
  const answer = await RaspService.checkSplunk(organizationId, { url, token });

  if (answer.accepted) {
    return;
  }

  throw new Error(
    answer.errorClass === 'token-refused'
      ? akMT('rasp.integrations.form.errors.tokenRefused', { status: answer.statusCode ?? 403 })
      : akMT('rasp.integrations.form.errors.splunkAnswer', { answer: answerText(answer) })
  );
}
