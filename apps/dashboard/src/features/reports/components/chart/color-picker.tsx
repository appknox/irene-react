import { useState, type KeyboardEvent, type PointerEvent } from 'react';

import { akMT } from '@irene/translations/intl';
import { getCSSVariableValue } from '@irene/ui/css-variable';
import { hexToHsv, hsvToHex, parseHex, type Hsv } from '@/features/reports/utils/chart/color';

import { FieldInput } from './customize-controls';

const HUE_TRACK = 'linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)';

/** A theme colour, such as var(--color-info), as the hex value it holds, so the picker starts from it. */
const _resolve = (color: string) => {
  const name = /^var\((--[\w-]+)\)$/.exec(color.trim())?.[1];

  return name ? getCSSVariableValue(name) : color;
};

const _clamp = (value: number) => Math.min(Math.max(value, 0), 1);

/** Where the pointer is across and down an element, from 0 to 1. */
const _fraction = (event: PointerEvent<HTMLElement>) => {
  const box = event.currentTarget.getBoundingClientRect();

  return {
    x: _clamp((event.clientX - box.left) / box.width),
    y: _clamp((event.clientY - box.top) / box.height),
  };
};

interface ColorPickerProps {
  value: string;
  onChange: (hex: string) => void;
}

/**
 * Picks a series' colour: a pad for saturation and brightness, a hue slider
 * and a hex field. The pad moves with the arrow keys, further with Shift. A
 * theme colour starts from the value it holds.
 *
 * @param props.value - The colour now.
 * @param props.onChange - Receives each new colour as #RRGGBB.
 */
export function ColorPicker({ value, onChange }: Readonly<ColorPickerProps>) {
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(_resolve(value)));
  const [text, setText] = useState(() => parseHex(_resolve(value)) ?? '');
  const isInvalid = text !== '' && parseHex(text) === null;

  const update = (next: Hsv) => {
    const hex = hsvToHex(next);

    setHsv(next);
    setText(hex);
    onChange(hex);
  };

  const onPad = (event: PointerEvent<HTMLDivElement>) => {
    if (event.buttons !== 1) {
      return;
    }

    const { x, y } = _fraction(event);

    update({ ...hsv, s: x, v: 1 - y });
  };

  const onPadKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 0.1 : 0.02;

    const moves: Record<string, Partial<Hsv>> = {
      ArrowLeft: { s: _clamp(hsv.s - step) },
      ArrowRight: { s: _clamp(hsv.s + step) },
      ArrowUp: { v: _clamp(hsv.v + step) },
      ArrowDown: { v: _clamp(hsv.v - step) },
    };

    const move = moves[event.key];

    if (move) {
      event.preventDefault();
      update({ ...hsv, ...move });
    }
  };

  return (
    <div className="flex flex-col gap-3" data-test-color-picker>
      <div
        role="slider"
        tabIndex={0}
        aria-label={akMT('reportModule.view.colorShade')}
        /* The pad moves on two axes; its value is the saturation, read out as the colour it makes. */
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(hsv.s * 100)}
        aria-valuetext={hsvToHex(hsv)}
        className="
          relative h-30 cursor-crosshair touch-none rounded-sm
          focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none
        "
        style={{
          background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent), hsl(${hsv.h} 100% 50%)`,
        }}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          onPad(event);
        }}
        onPointerMove={onPad}
        onKeyDown={onPadKey}
      >
        <span
          className="
            pointer-events-none absolute size-3.5 -translate-1/2 rounded-full border-2 border-white
            ring-1 ring-black/30
          "
          style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%` }}
        />
      </div>

      <input
        type="range"
        min={0}
        max={359}
        value={Math.round(hsv.h)}
        aria-label={akMT('reportModule.view.colorHue')}
        className="h-3 w-full cursor-pointer appearance-none rounded-full"
        style={{ background: HUE_TRACK }}
        onChange={(event) => update({ ...hsv, h: Number(event.target.value) })}
      />

      <div className="flex items-center gap-2">
        <span
          className="size-8 shrink-0 rounded-sm ring-1 ring-black/15"
          style={{ background: hsvToHex(hsv) }}
        />

        <FieldInput
          value={text}
          maxLength={7}
          aria-label={akMT('reportModule.view.colorHex')}
          hasError={isInvalid}
          className="font-mono uppercase"
          onChange={(event) => {
            const hex = parseHex(event.target.value);

            setText(event.target.value);

            if (hex) {
              setHsv(hexToHsv(hex));
              onChange(hex);
            }
          }}
        />
      </div>

      {isInvalid && (
        <p role="alert" className="m-0 text-base text-error">
          {akMT('reportModule.view.colorHexError')}
        </p>
      )}
    </div>
  );
}
