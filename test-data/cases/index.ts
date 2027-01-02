// Every feature that has test data. A feature comes after the ones whose records it points to.
import type { Feature } from '../case.ts';
import { accounts } from './accounts.ts';
import { users } from './users.ts';

export const features: Feature[] = [users, accounts];