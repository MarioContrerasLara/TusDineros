import { useEffect, useState } from 'react';

type State = 'checking' | 'unknown' | { login: string };

async function whoAmI(): Promise<State> {
  try {
    const response = await fetch('/api/me');
    if (!response.ok) return 'unknown';
    const { login } = (await response.json()) as { login?: unknown };
    return typeof login === 'string' ? { login } : 'unknown';
  } catch {
    // Once the login has expired, Access redirects elsewhere and the request fails.
    return 'unknown';
  }
}

export function CurrentUser() {
  const [state, setState] = useState<State>('checking');

  useEffect(() => {
    void whoAmI().then(setState);
  }, []);

  if (state === 'checking') return null;
  if (state === 'unknown') return <p>Not signed in. Reload the page to sign in.</p>;
  return (
    <p>
      Signed in as {state.login}. {/* Handled by Cloudflare Access. It ends the login. */}
      <a href="/cdn-cgi/access/logout">Log out</a>
    </p>
  );
}