import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { loadInstitutions, type Institution } from './api';

type State = 'loading' | 'failed' | Institution[];
type Accounts = { institutions: State; reload: () => Promise<void> };

const AccountsContext = createContext<Accounts>({
  institutions: 'loading',
  reload: async () => {},
});

// Loaded once, when the app opens, because every section needs to know whether there are accounts.
// Call reload() after a change.
export function AccountsProvider({ children }: { children: ReactNode }) {
  const [institutions, setInstitutions] = useState<State>('loading');
  const reload = () => loadInstitutions().then(setInstitutions);

  useEffect(() => {
    void loadInstitutions().then(setInstitutions);
  }, []);

  return <AccountsContext value={{ institutions, reload }}>{children}</AccountsContext>;
}

export const useAccounts = () => useContext(AccountsContext);

// Whether the user has none yet. Not while that is unknown.
export function useNoAccounts() {
  const { institutions } = useAccounts();
  return Array.isArray(institutions) && institutions.length === 0;
}