import { TelemetryProvider } from '@/components/TelemetryProvider';
import { AppShell } from '@/components/AppShell';
import { FlowRadar } from '@/components/FlowRadar';

export default function FlowPage() {
  return (
    <TelemetryProvider>
      <AppShell title="Flow & Bottleneck Radar">
        <FlowRadar />
      </AppShell>
    </TelemetryProvider>
  );
}
