import { useTexts } from '../language/LanguageProvider';
import { sharedTexts } from './texts';

export function Loading() {
  const t = useTexts(sharedTexts);
  return (
    <p role="status" className="flex items-center gap-3 text-soft">
      <span
        aria-hidden="true"
        className="size-4.5 flex-none rounded-full border-2 border-line border-t-main motion-safe:animate-spin"
      />
      {t.loading}
    </p>
  );
}