import type { ReactNode } from 'react';
import { useTexts } from '../../language/LanguageProvider';
import { Facts } from '../../ui/Facts';
import { Section } from '../../ui/Section';
import { useHealth } from './HealthProvider';
import { healthTexts } from './texts';

// Which version runs where, and whether it works.
export function HealthStatus() {
  const t = useTexts(healthTexts);
  const health = useHealth();

  const works = <span className="text-gain">{t.works}</span>;
  const fails = <span className="text-loss">{t.fails}</span>;

  let facts: [string, ReactNode][];
  if (health === 'checking') facts = [[t.server, t.checking]];
  else if (health === 'unavailable') facts = [[t.server, fails]];
  else {
    facts = [
      [t.environment, health.environment.toUpperCase()],
      [t.version, health.version],
      [t.server, works],
      [t.database, health.databaseWorks ? works : fails],
    ];
  }

  return (
    <Section title={t.about}>
      <div role="status" className="w-full">
        <Facts facts={facts} />
      </div>
    </Section>
  );
}