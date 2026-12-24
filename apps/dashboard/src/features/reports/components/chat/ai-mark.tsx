import { useId } from 'react';
import { cn } from '@irene/ui/cn';

interface AiMarkProps {
  /** Width and height in pixels. */
  size: number;
  /** Whether the assistant is working: the mark turns and breathes. */
  live?: boolean;
  className?: string;
}

/**
 * The report assistant's mark: a four-pointed sparkle filled with the assistant
 * gradient. While the assistant works it turns slowly and breathes; under
 * reduced motion it stays still.
 *
 * @param props.size - Width and height in pixels.
 * @param props.live - Whether the assistant is working.
 * @param props.className - Classes for the wrapper.
 */
export function AiMark({ size, live = false, className }: Readonly<AiMarkProps>) {
  const gradient = useId();

  return (
    <span
      aria-hidden
      className={cn(
        'flex shrink-0 items-center justify-center',
        live && 'animate-ai-turn motion-reduce:animate-none',
        className
      )}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        className={cn('size-full', live && 'animate-ai-breathe motion-reduce:animate-none')}
      >
        <defs>
          <linearGradient
            id={gradient}
            x1="3"
            y1="3"
            x2="21"
            y2="21"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0" style={{ stopColor: 'var(--color-ai-gradient-start)' }} />

            <stop offset="0.5" style={{ stopColor: 'var(--color-ai-gradient-middle)' }} />

            <stop offset="1" style={{ stopColor: 'var(--color-ai-gradient-end)' }} />
          </linearGradient>
        </defs>

        <path
          fill={`url(#${gradient})`}
          d="M12 1.5c.7 5.6 4.9 9.8 10.5 10.5-5.6.7-9.8 4.9-10.5 10.5C11.3 16.9 7.1 12.7 1.5 12 7.1 11.3 11.3 7.1 12 1.5z"
        />
      </svg>
    </span>
  );
}
