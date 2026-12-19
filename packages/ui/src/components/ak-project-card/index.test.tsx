import { faker } from '@faker-js/faker';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import {
  AkProjectCard,
  AkProjectCardField,
  AkProjectCardHeader,
  AkProjectCardRow,
  AkProjectCardScanStatus,
  AkProjectCardTags,
} from '@irene/ui/ak-project-card';

describe('AkProjectCard', () => {
  it('is a link when it is given somewhere to lead', () => {
    render(
      <AkProjectCard href="/dashboard/file/7">
        <p>a card</p>
      </AkProjectCard>
    );

    expect(screen.getByRole('link')).toHaveAttribute('href', '/dashboard/file/7');
  });

  it('is a plain box without one', () => {
    render(
      <AkProjectCard>
        <p>a card</p>
      </AkProjectCard>
    );

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getByText('a card')).toBeInTheDocument();
  });

  it('calls what the caller handed it on click', async () => {
    const onClick = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());

    render(
      <AkProjectCard href="/dashboard/file/7" onClick={onClick}>
        <p>a card</p>
      </AkProjectCard>
    );

    await userEvent.click(screen.getByRole('link'));

    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe('AkProjectCardHeader', () => {
  it('reads the title and the subtitle', () => {
    const title = faker.commerce.productName();
    const subtitle = faker.internet.domainName();

    render(<AkProjectCardHeader title={title} subtitle={subtitle} />);

    expect(screen.getByText(title)).toBeInTheDocument();
    expect(screen.getByText(subtitle)).toBeInTheDocument();
  });

  it('shows the app icon, and the placeholder where there is none', () => {
    const iconUrl = faker.image.url();
    const { rerender } = render(<AkProjectCardHeader iconUrl={iconUrl} title="An app" />);

    /* The icon carries no alt text, because the title beside it already names the app. */
    expect(document.querySelector('[data-test-ak-app-icon]')).toHaveAttribute('src', iconUrl);

    rerender(<AkProjectCardHeader title="An app" />);

    expect(document.querySelector('[data-test-ak-app-icon]')).not.toBeInTheDocument();
    expect(document.querySelector('[data-test-ak-app-icon-placeholder]')).toBeInTheDocument();
  });

  it('draws the control it is given', () => {
    render(<AkProjectCardHeader title="An app" action={<button type="button">Actions</button>} />);

    expect(screen.getByRole('button', { name: 'Actions' })).toBeInTheDocument();
  });
});

describe('AkProjectCardField', () => {
  it('reads the label and the value', () => {
    render(<AkProjectCardField label="Version" value="1.1.1" />);

    expect(screen.getByText('Version -')).toBeInTheDocument();
    expect(screen.getByText('1.1.1')).toBeInTheDocument();
  });

  it('draws a placeholder in place of a value that is still coming', () => {
    render(<AkProjectCardField label="Version" value="1.1.1" isPending />);

    expect(screen.queryByText('1.1.1')).not.toBeInTheDocument();
    expect(screen.queryByText('Version -')).not.toBeInTheDocument();
  });

  it('draws the mark it is given ahead of the label', () => {
    render(<AkProjectCardField label="File ID" value="206364" icon={<span>inactive</span>} />);

    expect(screen.getByText('inactive')).toBeInTheDocument();
  });
});

describe('AkProjectCardScanStatus', () => {
  it.each(['done', 'pending', 'requested'] as const)(
    'reads the scan and marks it as %s',
    (state) => {
      render(<AkProjectCardScanStatus label="Static" state={state} />);

      const status = document.querySelector('[data-slot="project-card-scan-status"]');

      expect(screen.getByText('Static')).toBeInTheDocument();
      expect(status).toHaveAttribute('data-state', state);
    }
  );

  it('draws a different mark for each state', () => {
    const markOf = (state: 'done' | 'pending' | 'requested') => {
      const { unmount } = render(<AkProjectCardScanStatus label="Static" state={state} />);

      const mark = document
        .querySelector('[data-slot="project-card-scan-status"] path')
        ?.getAttribute('d');

      unmount();

      return mark;
    };

    expect(new Set([markOf('done'), markOf('pending'), markOf('requested')]).size).toBe(3);
  });
});

describe('AkProjectCardTags', () => {
  it('draws one chip per tag', () => {
    render(
      <AkProjectCardTags
        label="Tags"
        tags={[
          { id: 1, name: 'payments' },
          { id: 2, name: 'retail' },
        ]}
        emptyMessage="No tags"
      />
    );

    expect(screen.getByText('payments')).toBeInTheDocument();
    expect(screen.getByText('retail')).toBeInTheDocument();
    expect(screen.queryByText('No tags')).not.toBeInTheDocument();
  });

  it('reads the empty message where the app carries none', () => {
    render(<AkProjectCardTags label="Tags" tags={[]} emptyMessage="No tags" />);

    expect(screen.getByText('No tags')).toBeInTheDocument();
  });
});

describe('AkProjectCardRow', () => {
  it('is ruled off from the band above it unless the caller says otherwise', () => {
    const { rerender } = render(<AkProjectCardRow>a row</AkProjectCardRow>);

    expect(screen.getByText('a row')).toHaveClass('border-t');

    rerender(<AkProjectCardRow divided={false}>a row</AkProjectCardRow>);

    expect(screen.getByText('a row')).not.toHaveClass('border-t');
  });
});
