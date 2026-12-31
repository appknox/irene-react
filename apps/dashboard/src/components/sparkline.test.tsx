import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Sparkline } from '@/components/sparkline';

/** The heights the line passes through, left to right. */
const heights = () =>
  (document.querySelector('path')?.getAttribute('d') ?? '')
    .split(' ')
    .map((point) => Number(point.split(',')[1]));

describe('Sparkline', () => {
  it('is an image described by its label', () => {
    render(<Sparkline trend={[1, 2, 3]} label="1, 2, 3 a day" />);

    expect(screen.getByRole('img', { name: '1, 2, 3 a day' })).toBeInTheDocument();
  });

  it('puts the highest value at the top and the lowest at the bottom', () => {
    render(<Sparkline trend={[0, 10, 5]} label="trend" height={32} />);

    expect(heights()).toEqual([29, 3, 16]);
  });

  it('runs along the bottom when every value is zero', () => {
    render(<Sparkline trend={[0, 0, 0]} label="trend" height={32} />);

    expect(heights()).toEqual([29, 29, 29]);
  });

  it('runs through the middle when a value other than zero never moves', () => {
    render(<Sparkline trend={[7, 7]} label="trend" height={32} />);

    expect(heights()).toEqual([16, 16]);
  });

  it('marks the latest value only when given a dot colour', () => {
    const { rerender } = render(<Sparkline trend={[1, 2]} label="trend" />);

    expect(document.querySelector('[data-test-sparkline-dot]')).not.toBeInTheDocument();

    rerender(<Sparkline trend={[1, 2]} label="trend" dotColor="var(--color-danger)" />);

    expect(document.querySelector('[data-test-sparkline-dot]')).toBeInTheDocument();
  });

  it('draws nothing for fewer than two values', () => {
    const { container } = render(<Sparkline trend={[4]} label="trend" />);

    expect(container).toBeEmptyDOMElement();
  });
});
