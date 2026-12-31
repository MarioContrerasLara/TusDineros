import { HealthStatus } from './features/health/HealthStatus';

export function App() {
  return (
    <main>
      <h1>Broken on purpose</h1>
      <p>The application is being built.</p>
      <HealthStatus />
    </main>
  );
}