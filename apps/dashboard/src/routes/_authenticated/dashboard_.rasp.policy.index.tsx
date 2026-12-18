import { createFileRoute } from '@tanstack/react-router';
import { RaspPolicyEditor } from '@/features/rasp';

/* The policy of one app, threat by threat, and the draft that publishes through an approval. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/policy/')({
  component: function PolicyEditorRoute() {
    const { app } = Route.useSearch();
    const navigate = Route.useNavigate();

    return (
      <RaspPolicyEditor
        app={app}
        onAppChange={(next) => void navigate({ search: { app: next } })}
      />
    );
  },
});
