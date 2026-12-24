import { faker } from '@faker-js/faker';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { akMT } from '@irene/translations/intl';

import { hexToHsv, hsvToHex, parseHex } from '@/features/reports/utils/chart/color';

import { ColorPicker } from './color-picker';

const randomHex = () => parseHex(faker.color.rgb()) ?? '#000000';

const pad = () => screen.getByRole('slider', { name: akMT('reportModule.view.colorShade') });
const hexField = () => screen.getByRole('textbox', { name: akMT('reportModule.view.colorHex') });

afterEach(() => {
  document.documentElement.style.removeProperty('--color-picked');
});

describe('ColorPicker', () => {
  it('starts from the hex value a theme colour holds', () => {
    const held = randomHex();

    document.documentElement.style.setProperty('--color-picked', held);

    render(<ColorPicker value="var(--color-picked)" onChange={() => undefined} />);

    expect(hexField()).toHaveValue(held);
    expect(pad()).toHaveAttribute('aria-valuetext', hsvToHex(hexToHsv(held)));
  });

  it('starts with an empty hex field for a colour that is not written in hex', () => {
    render(<ColorPicker value="rebeccapurple" onChange={() => undefined} />);

    expect(hexField()).toHaveValue('');
    expect(hexField()).toBeValid();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('picks saturation and brightness where the pad is pressed and dragged, not on a hover', () => {
    const start = randomHex();
    const onChange = vi.fn();

    render(<ColorPicker value={start} onChange={onChange} />);

    vi.spyOn(pad(), 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 200, 100));

    fireEvent.pointerDown(pad(), { buttons: 1, clientX: 50, clientY: 25, pointerId: 1 });

    const pressed = hsvToHex({ ...hexToHsv(start), s: 0.25, v: 0.75 });

    expect(onChange).toHaveBeenLastCalledWith(pressed);

    fireEvent.pointerMove(pad(), { buttons: 1, clientX: 400, clientY: -10 });

    const dragged = hsvToHex({ ...hexToHsv(start), s: 1, v: 1 });

    expect(onChange).toHaveBeenLastCalledWith(dragged);
    expect(hexField()).toHaveValue(dragged);

    fireEvent.pointerMove(pad(), { buttons: 0, clientX: 0, clientY: 0 });

    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('moves the shade with the arrow keys, further with Shift, and ignores other keys', async () => {
    const onChange = vi.fn();

    render(<ColorPicker value="#808080" onChange={onChange} />);

    const start = hexToHsv('#808080');

    pad().focus();
    await userEvent.keyboard('{ArrowRight}');

    expect(onChange).toHaveBeenLastCalledWith(hsvToHex({ ...start, s: 0.02 }));

    await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');

    expect(onChange).toHaveBeenLastCalledWith(hsvToHex({ ...start, s: 0.02, v: start.v - 0.1 }));

    await userEvent.keyboard('{ArrowLeft}{ArrowUp}');

    expect(onChange).toHaveBeenLastCalledWith(
      hsvToHex({ ...start, s: 0, v: start.v - 0.1 + 0.02 })
    );

    await userEvent.keyboard('{Enter}');

    expect(onChange).toHaveBeenCalledTimes(4);
  });

  it('changes the hue with its slider', () => {
    const start = randomHex();
    const onChange = vi.fn();
    const hue = faker.number.int({ min: 0, max: 359 });

    render(<ColorPicker value={start} onChange={onChange} />);

    fireEvent.change(screen.getByRole('slider', { name: akMT('reportModule.view.colorHue') }), {
      target: { value: String(hue) },
    });

    expect(onChange).toHaveBeenLastCalledWith(hsvToHex({ ...hexToHsv(start), h: hue }));
  });

  it('takes a typed hex colour, and says when the text is not one', async () => {
    const typed = randomHex();
    const onChange = vi.fn();

    render(<ColorPicker value="#000000" onChange={onChange} />);

    await userEvent.clear(hexField());
    await userEvent.type(hexField(), typed.slice(0, 3));

    expect(screen.getByRole('alert')).toHaveTextContent(akMT('reportModule.view.colorHexError'));
    expect(hexField()).toHaveAttribute('aria-invalid', 'true');
    expect(onChange).not.toHaveBeenCalled();

    await userEvent.type(hexField(), typed.slice(3));

    expect(onChange).toHaveBeenLastCalledWith(typed);
    expect(pad()).toHaveAttribute('aria-valuetext', hsvToHex(hexToHsv(typed)));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
