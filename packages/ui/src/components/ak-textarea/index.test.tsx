import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { AkTextarea } from '@irene/ui/ak-textarea';

describe('AkTextarea', () => {
  it('takes what is typed into it', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<AkTextarea aria-label="Description" rows={6} onChange={onChange} />);

    await user.type(screen.getByLabelText('Description'), 'Used by the build');

    expect(onChange).toHaveBeenCalled();
    expect(screen.getByLabelText('Description')).toHaveValue('Used by the build');
  });

  it('shows the message under the field and marks it invalid', () => {
    render(<AkTextarea aria-label="Description" errorMessage="Required" />);

    expect(screen.getByText('Required')).toBeInTheDocument();
    expect(screen.getByLabelText('Description')).toHaveAttribute('aria-invalid', 'true');
  });

  it('colours the border without a message where it is only marked', () => {
    render(<AkTextarea aria-label="Description" hasError />);

    expect(screen.getByLabelText('Description')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryByRole('paragraph')).not.toBeInTheDocument();
  });

  it('cannot be typed into while disabled', async () => {
    const user = userEvent.setup();

    render(<AkTextarea aria-label="Description" disabled />);

    await user.type(screen.getByLabelText('Description'), 'anything');

    expect(screen.getByLabelText('Description')).toHaveValue('');
  });

  it('draws its own box unless asked to be plain', () => {
    const { rerender } = render(<AkTextarea aria-label="Description" />);

    expect(screen.getByLabelText('Description')).toHaveAttribute('data-variant', 'outlined');
    expect(screen.getByLabelText('Description')).toHaveClass('border', 'resize-y');

    rerender(<AkTextarea aria-label="Description" variant="plain" autosize />);

    expect(screen.getByLabelText('Description')).toHaveAttribute('data-variant', 'plain');
    expect(screen.getByLabelText('Description')).toHaveClass('border-0', 'resize-none');
  });

  it('hands its element to a ref, so a screen can focus it', () => {
    const ref = createRef<HTMLTextAreaElement>();

    render(<AkTextarea aria-label="Description" ref={ref} />);

    expect(ref.current).toBe(screen.getByLabelText('Description'));
  });
});
