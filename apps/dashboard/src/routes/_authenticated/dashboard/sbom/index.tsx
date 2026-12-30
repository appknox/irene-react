import { createFileRoute } from '@tanstack/react-router';
import { redirectToPage } from '@/actions/redirect-to-page';

/* The bare address opens the apps list. Without the feature it stays, under the upselling. */
export const Route = createFileRoute('/_authenticated/dashboard/sbom/')({
  beforeLoad: ({ context }) => {
    if (context.hasSbom) {
      redirectToPage('/dashboard/sbom/apps');
    }
  },
});
