import { HealthStatus } from './features/health/HealthStatus';
import { CurrentUser } from './features/user/CurrentUser';

export function App() {
  return (
    <main>
      <h1>TusDineros</h1>
      <p>The application is being built.</p>
      <CurrentUser />
      <HealthStatus />
    </main>
  );
}