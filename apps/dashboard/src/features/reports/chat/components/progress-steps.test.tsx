import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { akMT } from '@irene/translations/intl';

import { ProgressSteps } from './progress-steps';

const slowNote = () => screen.queryByText(akMT('reportModule.chat.slow'));

const wait = (seconds: number) =>
  act(() => {
    vi.advanceTimersByTime(seconds * 1000);
  });

describe('ProgressSteps while running', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('says the run is slow only after 15 seconds without a new step', () => {
    const { rerender } = render(
      <ProgressSteps steps={['Reading Findings']} seconds={null} running />
    );

    wait(10);

    rerender(
      <ProgressSteps steps={['Reading Findings', 'Running the query']} seconds={null} running />
    );

    wait(10);

    expect(slowNote()).not.toBeInTheDocument();

    wait(5);

    expect(slowNote()).toBeInTheDocument();
  });

  it('drops the slow note when the next step arrives', () => {
    const { rerender } = render(
      <ProgressSteps steps={['Reading Findings']} seconds={null} running />
    );

    wait(16);

    expect(slowNote()).toBeInTheDocument();

    rerender(
      <ProgressSteps steps={['Reading Findings', 'Running the query']} seconds={null} running />
    );

    expect(slowNote()).not.toBeInTheDocument();
  });
});
