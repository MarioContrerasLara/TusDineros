import { isAccountType, isLastFour, longestName } from '../../../domain/accounts';
import { listedByName, nameOfListed } from '../../../domain/institutions';
import { Refused } from './refused';
import type { Changes, NewAccount, Where } from './store';

// The app's own forms check everything before sending it. So what arrives wrong here did not come
// from them, and the answer does not explain it.
const refuse = (): never => {
  throw new Refused(400, 'invalid');
};

type Fields = Record<string, unknown>;
const fields = (value: unknown): Fields =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as Fields) : refuse();

// A text that may be missing. Spaces around it do not count.
function optionalText(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') return refuse();
  return value.trim() || null;
}

function optionalName(value: unknown) {
  const name = optionalText(value);
  return name && name.length > longestName ? refuse() : name;
}

function optionalLastFour(value: unknown) {
  const lastFour = optionalText(value);
  return lastFour && !isLastFour(lastFour) ? refuse() : lastFour;
}

// One the user has, one of the list, or one of their own.
function whereOf(value: unknown): Where {
  const { id, listed, name } = fields(value);
  if (typeof id === 'string') return { id };
  if (typeof listed === 'string') {
    const known = nameOfListed(listed);
    return known ? { listed, name: known } : refuse();
  }
  const own = optionalName(name) ?? refuse();
  const same = listedByName(own);
  return same ? { listed: same, name: nameOfListed(same) ?? own } : { listed: null, name: own };
}

export function newAccount(body: unknown): NewAccount {
  const { institution, type, name, lastFour, cashAccountId } = fields(body);
  if (!isAccountType(type)) return refuse();
  return {
    where: whereOf(institution),
    type,
    name: optionalName(name),
    lastFour: optionalLastFour(lastFour),
    cashAccountId: optionalText(cashAccountId),
  };
}

// What is left out stays as it was.
export function changesOf(body: unknown): Changes {
  const given = fields(body);
  const changes: Changes = {};
  if ('name' in given) changes.name = optionalName(given.name);
  if ('lastFour' in given) changes.lastFour = optionalLastFour(given.lastFour);
  if ('institution' in given) changes.institution = optionalName(given.institution) ?? refuse();
  return changes;
}