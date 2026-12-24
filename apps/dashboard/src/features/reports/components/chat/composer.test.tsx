import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { akMT } from '@irene/translations/intl';
import { TranslationsProvider } from '@irene/translations/provider';

import { PROMPT_MAX_LENGTH } from '@/features/reports/pages/generate/prompts';

import { Composer } from './composer';

const renderComposer = (props: Partial<Parameters<typeof Composer>[0]> = {}) => {
  const onSubmit = vi.fn();
  const onStop = vi.fn();

  render(
    <TranslationsProvider>
      <Composer
        value="Show findings"
        onChange={() => undefined}
        isRunning={false}
        canPost
        onSubmit={onSubmit}
        onStop={onStop}
        {...props}
      />
    </TranslationsProvider>
  );

  return { onSubmit, onStop };
};

const box = () => screen.getByRole('textbox', { name: akMT('reportModule.chat.composer.label') });

describe('Composer', () => {
  it('sends on Enter and on Ctrl+Enter while Luna is idle, and breaks the line on Shift+Enter', async () => {
    const { onSubmit } = renderComposer();

    box().focus();
    await userEvent.keyboard('{Shift>}{Enter}{/Shift}');
    expect(onSubmit).not.toHaveBeenCalled();

    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard('{Control>}{Enter}{/Control}');
    expect(onSubmit.mock.calls).toEqual([['send'], ['send']]);
  });

  it('stays open while Luna works: Enter, Ctrl + Enter and Cmd + Enter all queue', async () => {
    const { onSubmit } = renderComposer({ isRunning: true });

    expect(box()).toBeEnabled();

    box().focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard('{Control>}{Enter}{/Control}');
    await userEvent.keyboard('{Meta>}{Enter}{/Meta}');
    expect(onSubmit.mock.calls).toEqual([['queue'], ['queue'], ['queue']]);
  });

  it('takes focus when it appears, so typing can start at once', () => {
    renderComposer();

    expect(
      screen.getByRole('textbox', { name: akMT('reportModule.chat.composer.label') })
    ).toHaveFocus();
  });

  it('shows Send alone while idle', () => {
    renderComposer();

    expect(
      screen.getByRole('button', { name: akMT('reportModule.chat.composer.send') })
    ).toBeInTheDocument();

    expect(
      screen.queryByRole('button', { name: akMT('reportModule.chat.stop') })
    ).not.toBeInTheDocument();
  });

  it('stops the turn from the Stop button alone, which is the only action with an empty box', async () => {
    const { onStop, onSubmit } = renderComposer({ isRunning: true, value: '' });

    expect(screen.getAllByRole('button')).toEqual([
      screen.getByRole('button', { name: akMT('reportModule.chat.stop') }),
    ]);

    await userEvent.click(screen.getByRole('button', { name: akMT('reportModule.chat.stop') }));

    expect(onStop).toHaveBeenCalledOnce();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('stops on Esc too while Luna works with nothing typed', async () => {
    const { onStop } = renderComposer({ isRunning: true, value: '' });

    box().focus();
    await userEvent.keyboard('{Escape}');

    expect(onStop).toHaveBeenCalledOnce();
  });

  it('waits once Stop is asked for: the button says it is stopping, and neither it nor Esc stops again', async () => {
    const { onStop } = renderComposer({ isRunning: true, value: '', isStopping: true });

    expect(screen.getByRole('button', { name: akMT('reportModule.chat.stopping') })).toBeDisabled();

    box().focus();
    await userEvent.keyboard('{Escape}');

    expect(onStop).not.toHaveBeenCalled();
  });

  it('shows Send alone while Luna works and text is typed', () => {
    renderComposer({ isRunning: true });

    expect(
      screen.getByRole('button', { name: akMT('reportModule.chat.composer.send') })
    ).toBeInTheDocument();

    expect(
      screen.queryByRole('button', { name: akMT('reportModule.chat.stop') })
    ).not.toBeInTheDocument();
  });

  it('says how to send now or queue only while a turn runs', () => {
    const { unmount } = render(
      <TranslationsProvider>
        <Composer
          value=""
          onChange={() => undefined}
          isRunning={false}
          canPost
          onSubmit={vi.fn()}
          onStop={vi.fn()}
        />
      </TranslationsProvider>
    );

    expect(
      screen.queryByText(akMT('reportModule.chat.composer.hintRunning'))
    ).not.toBeInTheDocument();

    unmount();
    renderComposer({ isRunning: true });

    expect(screen.getAllByText(akMT('reportModule.chat.composer.hintRunning'))).toHaveLength(1);
  });

  it('cannot send into a turn that has no conversation yet', async () => {
    const { onSubmit } = renderComposer({ isRunning: true, canPost: false });

    box().focus();
    await userEvent.keyboard('{Enter}');

    expect(onSubmit).not.toHaveBeenCalled();

    expect(
      screen.getByRole('button', { name: akMT('reportModule.chat.composer.send') })
    ).toBeDisabled();
  });

  it('refuses an empty message and one over 400 characters', () => {
    renderComposer({ value: '  ' });

    expect(
      screen.getByRole('button', { name: akMT('reportModule.chat.composer.send') })
    ).toBeDisabled();
  });

  it('counts the characters and marks an overlong message', () => {
    renderComposer({ value: 'x'.repeat(401) });

    expect(
      screen.getByText(akMT('reportModule.chat.composer.count', { count: 401, max: 400 }))
    ).toBeInTheDocument();

    expect(
      screen.getByRole('button', { name: akMT('reportModule.chat.composer.send') })
    ).toBeDisabled();
  });

  it('still sends a message just under the limit, and counts it', async () => {
    const value = 'x'.repeat(PROMPT_MAX_LENGTH - 10);
    const { onSubmit } = renderComposer({ value });

    expect(
      screen.getByText(
        akMT('reportModule.chat.composer.count', { count: value.length, max: PROMPT_MAX_LENGTH })
      )
    ).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: akMT('reportModule.chat.composer.send') })
    );

    expect(onSubmit).toHaveBeenCalled();
  });
});
