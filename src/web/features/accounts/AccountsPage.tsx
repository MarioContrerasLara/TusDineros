import { useFormat } from '../../language/format';
import { useTexts } from '../../language/LanguageProvider';
import { LinkRow, List } from '../../ui/List';
import { Page } from '../../ui/Page';
import { Section } from '../../ui/Section';
import { useAccounts } from './AccountsProvider';
import { AddIcon, EmptySection } from './AddButton';
import type { Institution } from './api';
import { useDescribe } from './describe';
import { NotLoaded } from './NotLoaded';
import { accountsTexts } from './texts';

export function AccountsPage() {
  const t = useTexts(accountsTexts);
  const { institutions } = useAccounts();
  return (
    <Page title={t.title} action={<AddIcon />}>
      {!Array.isArray(institutions) ? (
        <NotLoaded />
      ) : institutions.length ? (
        <AccountList institutions={institutions} />
      ) : (
        <EmptySection title={t.empty} text={t.emptyText} />
      )}
    </Page>
  );
}

function AccountList({ institutions }: { institutions: Institution[] }) {
  const t = useTexts(accountsTexts);
  const format = useFormat();
  const { nameOf, detailsOf, sorted, sortedInstitutions } = useDescribe();

  const all = sortedInstitutions(institutions);
  const open = all
    .map(({ accounts, ...one }) => ({ ...one, accounts: accounts.filter((a) => !a.closedAt) }))
    .filter(({ accounts }) => accounts.length);
  const closed = all.flatMap(({ name, accounts }) =>
    sorted(accounts).flatMap((account) =>
      account.closedAt ? [{ account, where: name, when: account.closedAt }] : [],
    ),
  );

  return (
    <div className="flex max-w-155 flex-col gap-6">
      {open.map(({ id, name, accounts }) => (
        <Section key={id} title={name}>
          <List>
            {sorted(accounts).map((account) => (
              <LinkRow
                key={account.id}
                to={`/accounts/${account.id}`}
                title={nameOf(account)}
                text={detailsOf(account)}
              />
            ))}
          </List>
        </Section>
      ))}
      {closed.length > 0 && (
        <Section title={t.closed}>
          <List>
            {closed.map(({ account, where, when }) => (
              <LinkRow
                key={account.id}
                to={`/accounts/${account.id}`}
                title={nameOf(account)}
                text={`${where}, ${t.closedOn} ${format.moment(when)}`}
              />
            ))}
          </List>
        </Section>
      )}
    </div>
  );
}