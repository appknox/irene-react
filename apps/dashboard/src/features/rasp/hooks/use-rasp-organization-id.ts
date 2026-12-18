import { useOrganization } from '@/hooks/use-organization';

/**
 * The organization every RASP call is made for: the one the account has
 * selected. Mycroft reads the member's role in it and forwards it to rasp-api
 * as the tenant, so a RASP page never names a tenant of its own.
 *
 * The RASP routes load the organization before they render, so a page reads
 * it set; the queries still wait on it, as they would on any id.
 *
 * @returns The selected organization's id, empty before one is selected.
 */
export const useRaspOrganizationId = () => useOrganization().selectedId();
