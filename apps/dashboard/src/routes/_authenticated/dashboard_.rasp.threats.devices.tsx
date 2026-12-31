import { createFileRoute } from '@tanstack/react-router';
import { RaspThreatDevicesPage } from '@/features/rasp';

/* The Devices tab of Threat Center. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/threats/devices')({
  component: RaspThreatDevicesPage,
});
