import { QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { queryClient } from '@irene/api';
import { TranslationsProvider } from '@irene/translations/provider';
import { AkToaster } from '@irene/ui/ak-toaster';

import { NormalizationProvider } from '@/components/normalization-provider';
import { useRateLimitNotice } from '@/hooks/use-rate-limit-notice';

import { EmbedWebsocketProvider } from './websocket-provider';

/**
 * Counts a rate limit down, as the root layout does in the standalone app. A
 * throttled request raises no error of its own, so without this it says nothing.
 */
function RateLimitNotice() {
  useRateLimitNotice();

  return null;
}

/**
 * Everything a component from this app needs around it, wherever it renders.
 *
 * Mirrors the application's own root. One query client, so two components
 * embedded in one document share a cache rather than fetching the same thing
 * twice.
 *
 * @param props.children - What is being rendered.
 */
export function EmbedProviders({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <TranslationsProvider>
      <NormalizationProvider queryClient={queryClient}>
        <QueryClientProvider client={queryClient}>
          <EmbedWebsocketProvider>{children}</EmbedWebsocketProvider>

          <RateLimitNotice />

          <AkToaster />
        </QueryClientProvider>
      </NormalizationProvider>
    </TranslationsProvider>
  );
}
