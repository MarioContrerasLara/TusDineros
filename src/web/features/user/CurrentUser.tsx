import { useEffect, useState } from 'react';
import { useTexts } from '../../language/LanguageProvider';
import { Loading } from '../../ui/Loading';
import { Section } from '../../ui/Section';
import { userTexts } from './texts';

type State = 'checking' | 'unknown' | { login: string };

async function whoAmI(): Promise<State> {
  try {
    const response = await fetch('/api/me', { signal: AbortSignal.timeout(10_000) });
    if (!response.ok) return 'unknown';
    const { login } = (await response.json()) as { login?: unknown };
    return typeof login === 'string' ? { login } : 'unknown';
  } catch {
    // Once the login has expired, Access redirects elsewhere and the request fails.
    return 'unknown';
  }
}

export function CurrentUser() {
  const t = useTexts(userTexts);
  const [state, setState] = useState<State>('checking');

  useEffect(() => {
    void whoAmI().then(setState);
  }, []);

  if (state === 'unknown') {
    return (
      <Section title={t.notSignedIn}>
        <p>{t.signInAgain}</p>
      </Section>
    );
  }
  return (
    <Section title={t.signedInAs}>
      {state === 'checking' ? (
        <Loading />
      ) : (
        <p className="wrap-anywhere">
          {state.login} · {/* Handled by Cloudflare Access. It ends the login. */}
          <a href="/cdn-cgi/access/logout">{t.logOut}</a>
        </p>
      )}
    </Section>
  );
}