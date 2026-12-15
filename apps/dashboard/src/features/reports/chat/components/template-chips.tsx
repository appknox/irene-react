import { Link } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';

import { AiMark } from '@/features/reports/chat/components/ai-mark';
import { FEATURED_TEMPLATES } from '@/features/reports/pages/templates/templates';

/** How long the other templates take to fade before the picked one is asked, so the choice reads as taken. */
const PICK_DELAY_MS = 340;

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

interface TemplateChipsProps {
  /** Asks a template's question. */
  onSend: (prompt: string) => void;
}

/**
 * The predefined templates under the question box of the empty chat, as chips.
 * Picking one fades the others out and then asks its question; under reduced
 * motion it asks at once. Browse all opens the page of every template.
 *
 * @param props.onSend - Asks a template's question.
 */
export function TemplateChips({ onSend }: Readonly<TemplateChipsProps>) {
  const [picked, setPicked] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const pick = (id: string, prompt: string) => {
    if (picked) {
      return;
    }

    if (prefersReducedMotion()) {
      onSend(prompt);

      return;
    }

    setPicked(id);
    timer.current = window.setTimeout(() => onSend(prompt), PICK_DELAY_MS);
  };

  return (
    <div className="flex flex-col items-center px-5 text-center sm:px-8" data-test-template-chips>
      <p className="m-0 mt-6.5 text-base leading-5 text-neutral-600">
        {akMT('reportModule.chat.empty.templatesIntro')}
      </p>

      <div
        role="group"
        aria-label={akMT('reportModule.chat.empty.templatesLabel')}
        className="mt-2.5 flex max-w-180 flex-wrap justify-center gap-2.5"
      >
        {FEATURED_TEMPLATES.map((template) => (
          <button
            key={template.id}
            type="button"
            className="
              inline-flex h-9.5 cursor-pointer items-center gap-2 rounded-full border
              border-neutral-300 bg-background pr-4 pl-3 text-base text-foreground
              hover:border-neutral-400 hover:bg-neutral-100
              focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none
            "
            style={{
              opacity: picked && picked !== template.id ? 0 : 1,
              transition:
                'opacity 180ms ease, border-color 150ms ease, background-color 150ms ease',
            }}
            onClick={() => pick(template.id, template.prompt)}
            data-test-template-chip
          >
            <AiMark size={15} />

            {akMT(template.name)}
          </button>
        ))}

        <Link
          to="/dashboard/reports/templates"
          className="
            inline-flex h-9.5 items-center gap-2 rounded-full border border-primary bg-background
            px-4 text-base font-semibold text-primary no-underline
            hover:bg-primary/20
            focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none
          "
          style={{
            opacity: picked ? 0 : 1,
            transition: 'opacity 180ms ease, background-color 150ms ease',
          }}
          data-test-browse-templates
        >
          {akMT('reportModule.chat.empty.browseAll')}

          <AkIcon name="lucide:arrow-right" className="size-3.75" />
        </Link>
      </div>
    </div>
  );
}
