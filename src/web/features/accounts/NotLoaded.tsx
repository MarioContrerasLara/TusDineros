import { useTexts } from '../../language/LanguageProvider';
import { Button } from '../../ui/Button';
import { Loading } from '../../ui/Loading';
import { Message } from '../../ui/Message';
import { sharedTexts } from '../../ui/texts';
import { useAccounts } from './AccountsProvider';
import { accountsTexts } from './texts';

// Stands in for the accounts while they are loading, and when they could not be loaded.
export function NotLoaded() {
  const t = useTexts(accountsTexts);
  const shared = useTexts(sharedTexts);
  const { institutions, reload } = useAccounts();
  if (institutions === 'loading') return <Loading />;
  return (
    <div className="flex max-w-155 flex-col items-start gap-3">
      <Message kind="error">{t.notLoaded}</Message>
      <Button kind="other" onClick={() => void reload()}>
        {shared.tryAgain}
      </Button>
    </div>
  );
}