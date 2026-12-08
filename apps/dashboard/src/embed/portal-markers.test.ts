import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/** Every source file under a directory, following it down. */
function sourceFiles(directory: string): string[] {
  return readdirSync(directory).flatMap((entry) => {
    const path = join(directory, entry);

    if (statSync(path).isDirectory()) {
      return sourceFiles(path);
    }

    return /\.tsx?$/.test(path) && !/\.test\.tsx?$/.test(path) ? [path] : [];
  });
}

const roots = [
  resolve(import.meta.dirname, '../..', 'src'),
  resolve(import.meta.dirname, '../../../../packages/ui/src'),
];

/*
  The stylesheet this app is embedded with is confined to the element it mounts
  into and to anything marked `data-slot`. Anything rendered through a portal
  leaves that element for `document.body`, so without the mark it keeps the
  host's styling and none of its own — a tooltip with no background, a dialog
  with no panel.
*/
const portalling = roots
  .flatMap(sourceFiles)
  .map((path) => ({ path, source: readFileSync(path, 'utf8') }))
  .filter(({ source }) => /createPortal\(|Primitive\.Portal/.test(source));

describe('what this app renders outside its own element', () => {
  it('finds the files that portal, so a rename fails rather than passes quietly', () => {
    expect(portalling.length).toBeGreaterThan(0);
  });

  it.each(portalling.map(({ path, source }) => [path.split('/src/')[1] ?? path, source]))(
    'marks what %s renders through a portal',
    (_name, source) => {
      expect(source).toMatch(/data-slot=/);
    }
  );
});

const portals = readFileSync(resolve(import.meta.dirname, 'styles/portals.css'), 'utf8');

describe('the portal stylesheet', () => {
  it('wins against the utilities these elements carry', () => {
    /*
      Scoping rewrites `z-50` as `[data-slot].z-50`, which outranks the
      attribute selectors here. In the app the utilities sit in a cascade layer
      and lose; the layers come off for a host document, so the win has to be
      declared.
    */
    expect(portals).toMatch(/z-index:\s*var\(--irene-embed-layer\)\s*!important/);
  });

  it('lifts every slot that renders outside the mounted element', () => {
    for (const slot of [
      'drawer-overlay',
      'drawer-content',
      'modal-overlay',
      'modal-content',
      'popover-content',
      'menu-content',
      'select-content',
      'tooltip',
    ]) {
      expect(portals).toContain(`[data-slot='${slot}']`);
    }
  });
});

/*
  The list above is written out, so it cannot say whether it is complete. This
  reads the other way: every component that portals has to have one of its own
  slots lifted. A tooltip left off the list drew behind the drawer it was
  opened from, and the list alone agreed with itself about it.
*/
describe('what each portalling component is lifted by', () => {
  it.each(portalling.map(({ path, source }) => [path.split('/src/')[1] ?? path, source]))(
    'lifts a slot %s renders',
    (_name, source) => {
      const slots = [...source.matchAll(/data-slot="([^"]+)"/g)].map(([, slot]) => slot);

      expect(slots.some((slot) => portals.includes(`[data-slot='${slot}']`))).toBe(true);
    }
  );
});
