import { TelemetryProvider } from '@/components/TelemetryProvider';
import { AppShell } from '@/components/AppShell';
import { CoachingSimulator } from '@/components/CoachingSimulator';

export default function SimulatorPage() {
  return (
    <TelemetryProvider>
      <AppShell title="What-If Coaching Simulator">
        <CoachingSimulator />
      </AppShell>
    </TelemetryProvider>
  );
}
