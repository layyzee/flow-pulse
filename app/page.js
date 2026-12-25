import { TelemetryProvider } from '@/components/TelemetryProvider';
import { AppShell } from '@/components/AppShell';
import { DoraScorecard } from '@/components/DoraScorecard';

export default function HomePage() {
  return (
    <TelemetryProvider>
      <AppShell title="DORA Scorecard">
        <DoraScorecard />
      </AppShell>
    </TelemetryProvider>
  );
}
