import { useState } from 'react';
import { useTexts } from '../../language/LanguageProvider';
import { Button } from '../../ui/Button';
import { Choice } from '../../ui/Choice';
import { Confirm } from '../../ui/Confirm';
import { FieldRow, SelectField, TextField } from '../../ui/Field';
import { Section } from '../../ui/Section';
import { sharedTexts } from '../../ui/texts';
import { buildingBlocksTexts } from './texts';

export function ButtonExamples() {
  const t = useTexts(buildingBlocksTexts);
  const shared = useTexts(sharedTexts);
  const [asking, setAsking] = useState(false);
  return (
    <Section title={t.buttons}>
      <div className="flex flex-wrap gap-3">
        <Button>{shared.save}</Button>
        <Button kind="other">{shared.cancel}</Button>
        <Button disabled>{t.notAvailable}</Button>
        <Button kind="danger" onClick={() => setAsking(true)}>
          {t.deleteExample}
        </Button>
      </div>
      {asking && (
        <Confirm
          title={t.confirmTitle}
          text={t.confirmText}
          action={t.deleteExample}
          onConfirm={() => {}}
          onClose={() => setAsking(false)}
        />
      )}
    </Section>
  );
}

export function ChoiceExample() {
  const t = useTexts(buildingBlocksTexts);
  const [period, setPeriod] = useState('month');
  return (
    <Section title={t.choice}>
      <Choice
        label={t.choice}
        options={[
          { value: 'month', label: t.month },
          { value: 'year', label: t.year },
          { value: 'all', label: t.all },
        ]}
        value={period}
        onChange={setPeriod}
      />
    </Section>
  );
}

export function FieldExamples() {
  const t = useTexts(buildingBlocksTexts);
  return (
    <Section title={t.fields}>
      <div className="flex w-full max-w-155 flex-col gap-4">
        <TextField label={t.asset} hint={t.assetHint} defaultValue="Global Index ETF" />
        <FieldRow>
          <SelectField label={t.account}>
            <option value="a">{t.brokerA}</option>
            <option value="b">{t.brokerB}</option>
          </SelectField>
          <TextField label={t.date} type="date" defaultValue="2026-12-15" />
        </FieldRow>
        <FieldRow>
          <TextField label={t.units} inputMode="decimal" defaultValue="0" error={t.unitsError} />
          <TextField label={t.price} inputMode="decimal" defaultValue="100" />
        </FieldRow>
      </div>
    </Section>
  );
}