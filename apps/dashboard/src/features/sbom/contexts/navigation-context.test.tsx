import { render, renderHook, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';

import {
  SbomNavigationProvider,
  useSbomNavigation,
  type SbomNavigation,
  type SbomTarget,
} from './navigation-context';

const target: SbomTarget = { page: 'appScans', projectId: '12' };

describe('useSbomNavigation', () => {
  it('gives a screen what its host supplied', () => {
    const navigation: SbomNavigation = { hrefOf: vi.fn(() => '/apps/12/scans'), open: vi.fn() };

    const wrapper = ({ children }: Readonly<{ children: ReactNode }>) => (
      <SbomNavigationProvider value={navigation}>{children}</SbomNavigationProvider>
    );

    const { result } = renderHook(() => useSbomNavigation(), { wrapper });

    expect(result.current.hrefOf(target)).toBe('/apps/12/scans');

    result.current.open(target, { replace: true });

    expect(navigation.open).toHaveBeenCalledWith(target, { replace: true });
  });

  it('fails where no host supplied navigation, since the screen has nowhere to send the user', () => {
    const Probe = () => {
      useSbomNavigation();

      return <span>rendered</span>;
    };

    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(() => render(<Probe />)).toThrow('SbomNavigationProvider');
    expect(screen.queryByText('rendered')).not.toBeInTheDocument();

    error.mockRestore();
  });
});
