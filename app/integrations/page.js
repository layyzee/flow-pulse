import { TelemetryProvider } from '@/components/TelemetryProvider';
import { AppShell } from '@/components/AppShell';
import { IntegrationsHub } from '@/components/IntegrationsHub';

export default function IntegrationsPage() {
  return (
    <TelemetryProvider>
      <AppShell title="Integrations & Working Agreements">
        <IntegrationsHub />
      </AppShell>
    </TelemetryProvider>
  );
}
