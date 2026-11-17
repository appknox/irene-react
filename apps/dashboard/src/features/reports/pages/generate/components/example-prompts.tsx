import { useState } from 'react';

import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';

import { EXAMPLE_PROMPTS, PROMPT_CATEGORIES, type PromptCategory } from '../prompts';

interface ExamplePromptsProps {
  disabled: boolean;
  onPaste: (prompt: string) => void;
  onGenerate: (prompt: string) => void;
}

/**
 * Example questions by category. Clicking one pastes it into the question box
 * to start from; "Generate now", shown on hover or focus, asks for it at once.
 *
 * @param props.disabled - Whether a report is being generated.
 * @param props.onPaste - Puts a prompt in the question box.
 * @param props.onGenerate - Asks for a prompt's report straight away.
 */
export function ExamplePrompts({ disabled, onPaste, onGenerate }: Readonly<ExamplePromptsProps>) {
  const [category, setCategory] = useState<PromptCategory>(PROMPT_CATEGORIES[0]);

  return (
    <section className="flex flex-col gap-3" data-test-example-prompts>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <AkTypography variant="h5" tag="h2" fontWeight="medium" color="textPrimary" className="leading-5.5">
            {akMT('reportModule.notSureWhatToWrite')}
          </AkTypography>

          <AkTypography color="textSecondary" className="leading-5">
            {akMT('reportModule.generate.examplesHint')}
          </AkTypography>
        </div>

        <div className="flex items-center gap-2">
          <AkTypography color="textSecondary">{akMT('reportModule.category')}</AkTypography>

          <AkSelect
            value={category}
            onValueChange={(value) =>
              setCategory(PROMPT_CATEGORIES.find((c) => c === value) ?? PROMPT_CATEGORIES[0])
            }
          >
            <AkSelectTrigger
              aria-label={akMT('reportModule.category')}
              caretIcon="material-symbols:keyboard-arrow-down"
              className="
                h-9 w-50 border-neutral-300 bg-background pr-2 pl-3
                data-[size=default]:h-9
              "
            >
              <AkSelectValue />
            </AkSelectTrigger>

            <AkSelectContent position="popper" align="end" className="w-55 shadow-lg">
              {PROMPT_CATEGORIES.map((option) => (
                <AkSelectItem
                  key={option}
                  value={option}
                  className="
                    h-8.5 px-2.5
                    hover:bg-neutral-100!
                    focus:bg-transparent
                    focus-visible:bg-neutral-100
                    data-[state=checked]:font-semibold data-[state=checked]:text-primary!
                    [&_svg]:text-primary!
                  "
                >
                  {akMT(`reportModule.examples.${option}.label`)}
                </AkSelectItem>
              ))}
            </AkSelectContent>
          </AkSelect>
        </div>
      </div>

      <ul
        className="
          flex flex-col divide-y divide-border rounded-sm border border-border bg-background
        "
      >
        {EXAMPLE_PROMPTS[category].map((id) => {
          const prompt = akMT(id);

          return (
            <li key={id} className="
              group flex min-h-12 items-center gap-2 px-4
              focus-within:bg-neutral-100
              hover:bg-neutral-100
            ">
              <button
                type="button"
                disabled={disabled}
                title={akMT('reportModule.generate.pastePrompt')}
                className="
                  flex min-w-0 flex-1 items-center gap-3 py-2.5 text-left
                  disabled:opacity-60
                "
                onClick={() => onPaste(prompt)}
                data-test-example-prompt
              >
                <AkIcon name="material-symbols:auto-awesome-outline" className="size-5 shrink-0 text-info" />

                <AkTypography tag="span" color="textPrimary" className="leading-5">
                  {prompt}
                </AkTypography>
              </button>

              <AkButton
                variant="outlined"
                size="sm"
                disabled={disabled}
                aria-label={akMT('reportModule.generate.generateFor', { prompt })}
                className="opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"
                leftIcon={<AkIcon name="material-symbols:play-arrow" />}
                onClick={() => onGenerate(prompt)}
              >
                {akMT('reportModule.generate.generateNow')}
              </AkButton>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
