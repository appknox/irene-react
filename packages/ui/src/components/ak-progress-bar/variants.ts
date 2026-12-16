import { cva } from 'class-variance-authority';
import styles from './styles.module.css';

/**
 * One coloured part of the bar. The caller's `className` supplies the colour;
 * a striped segment adds a moving stripe over it.
 */
export const akProgressBarSegmentVariants = cva('h-full min-w-0.5 shrink-0', {
  variants: {
    striped: {
      true: styles.striped,
      false: '',
    },
  },
  defaultVariants: { striped: false },
});
