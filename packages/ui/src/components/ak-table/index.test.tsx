import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';

interface Finding {
  id: string;
  title: string;
  severity: string;
}

const column = createAkTableColumns<Finding>();

const COLUMNS = column.columns([
  column.accessor('title', { header: 'Title' }),
  column.accessor('severity', { header: 'Severity' }),
]);

const FINDINGS: Finding[] = [
  { id: 'a', title: 'Hardcoded secret', severity: 'High' },
  { id: 'b', title: 'Debuggable build', severity: 'Low' },
];

const renderTable = (props: Partial<React.ComponentProps<typeof AkTable<Finding>>> = {}) =>
  render(<AkTable columns={COLUMNS} data={FINDINGS} {...props} />);

describe('rendering', () => {
  it('renders an element with the table role and the caption as its name', () => {
    renderTable({ caption: 'Findings' });

    expect(screen.getByRole('table', { name: 'Findings' })).toBeInTheDocument();
  });

  /*
    The caption is positioned absolutely by `sr-only`. Without a positioned
    wrapper it is laid out against the document rather than against whatever
    scrolls the table, and makes the page as tall as the table.
  */
  it('keeps the caption inside the element that scrolls the table', () => {
    const { container } = renderTable({ caption: 'Findings' });

    const caption = screen.getByRole('table', { name: 'Findings' }).querySelector('caption');

    expect(caption?.closest('.relative')).toBe(container.firstElementChild);
  });

  it('renders a column header per column definition', () => {
    renderTable();

    expect(screen.getByRole('columnheader', { name: 'Title' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Severity' })).toBeInTheDocument();
  });

  it('renders one row per data entry plus the header row', () => {
    renderTable();

    expect(screen.getAllByRole('row')).toHaveLength(3);
  });

  it('renders each cell from its own row data', () => {
    renderTable();

    expect(screen.getByRole('cell', { name: 'Hardcoded secret' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Low' })).toBeInTheDocument();
  });

  it('renders the element a column cell returns, not only text', async () => {
    const withAction = column.columns([
      column.display({
        id: 'open',
        header: 'Open',
        cell: ({ row }) => <button type="button">Open {row.original.title}</button>,
      }),
    ]);

    render(<AkTable columns={withAction} data={FINDINGS} />);

    expect(screen.getByRole('button', { name: 'Open Debuggable build' })).toBeInTheDocument();
  });
});

describe('empty data', () => {
  it('renders the empty state in place of the rows when data is empty', () => {
    renderTable({ data: [], emptyState: 'No findings' });

    expect(screen.getByText('No findings')).toBeInTheDocument();
  });

  it('spans the empty state cell across every column', () => {
    renderTable({ data: [], emptyState: 'No findings' });

    expect(screen.getByRole('cell', { name: 'No findings' })).toHaveAttribute('colspan', '2');
  });

  it('renders only the header row when no empty state is given', () => {
    renderTable({ data: [] });

    expect(screen.getAllByRole('row')).toHaveLength(1);
  });
});

describe('variants', () => {
  it('renders a bottom border on each row by default', () => {
    renderTable();

    expect(screen.getByRole('table')).toHaveAttribute('data-variant', 'semi-bordered');
  });

  it('renders a border on every cell with the full-bordered variant', () => {
    renderTable({ variant: 'full-bordered' });

    expect(screen.getByRole('table')).toHaveAttribute('data-variant', 'full-bordered');
  });

  it('renders no top border on the first row, which the header already draws', () => {
    renderTable({ variant: 'full-bordered' });

    expect(screen.getByRole('table')).toHaveClass('[&_tbody_tr:first-child_td]:border-t-0');
  });

  it('lets a caller override a conflicting class', () => {
    renderTable({ className: 'text-right' });

    expect(screen.getByRole('table')).toHaveClass('text-right');
    expect(screen.getByRole('table')).not.toHaveClass('text-left');
  });
});

describe('rows', () => {
  it('keys each row with the id getRowId returns', () => {
    const getRowId = vi.fn((finding: Finding) => finding.id);

    renderTable({ getRowId });

    expect(getRowId).toHaveBeenCalled();
  });

  it('leaves a control inside a cell clickable', async () => {
    const onOpen = vi.fn();

    const withAction = column.columns([
      column.display({
        id: 'open',
        header: 'Open',
        cell: () => (
          <button type="button" onClick={onOpen}>
            Open
          </button>
        ),
      }),
    ]);

    render(<AkTable columns={withAction} data={[FINDINGS[0]]} />);

    await userEvent.click(screen.getByRole('button', { name: 'Open' }));

    expect(onOpen).toHaveBeenCalledOnce();
  });
});

describe('column widths', () => {
  it('renders table-layout auto when no column sets a width', () => {
    renderTable();

    expect(document.querySelector('colgroup')).not.toBeInTheDocument();
    expect(screen.getByRole('table')).not.toHaveClass('table-fixed');
  });

  it('renders each column width on a col element', () => {
    const sized = column.columns([
      column.accessor('title', { header: 'Title', meta: { width: '70%' } }),
      column.accessor('severity', { header: 'Severity', meta: { width: '30%' } }),
    ]);

    render(<AkTable columns={sized} data={FINDINGS} />);

    const cols = document.querySelectorAll('colgroup col');

    expect(cols).toHaveLength(2);
    expect(cols[0]).toHaveStyle({ width: '70%' });
    expect(cols[1]).toHaveStyle({ width: '30%' });
  });

  it('centres a column’s header and cells together when the column asks to', () => {
    const aligned = column.columns([
      column.accessor('title', { header: 'Title' }),
      column.accessor('severity', { header: 'Severity', meta: { align: 'center' } }),
    ]);

    render(<AkTable columns={aligned} data={FINDINGS} />);

    expect(screen.getByRole('columnheader', { name: 'Severity' })).toHaveClass('text-center');
    expect(screen.getByRole('cell', { name: FINDINGS[0].severity })).toHaveClass('text-center');
    expect(screen.getByRole('columnheader', { name: 'Title' })).not.toHaveClass('text-center');
  });

  it('renders table-layout fixed once any column sets a width', () => {
    const sized = column.columns([
      column.accessor('title', { header: 'Title', meta: { width: '70%' } }),
      column.accessor('severity', { header: 'Severity' }),
    ]);

    render(<AkTable columns={sized} data={FINDINGS} />);

    expect(screen.getByRole('table')).toHaveClass('table-fixed');
  });
});

describe('column alignment', () => {
  it('centres the header and cells of a column asking for it', () => {
    const aligned = column.columns([
      column.accessor('title', { header: 'Title' }),
      column.accessor('severity', { header: 'Severity', meta: { align: 'center' } }),
    ]);

    render(<AkTable columns={aligned} data={FINDINGS} />);

    expect(screen.getByRole('columnheader', { name: 'Severity' })).toHaveClass('text-center');

    expect(screen.getAllByRole('cell')[1]).toHaveClass('text-center');
  });

  it('leaves a column that asks for nothing aligned to the left', () => {
    render(<AkTable columns={COLUMNS} data={FINDINGS} />);

    expect(screen.getByRole('columnheader', { name: 'Title' })).not.toHaveClass('text-center');

    expect(screen.getAllByRole('cell')[0]).not.toHaveClass('text-center');
  });
});

describe('column sort', () => {
  it('announces the sort a column asks for on its header', () => {
    const sorted = column.columns([
      column.accessor('title', { header: 'Title', meta: { sort: 'descending' } }),
      column.accessor('severity', { header: 'Severity' }),
    ]);

    render(<AkTable columns={sorted} data={FINDINGS} />);

    expect(screen.getByRole('columnheader', { name: 'Title' })).toHaveAttribute(
      'aria-sort',
      'descending'
    );

    expect(screen.getByRole('columnheader', { name: 'Severity' })).not.toHaveAttribute('aria-sort');
  });
});

describe('column classes', () => {
  it('adds a column’s own classes to its header and to each of its cells', () => {
    const pinned = column.columns([
      column.accessor('title', {
        header: 'Title',
        meta: { headerClassName: 'sticky left-0', cellClassName: 'sticky bg-background' },
      }),
      column.accessor('severity', { header: 'Severity' }),
    ]);

    render(<AkTable columns={pinned} data={FINDINGS} />);

    expect(screen.getByRole('columnheader', { name: 'Title' })).toHaveClass('sticky', 'left-0');
    expect(screen.getAllByRole('cell')[0]).toHaveClass('sticky', 'bg-background');
    expect(screen.getAllByRole('cell')[1]).not.toHaveClass('sticky');
  });
});

describe('grouped columns', () => {
  const GROUPED = column.columns([
    column.group({
      id: 'finding',
      header: 'Finding',
      columns: column.columns([
        column.group({
          id: 'what',
          header: 'What',
          columns: column.columns([column.accessor('title', { header: 'Title' })]),
        }),
      ]),
    }),

    /* One level shallower, so the row beside 'What' holds a placeholder cell. */
    column.group({
      id: 'severity',
      header: 'Severity',
      columns: column.columns([column.accessor('severity', { header: 'Rating' })]),
    }),
  ]);

  it('renders an empty header cell above a column that belongs to no group', () => {
    render(<AkTable columns={GROUPED} data={FINDINGS} />);

    const [groupRow] = screen.getAllByRole('row');

    expect(groupRow?.textContent).toBe('FindingSeverity');
    expect(screen.getAllByRole('columnheader', { name: '' })).not.toHaveLength(0);
  });
});

describe('acting on a row', () => {
  it('reports the row behind the one pressed', async () => {
    const user = userEvent.setup();
    const onRowClick = vi.fn();

    renderTable({ onRowClick });

    await user.click(screen.getByRole('cell', { name: 'Hardcoded secret' }));

    expect(onRowClick).toHaveBeenCalledWith(FINDINGS[0], expect.anything());
  });

  /* A row that can be acted on is reachable without a pointer. */
  it('acts on the focused row on Enter and on Space', async () => {
    const user = userEvent.setup();
    const onRowClick = vi.fn();

    renderTable({ onRowClick });

    await user.tab();
    await user.keyboard('{Enter}');

    expect(onRowClick).toHaveBeenCalledWith(FINDINGS[0], expect.anything());

    await user.keyboard(' ');

    expect(onRowClick).toHaveBeenCalledTimes(2);
  });

  it('leaves another key to the browser', async () => {
    const user = userEvent.setup();
    const onRowClick = vi.fn();

    renderTable({ onRowClick });

    await user.tab();
    await user.keyboard('{Escape}');

    expect(onRowClick).not.toHaveBeenCalled();
  });

  it('leaves the rows alone where nothing acts on them', () => {
    renderTable();

    for (const row of screen.getAllByRole('row')) {
      expect(row).not.toHaveAttribute('tabindex');
    }
  });
});

describe('scroll indicators', () => {
  const leftEdge = () => document.querySelector('[data-slot="table-scroll-indicator-left"]');
  const rightEdge = () => document.querySelector('[data-slot="table-scroll-indicator-right"]');

  it('draws no edges unless the caller asks for them', () => {
    renderTable();

    expect(leftEdge()).not.toBeInTheDocument();
    expect(rightEdge()).not.toBeInTheDocument();
  });

  it('draws both edges when it does', () => {
    renderTable({ scrollIndicators: true });

    expect(leftEdge()).toBeInTheDocument();
    expect(rightEdge()).toBeInTheDocument();
  });

  it('hides the edges from assistive technology and from the pointer', () => {
    renderTable({ scrollIndicators: true });

    expect(leftEdge()).toHaveAttribute('aria-hidden', 'true');
    expect(leftEdge()).toHaveClass('pointer-events-none');
  });

  it('draws neither edge over a table that has not been scrolled', () => {
    renderTable({ scrollIndicators: true });

    expect(leftEdge()).toHaveStyle({ opacity: '0' });
    expect(rightEdge()).toHaveStyle({ opacity: '0' });
  });

  it('keeps the edges outside what scrolls, so they stay over it', () => {
    renderTable({ scrollIndicators: true });

    expect(leftEdge()?.closest('.overflow-x-auto')).toBeNull();
  });
});

describe('scroll indicators as the table moves', () => {
  /* Frames waiting to be drawn, run on demand, since jsdom never redraws. */
  let frames: FrameRequestCallback[] = [];

  /* The observer's callback, so a layout pass can be run on demand. */
  let relayout: (() => void) | undefined;

  const leftEdge = () => document.querySelector('[data-slot="table-scroll-indicator-left"]');
  const rightEdge = () => document.querySelector('[data-slot="table-scroll-indicator-right"]');

  const drawFrames = () => {
    const waiting = frames;

    frames = [];
    waiting.forEach((frame) => frame(0));
  };

  /** Gives an element the layout jsdom does not compute. */
  const measure = (element: Element | null, sizes: Record<string, number>) => {
    for (const [name, value] of Object.entries(sizes)) {
      Object.defineProperty(element, name, { configurable: true, value });
    }
  };

  /** The element that scrolls the table sideways, which wraps the table itself. */
  const scroller = () => {
    const element = screen.getByRole('table').parentElement;

    if (element === null) {
      throw new Error('The table sits in no scroller');
    }

    return element;
  };

  beforeEach(() => {
    vi.stubGlobal('requestAnimationFrame', (frame: FrameRequestCallback) => frames.push(frame));
    vi.stubGlobal('cancelAnimationFrame', () => {});

    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          relayout = callback;
        }
        observe() {} //NOSONAR
        disconnect() {} //NOSONAR
      }
    );
  });

  afterEach(() => {
    frames = [];
    relayout = undefined;
    vi.unstubAllGlobals();
  });

  it('draws the left edge once the table is scrolled past its start', () => {
    renderTable({ scrollIndicators: true });

    measure(scroller(), { scrollLeft: 40 });
    fireEvent.scroll(scroller());
    drawFrames();

    expect(leftEdge()).toHaveStyle({ opacity: '1' });
  });

  it('reads the position once a frame however often the table scrolls', () => {
    renderTable({ scrollIndicators: true });

    fireEvent.scroll(scroller());
    fireEvent.scroll(scroller());

    expect(frames).toHaveLength(1);
  });

  it('draws the right edge while there is more of the table to the right', () => {
    renderTable({ scrollIndicators: true });

    measure(scroller(), { scrollWidth: 600, clientWidth: 200, scrollLeft: 0 });
    relayout?.();
    drawFrames();

    expect(rightEdge()).toHaveStyle({ opacity: '1' });
    expect(leftEdge()).toHaveStyle({ opacity: '0' });
  });

  it('starts the left edge where the fixed column ends when the table is laid out again', () => {
    renderTable({ scrollIndicators: true });

    measure(screen.getByRole('columnheader', { name: 'Title' }), { offsetWidth: 180 });
    relayout?.();

    expect(leftEdge()).toHaveStyle({ left: '180px' });
  });
});
