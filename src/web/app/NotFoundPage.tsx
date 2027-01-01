import { Link } from 'react-router';
import { useTexts } from '../language/LanguageProvider';
import { Page } from '../ui/Page';
import { appTexts } from './texts';

export function NotFoundPage() {
  const t = useTexts(appTexts);
  return (
    <Page title={t.notFound}>
      <p>{t.notFoundText}</p>
      <p>
        <Link to="/">{t.toOverview}</Link>
      </p>
    </Page>
  );
}