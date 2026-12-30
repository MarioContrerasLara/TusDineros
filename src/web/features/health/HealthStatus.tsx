import { useEffect, useState } from 'react';

type State = 'checking' | 'ok' | 'unavailable';

const messages: Record<State, string> = {
  checking: 'Checking the server…',
  ok: 'Server: OK',
  unavailable: 'Server: unavailable',
};

async function checkServer(): Promise<State> {
  try {
    const response = await fetch('/api/health');
    if (!response.ok) return 'unavailable';
    const body = (await response.json()) as { status?: unknown };
    return body.status === 'ok' ? 'ok' : 'unavailable';
  } catch {
    return 'unavailable';
  }
}

export function HealthStatus() {
  const [state, setState] = useState<State>('checking');

  useEffect(() => {
    void checkServer().then(setState);
  }, []);

  return <p role="status">{messages[state]}</p>;
}
