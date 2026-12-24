import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { AkMessageResponse } from '@irene/ui/ak-message-response';

describe('AkMessageResponse', () => {
  it('renders bold figures and a list', () => {
    render(
      <AkMessageResponse>
        {'You have **76** critical findings:\n\n- Wallet: 9\n- Split: 7'}
      </AkMessageResponse>
    );

    expect(screen.getByText('76').tagName).toBe('STRONG');

    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Wallet: 9',
      'Split: 7',
    ]);
  });

  it('renders a small table', () => {
    render(
      <AkMessageResponse>
        {'| App | Critical |\n| --- | --- |\n| Wallet | 9 |\n| Split | 7 |'}
      </AkMessageResponse>
    );

    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getAllByRole('row')).toHaveLength(3);
    expect(screen.getByRole('columnheader', { name: 'Critical' })).toBeInTheDocument();
  });

  it('keeps only the text of links, images, headings and raw HTML', () => {
    const { container } = render(
      <AkMessageResponse>
        {
          '# Title\n\nSee [the site](https://example.com) ![logo](https://example.com/a.png) <img src=x onerror="alert(1)"> <b>bold</b>'
        }
      </AkMessageResponse>
    );

    expect(container.querySelector('a, img, h1, script, b')).toBeNull();
    expect(container).toHaveTextContent('Title');
    expect(container).toHaveTextContent('the site');
  });

  it('renders inline code and a numbered list', () => {
    render(<AkMessageResponse>{'Run `scan`:\n\n1. Upload\n2. Wait'}</AkMessageResponse>);

    expect(screen.getByText('scan').tagName).toBe('CODE');
    expect(screen.getByRole('list').tagName).toBe('OL');
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('shows the answer as more of it streams in', () => {
    const { rerender } = render(<AkMessageResponse>{'You have'}</AkMessageResponse>);

    rerender(<AkMessageResponse>{'You have **9** apps'}</AkMessageResponse>);

    expect(screen.getByText('9').tagName).toBe('STRONG');
  });
});
