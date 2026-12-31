import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';

import { RaspService, type ApiRaspIntegrationRow } from '@irene/api/services/rasp';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';

/** The test events of a page: what was sent to which integration, and its answer. */
export type RaspTestEvent = ReturnType<typeof useTestEvent>;

/**
 * Sends test events and keeps the last answer, for the panel that shows it.
 *
 * @returns The integration being tested, the call, and how to start, repeat and close.
 */
export function useTestEvent() {
  const organizationId = useRaspOrganizationId();
  const [integration, setIntegration] = useState<ApiRaspIntegrationRow>();
  const [isOpen, setIsOpen] = useState(false);

  const call = useMutation({
    mutationFn: ({ id }: ApiRaspIntegrationRow) => RaspService.testIntegration(organizationId, id),
  });

  return {
    integration,
    isOpen,
    call,
    start: (next: ApiRaspIntegrationRow) => {
      setIntegration(next);
      setIsOpen(true);
      call.mutate(next);
    },
    close: () => setIsOpen(false),
  };
}
