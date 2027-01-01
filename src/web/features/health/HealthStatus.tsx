import { useTexts } from '../../language/LanguageProvider';
import { Section } from '../../ui/Section';
import { useHealth } from './HealthProvider';
import { healthTexts } from './texts';

// Which version runs where, and whether it works.
export function HealthStatus() {
  const t = useTexts(healthTexts);
  const health = useHealth();

  let parts: string[];
  if (health === 'checking') parts = [t.checking];
  else if (health === 'unavailable') parts = [t.serverFails];
  else {
    parts = [
      `${t.version} ${health.version}`,
      `${t.environment} ${health.environment.toUpperCase()}`,
      health.databaseWorks ? t.works : t.databaseFails,
    ];
  }

  return (
    <Section title={t.about}>
      <p role="status" className="wrap-anywhere text-soft">
        {parts.join(' · ')}
      </p>
    </Section>
  );
}