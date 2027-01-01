import { useHealth } from '../health/HealthProvider';

// Building blocks is only for those who build the app, so PROD does not have it. The same build runs
// everywhere, and only the server knows where it is. While that is unknown, the answer is not 'yes'.
export function useBuildingBlocks(): 'yes' | 'no' | 'checking' {
  const health = useHealth();
  if (health === 'checking') return 'checking';
  return health !== 'unavailable' && health.environment !== 'prod' ? 'yes' : 'no';
}