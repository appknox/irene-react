import { useEffect, useState } from 'react';

const _prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * A line that types itself out behind a blinking caret, two characters every
 * 28ms; under reduced motion it is there at once.
 *
 * @param props.text - The line.
 */
export function TypedLine({ text }: Readonly<{ text: string }>) {
  const [shown, setShown] = useState(() => (_prefersReducedMotion() ? text.length : 0));

  /* Each line is keyed by its text, so it types once, from its first render. */
  useEffect(() => {
    if (_prefersReducedMotion()) {
      return;
    }

    let count = 0;

    const timer = window.setInterval(() => {
      count += 2;
      setShown(Math.min(count, text.length));

      if (count >= text.length) {
        window.clearInterval(timer);
      }
    }, 28);

    return () => window.clearInterval(timer);
  }, [text]);

  return (
    <span>
      {text.slice(0, shown)}

      {shown < text.length && (
        <span
          aria-hidden
          className="
            ml-0.5 inline-block h-[1em] w-0.5 animate-ai-caret bg-primary align-[-2px]
            motion-reduce:animate-none
          "
        />
      )}
    </span>
  );
}
