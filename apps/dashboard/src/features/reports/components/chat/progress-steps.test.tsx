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

describe('ProgressSteps around Stop and a lost connection', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('says it is stopping as soon as Stop is asked for, and never that the run is slow', () => {
    render(<ProgressSteps steps={['Reading Findings']} seconds={null} running stopping />);

    expect(screen.getByRole('status')).toHaveTextContent(akMT('reportModule.chat.stopping'));

    wait(16);

    expect(slowNote()).not.toBeInTheDocument();
  });

  it('says the connection is lost instead of calling the run slow', () => {
    render(<ProgressSteps steps={['Reading Findings']} seconds={null} running reconnecting />);

    wait(16);

    expect(screen.getByText(akMT('reportModule.chat.reconnecting'))).toBeInTheDocument();
    expect(slowNote()).not.toBeInTheDocument();
  });

  it('says how long a stopped turn ran before it was stopped', () => {
    render(<ProgressSteps steps={['Reading Findings']} seconds={66} running={false} stopped />);

    expect(
      screen.getByText(akMT('reportModule.chat.stoppedAfter', { seconds: 66 }))
    ).toBeInTheDocument();
  });
});

describe('ProgressSteps under reduced motion', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    const matchMedia = window.matchMedia.bind(window);

    vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
      ...matchMedia(query),
      matches: query.includes('prefers-reduced-motion'),
    }));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('writes the finished steps out at once rather than typing them', () => {
    render(
      <ProgressSteps steps={['Reading Findings', 'Running the query']} seconds={null} running />
    );

    expect(document.querySelector('[data-test-progress-steps]')).toHaveTextContent(
      /^Reading Findings$/
    );
  });
});

describe('ProgressSteps once finished', () => {
  it('says Luna thought briefly when no time was recorded', () => {
    render(<ProgressSteps steps={[]} seconds={null} running={false} />);

    expect(screen.getByText(akMT('reportModule.chat.thoughtBriefly'))).toBeInTheDocument();
  });
});
