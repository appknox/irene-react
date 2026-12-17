import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { AkProgressBar, type AkProgressBarSegment } from '@irene/ui/ak-progress-bar';

const segment = (container: HTMLElement, key: string) =>
  container.querySelector<HTMLElement>(`[data-segment="${key}"]`);

const widthOf = (container: HTMLElement, key: string) => segment(container, key)?.style.width;

describe('AkProgressBar', () => {
  it('splits width by count', () => {
    const segments: AkProgressBarSegment[] = [
      { key: 'failed', count: 1, className: 'bg-danger' },
      { key: 'passed', count: 3, className: 'bg-success' },
    ];

    const { container } = render(<AkProgressBar segments={segments} label="Results" />);

    expect(widthOf(container, 'failed')).toBe('25%');
    expect(widthOf(container, 'passed')).toBe('75%');
  });

  it('gives a share segment its percent and the rest by count', () => {
    const segments: AkProgressBarSegment[] = [
      { key: 'loading', share: 40, className: 'bg-info' },
      { key: 'failed', count: 1, className: 'bg-danger' },
      { key: 'passed', count: 3, className: 'bg-success' },
    ];

    const { container } = render(<AkProgressBar segments={segments} label="Results" />);

    expect(widthOf(container, 'loading')).toBe('40%');
    expect(widthOf(container, 'failed')).toBe('15%');
    expect(widthOf(container, 'passed')).toBe('45%');
  });

  it('caps the shares at the full bar and leaves count segments out', () => {
    const segments: AkProgressBarSegment[] = [
      { key: 'a', share: 80, className: 'bg-info' },
      { key: 'b', share: 60, className: 'bg-info' },
      { key: 'c', count: 2, className: 'bg-danger' },
    ];

    const { container } = render(<AkProgressBar segments={segments} label="Results" />);

    expect(widthOf(container, 'a')).toBe('80%');
    expect(widthOf(container, 'b')).toBe('60%');
    expect(segment(container, 'c')).toBeNull();
  });

  it('leaves out a segment with no count, a zero count or a sliver of a percent', () => {
    const segments: AkProgressBarSegment[] = [
      { key: 'empty', className: 'bg-danger' },
      { key: 'zero', count: 0, className: 'bg-danger' },
      { key: 'sliver', share: 0.01, className: 'bg-danger' },
      { key: 'shown', count: 5, className: 'bg-success' },
    ];

    const { container } = render(<AkProgressBar segments={segments} label="Results" />);

    expect(segment(container, 'empty')).toBeNull();
    expect(segment(container, 'zero')).toBeNull();
    expect(segment(container, 'sliver')).toBeNull();
    expect(parseFloat(widthOf(container, 'shown') ?? '')).toBeCloseTo(100, 1);
  });

  it('renders a striped segment with data-striped', () => {
    const segments: AkProgressBarSegment[] = [
      { key: 'untested', count: 1, striped: true, className: 'bg-warning' },
      { key: 'passed', count: 1, className: 'bg-success' },
    ];

    const { container } = render(<AkProgressBar segments={segments} label="Results" />);

    expect(segment(container, 'untested')).toHaveAttribute('data-striped');
    expect(segment(container, 'passed')).not.toHaveAttribute('data-striped');
  });

  it('applies each segment className', () => {
    const segments: AkProgressBarSegment[] = [{ key: 'passed', count: 1, className: 'bg-success' }];

    const { container } = render(<AkProgressBar segments={segments} label="Results" />);

    expect(segment(container, 'passed')).toHaveClass('bg-success');
  });

  it('exposes the label as the accessible name of an image', () => {
    const { getByRole } = render(<AkProgressBar segments={[]} label="Test results" />);

    expect(getByRole('img')).toHaveAccessibleName('Test results');
  });

  it('merges the className onto the root', () => {
    const { getByRole } = render(<AkProgressBar segments={[]} label="Results" className="h-4" />);

    expect(getByRole('img')).toHaveClass('h-4');
  });
});
