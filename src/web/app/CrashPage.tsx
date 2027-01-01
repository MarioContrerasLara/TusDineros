import { useTexts } from '../language/LanguageProvider';
import { Message } from '../ui/Message';
import { Page } from '../ui/Page';
import { appTexts } from './texts';

// Shown instead of a page whose code fails. The menu still works.
export function CrashPage() {
  const t = useTexts(appTexts);
  return (
    <Page title={t.crash}>
      <Message kind="error">{t.crashText}</Message>
    </Page>
  );
}