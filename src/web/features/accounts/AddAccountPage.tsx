import { useState } from 'react';
import { useNavigate } from 'react-router';
import { accountTypes, longestName, type AccountType } from '../../../domain/accounts';
import { listedInstitutions } from '../../../domain/institutions';
import { useTexts } from '../../language/LanguageProvider';
import { Choice } from '../../ui/Choice';
import { SelectField, TextField } from '../../ui/Field';
import { Page } from '../../ui/Page';
import { useAccounts } from './AccountsProvider';
import { addAccount, type Institution, type NewAccount } from './api';
import { useDescribe } from './describe';
import { AccountForm, LastFourField, lastFourIsFine, NameField } from './form';
import { NotLoaded } from './NotLoaded';
import { textFor } from './reasons';
import { accountsTexts } from './texts';

export function AddAccountPage() {
  const t = useTexts(accountsTexts);
  const { institutions } = useAccounts();
  return (
    <Page title={t.addAccount} closeTo="/accounts">
      {Array.isArray(institutions) ? <AddForm institutions={institutions} /> : <NotLoaded />}
    </Page>
  );
}

// The values of the list of banks: one the user has, a well-known one, or this.
const another = 'another';

function whereOf(bank: string, bankName: string): NewAccount['institution'] {
  if (bank === another) return { name: bankName.trim() };
  const [kind, id = ''] = bank.split('/');
  return kind === 'mine' ? { id } : { listed: id };
}

type Errors = { bank?: string; bankName?: string; lastFour?: string };

function AddForm({ institutions }: { institutions: Institution[] }) {
  const t = useTexts(accountsTexts);
  const { inOneLine, sorted, sortedInstitutions } = useDescribe();
  const { reload } = useAccounts();
  const navigate = useNavigate();

  const [bank, setBank] = useState('');
  const [bankName, setBankName] = useState('');
  const [type, setType] = useState<AccountType>('investments');
  const [chosenCash, setChosenCash] = useState<string>();
  const [name, setName] = useState('');
  const [lastFour, setLastFour] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [problem, setProblem] = useState<string>();
  const [sending, setSending] = useState(false);

  const mine = institutions.find(({ id }) => bank === `mine/${id}`);
  const cash = sorted((mine?.accounts ?? []).filter((a) => a.type === 'cash' && !a.closedAt));
  // Until the user chooses, it is the cash account that is already there.
  const paysFrom = chosenCash ?? cash[0]?.id ?? '';
  const others = listedInstitutions.filter(
    (listed) => !institutions.some((one) => one.listed === listed.id),
  );

  async function submit() {
    const found: Errors = {};
    if (!bank) found.bank = t.bankMissing;
    if (bank === another && !bankName.trim()) found.bankName = t.bankNameMissing;
    if (!lastFourIsFine(lastFour)) found.lastFour = t.lastFourShort;
    setErrors(found);
    setProblem(undefined);
    if (Object.keys(found).length) return;

    setSending(true);
    const result = await addAccount({
      institution: whereOf(bank, bankName),
      ...{ type, name, lastFour },
      cashAccountId: type === 'investments' && paysFrom ? paysFrom : null,
    });
    if (result === 'done') {
      await reload();
      // In place of the form, so that going back does not open it again.
      void navigate('/accounts', { replace: true });
    } else {
      setSending(false);
      setProblem(t[textFor(result.reason)]);
    }
  }

  return (
    <AccountForm
      {...{ errors, problem, sending }}
      fills
      button={t.addAccount}
      onSubmit={() => void submit()}
    >
      <SelectField
        label={t.bank}
        error={errors.bank}
        value={bank}
        onChange={(event) => {
          setBank(event.target.value);
          setChosenCash(undefined);
        }}
      >
        <option value="" disabled>
          {t.choose}
        </option>
        {institutions.length > 0 && (
          <optgroup label={t.yours}>
            {sortedInstitutions(institutions).map(({ id, name: shown }) => (
              <option key={id} value={`mine/${id}`}>
                {shown}
              </option>
            ))}
          </optgroup>
        )}
        <optgroup label={t.wellKnown}>
          {others.map(({ id, name: shown }) => (
            <option key={id} value={`listed/${id}`}>
              {shown}
            </option>
          ))}
        </optgroup>
        <option value={another}>{t.another}</option>
      </SelectField>
      {bank === another && (
        <TextField
          label={t.bankName}
          error={errors.bankName}
          maxLength={longestName}
          autoComplete="off"
          value={bankName}
          onChange={(event) => setBankName(event.target.value)}
        />
      )}
      <Choice
        inForm
        label={t.type}
        options={accountTypes.map((value) => ({ value, label: t[value] }))}
        value={type}
        onChange={setType}
      />
      {type === 'investments' && (
        <SelectField
          label={t.paysFrom}
          value={paysFrom}
          onChange={(event) => setChosenCash(event.target.value)}
        >
          {cash.map((account) => (
            <option key={account.id} value={account.id}>
              {inOneLine(account)}
            </option>
          ))}
          <option value="">{t.newCash}</option>
        </SelectField>
      )}
      <NameField type={type} value={name} onChange={setName} />
      <LastFourField value={lastFour} onChange={setLastFour} error={errors.lastFour} />
    </AccountForm>
  );
}