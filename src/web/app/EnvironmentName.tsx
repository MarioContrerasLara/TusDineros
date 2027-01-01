import { useHealth } from '../features/health/HealthProvider';
import { useTexts } from '../language/LanguageProvider';
import { appTexts } from './texts';

// Always visible except in PROD, so that nobody mistakes a test copy for the real one.
export function EnvironmentName() {
  const t = useTexts(appTexts);
  const health = useHealth();
  if (health === 'checking') return null;
  if (health === 'unavailable') return t.unknownEnvironment;
  if (health.environment === 'prod') return null;
  return `${t.environment} ${health.environment.toUpperCase()}`;
}