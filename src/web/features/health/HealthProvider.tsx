import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

type Running = { environment: string; version: string; databaseWorks: boolean };
export type Health = 'checking' | 'unavailable' | Running;

async function checkServer(): Promise<Health> {
  try {
    const response = await fetch('/api/health', { signal: AbortSignal.timeout(10_000) });
    // When only the database fails the answer is an error, but it still says what is running.
    const body = (await response.json()) as Record<string, unknown>;
    const { environment, version, database } = body;
    if (typeof environment !== 'string' || typeof version !== 'string') return 'unavailable';
    return { environment, version, databaseWorks: database === 'ok' };
  } catch {
    return 'unavailable';
  }
}

const HealthContext = createContext<Health>('checking');

// Asks once, when the app opens. The name of the environment and Settings both use the answer.
export function HealthProvider({ children }: { children: ReactNode }) {
  const [health, setHealth] = useState<Health>('checking');

  useEffect(() => {
    void checkServer().then(setHealth);
  }, []);

  return <HealthContext value={health}>{children}</HealthContext>;
}

export const useHealth = () => useContext(HealthContext);