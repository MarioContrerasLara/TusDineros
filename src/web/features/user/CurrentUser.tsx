import { useEffect, useState } from 'react';
import { useTexts } from '../../language/LanguageProvider';
import { LinkRow, ListRow } from '../../ui/List';
import { sharedTexts } from '../../ui/texts';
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

// Two rows of Settings: who is signed in, and the way out.
export function CurrentUser() {
  const t = useTexts(userTexts);
  const shared = useTexts(sharedTexts);
  const [state, setState] = useState<State>('checking');

  useEffect(() => {
    void whoAmI().then(setState);
  }, []);

  if (state === 'checking')
    return <ListRow icon="person" title={t.session} text={shared.loading} />;
  if (state === 'unknown')
    return <ListRow icon="person" title={t.notSignedIn} text={t.signInAgain} />;
  return (
    <>
      <ListRow icon="person" title={t.session} text={state.login} />
      {/* Handled by Cloudflare Access. It ends the login. */}
      <LinkRow icon="leave" title={t.logOut} href="/cdn-cgi/access/logout" />
    </>
  );
}