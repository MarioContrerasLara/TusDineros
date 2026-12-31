import { useEffect, useState } from 'react';

type Running = { environment: string; version: string };
type State = { server: 'checking' | 'unavailable' } | ({ server: 'ok' } & Running);

const messages: Record<State['server'], string> = {
  checking: 'Checking the server…',
  ok: 'Server: OK',
  unavailable: 'Server: unavailable',
};

async function checkServer(): Promise<State> {
  try {
    const response = await fetch('/api/health');
    if (!response.ok) return { server: 'unavailable' };
    const body = (await response.json()) as Partial<Running> & { status?: unknown };
    if (body.status !== 'ok') return { server: 'unavailable' };
    return { server: 'ok', environment: body.environment ?? '', version: body.version ?? '' };
  } catch {
    return { server: 'unavailable' };
  }
}

export function HealthStatus() {
  const [state, setState] = useState<State>({ server: 'checking' });

  useEffect(() => {
    void checkServer().then(setState);
  }, []);

  return (
    <div role="status">
      <p>{messages[state.server]}</p>
      {state.server === 'ok' && (
        <>
          <p>Database: OK</p>
          <p>Environment: {state.environment.toUpperCase()}</p>
          <p>Version: {state.version}</p>
        </>
      )}
    </div>
  );
}