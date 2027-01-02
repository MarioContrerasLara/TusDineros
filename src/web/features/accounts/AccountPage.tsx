import { useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router';
import { longestName } from '../../../domain/accounts';
import { NotFoundPage } from '../../app/NotFoundPage';
import { useFormat } from '../../language/format';
import { useTexts } from '../../language/LanguageProvider';
import { Button } from '../../ui/Button';
import { Confirm } from '../../ui/Confirm';
import { Facts } from '../../ui/Facts';
import { TextField } from '../../ui/Field';
import { Message } from '../../ui/Message';
import { Page } from '../../ui/Page';
import { sharedTexts } from '../../ui/texts';
import { useAccounts } from './AccountsProvider';
import {
  changeAccount,
  closeAccount,
  deleteAccount,
  reopenAccount,
  type Account,
  type Institution,
  type Result,
} from './api';
import { useDescribe } from './describe';
import { AccountForm, LastFourField, lastFourIsFine, NameField } from './form';
import { NotLoaded } from './NotLoaded';
import { textFor } from './reasons';
import { accountsTexts } from './texts';

export function AccountPage() {
  const t = useTexts(accountsTexts);
  const { nameOf } = useDescribe();
  const { institutions } = useAccounts();
  const { id } = useParams();

  if (!Array.isArray(institutions)) {
    return (
      <Page title={t.title} closeTo="/accounts">
        <NotLoaded />
      </Page>
    );
  }
  const institution = institutions.find(({ accounts }) => accounts.some((one) => one.id === id));
  const account = institution?.accounts.find((one) => one.id === id);
  if (!institution || !account) return <NotFoundPage />;
  return (
    <Page title={nameOf(account)} closeTo="/accounts">
      {/* Another account starts with its own values, not with what was typed for this one. */}
      <Details key={account.id} {...{ institution, account }} />
    </Page>
  );
}

type Props = { institution: Institution; account: Account };
type Errors = { bankName?: string; lastFour?: string };

function Details({ institution, account }: Props) {
  const t = useTexts(accountsTexts);
  const shared = useTexts(sharedTexts);
  const format = useFormat();
  const { nameOf, inOneLine, sorted } = useDescribe();
  const { reload } = useAccounts();
  const navigate = useNavigate();

  const [bankName, setBankName] = useState(institution.name);
  const [name, setName] = useState(account.name ?? '');
  const [lastFour, setLastFour] = useState(account.lastFour ?? '');
  const [errors, setErrors] = useState<Errors>({});
  const [sending, setSending] = useState(false);
  const [asking, setAsking] = useState(false);
  // Next to the button that it belongs to.
  const [problem, setProblem] = useState<{ with: 'save' | 'rest'; text: string }>();

  const { accounts } = institution;
  const cash = accounts.find(({ id }) => id === account.cashAccountId);
  const own = !institution.listed;

  // Does one thing, and goes back to the list when it worked.
  async function run(where: 'save' | 'rest', action: Promise<Result>, deleting = false) {
    setSending(true);
    setProblem(undefined);
    const result = await action;
    if (result === 'done') {
      // A deleted account has no page any more, so the app leaves it before loading the accounts.
      if (!deleting) await reload();
      await navigate('/accounts', { replace: true });
      if (deleting) await reload();
      return;
    }
    setSending(false);
    // Only an open account stops closing its cash. Any account stops deleting it.
    const users = sorted(accounts).filter(
      (one) => one.cashAccountId === account.id && (deleting || !one.closedAt),
    );
    const why = textFor(result.reason);
    const text = t[why === 'cashInUse' && deleting ? 'cashInUseDelete' : why];
    setProblem({ with: where, text: text.replace('{names}', users.map(nameOf).join(', ')) });
  }

  function save() {
    const found: Errors = {};
    if (!bankName.trim()) found.bankName = t.bankNameMissing;
    if (!lastFourIsFine(lastFour)) found.lastFour = t.lastFourShort;
    setErrors(found);
    setProblem(undefined);
    if (Object.keys(found).length) return;
    void run('save', changeAccount(account.id, { name, lastFour, institution: bankName }));
  }

  const question = t.deleteQuestion.replace('{name}', nameOf(account));
  const facts: [string, ReactNode][] = [[t.type, t[account.type]]];
  if (!own) facts.unshift([t.bank, institution.name]);
  if (cash) facts.push([t.paysFrom, inOneLine(cash)]);
  if (account.closedAt) facts.push([t.closedSince, format.moment(account.closedAt)]);

  return (
    <>
      <Facts facts={facts} />
      <AccountForm
        {...{ errors, sending }}
        problem={problem?.with === 'save' ? problem.text : undefined}
        button={shared.save}
        onSubmit={save}
      >
        {own && (
          <TextField
            label={t.bankName}
            hint={accounts.length > 1 ? t.bankNameHint : undefined}
            error={errors.bankName}
            maxLength={longestName}
            autoComplete="off"
            value={bankName}
            onChange={(event) => setBankName(event.target.value)}
          />
        )}
        <NameField type={account.type} value={name} onChange={setName} />
        <LastFourField value={lastFour} onChange={setLastFour} error={errors.lastFour} />
      </AccountForm>
      <div className="mt-auto flex w-full max-w-155 flex-col gap-3 pt-4 md:mt-0">
        {problem?.with === 'rest' && <Message kind="error">{problem.text}</Message>}
        {account.closedAt ? (
          <Button
            kind="other"
            disabled={sending}
            onClick={() => void run('rest', reopenAccount(account.id))}
          >
            {t.reopenAccount}
          </Button>
        ) : (
          <>
            <p className="text-sm text-soft">{t.closeHint}</p>
            <Button
              kind="other"
              disabled={sending}
              onClick={() => void run('rest', closeAccount(account.id))}
            >
              {t.closeAccount}
            </Button>
          </>
        )}
        <Button kind="danger" disabled={sending} onClick={() => setAsking(true)}>
          {t.deleteAccount}
        </Button>
      </div>
      {asking && (
        <Confirm
          title={question}
          text={t.deleteText}
          action={t.deleteAccount}
          onConfirm={() => void run('rest', deleteAccount(account.id), true)}
          onClose={() => setAsking(false)}
        />
      )}
    </>
  );
}