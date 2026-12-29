import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { AkIcon } from '@irene/ui/ak-icon';

const svgFor = (container: HTMLElement) => container.querySelector('svg');

describe('rendering', () => {
  it('renders the named icon from the bundled sets', () => {
    const { container } = render(<AkIcon name="material-symbols:check" />);
    const svg = svgFor(container);

    // A path only exists when the icon resolved locally. Had registration not
    // run, Iconify would render an empty placeholder and reach for its API.
    expect(svg).toBeInTheDocument();
    expect(svg?.querySelector('path')).toBeInTheDocument();
  });

  it('defaults to 1em so it tracks the surrounding text', () => {
    const { container } = render(<AkIcon name="material-symbols:check" />);

    expect(svgFor(container)).toHaveAttribute('width', '1em');
  });

  it('takes an explicit size', () => {
    const { container } = render(<AkIcon name="material-symbols:check" size="32px" />);
    const svg = svgFor(container);

    expect(svg).toHaveAttribute('width', '32px');
    expect(svg).toHaveAttribute('height', '32px');
  });

  it('is hidden from assistive technology', () => {
    const { container } = render(<AkIcon name="material-symbols:check" />);

    expect(svgFor(container)).toHaveAttribute('aria-hidden', 'true');
  });

  it('resolves icons from a second set', () => {
    const { container } = render(<AkIcon name="mdi:delete" />);

    expect(svgFor(container)?.querySelector('path')).toBeInTheDocument();
  });
});

describe('class handling', () => {
  it('keeps its layout classes alongside a caller class', () => {
    const { container } = render(<AkIcon name="material-symbols:check" className="text-danger" />);
    const svg = svgFor(container);

    expect(svg).toHaveClass('text-danger');
    expect(svg).toHaveClass('shrink-0');
  });
});

describe('labelled use', () => {
  it('can be given a label when it carries meaning on its own', () => {
    render(
      <AkIcon name="material-symbols:check" aria-hidden={false} aria-label="Passed" role="img" />
    );

    expect(screen.getByRole('img', { name: 'Passed' })).toBeInTheDocument();
  });
});

describe('the size the design system names', () => {
  it('draws a small icon at the size irene gives it', () => {
    const { container } = render(<AkIcon name="material-symbols:help" size="small" />);
    const svg = container.querySelector('svg');

    expect(svg).toHaveAttribute('width', '1.125rem');
    expect(svg).toHaveAttribute('height', '1.125rem');
  });

  it('draws a medium icon at the size irene gives it', () => {
    const { container } = render(<AkIcon name="material-symbols:help" size="medium" />);

    expect(container.querySelector('svg')).toHaveAttribute('width', '1.5rem');
  });

  it('passes a CSS length straight through', () => {
    const { container } = render(<AkIcon name="material-symbols:help" size="32px" />);

    expect(container.querySelector('svg')).toHaveAttribute('width', '32px');
  });

  it('follows the surrounding text when no size is asked for', () => {
    const { container } = render(<AkIcon name="material-symbols:help" />);

    expect(container.querySelector('svg')).toHaveAttribute('width', '1em');
  });
});

describe('the colour the design system names', () => {
  it('tints the icon for the role it plays', () => {
    const { container } = render(<AkIcon name="material-symbols:help" color="textSecondary" />);

    expect(container.querySelector('svg')).toHaveClass('text-foreground-muted');
  });

  it('does not leak the role onto the element as a colour', () => {
    const { container } = render(<AkIcon name="material-symbols:help" color="error" />);

    expect(container.querySelector('svg')).not.toHaveAttribute('color');
  });

  it('inherits its surroundings when no colour is asked for', () => {
    const { container } = render(<AkIcon name="material-symbols:help" />);

    expect(container.querySelector('svg')).toHaveClass('text-inherit');
  });
});
