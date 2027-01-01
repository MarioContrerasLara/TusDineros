import type { ReactNode } from 'react';
import { useFormat } from '../../language/format';
import { useTexts } from '../../language/LanguageProvider';
import { Button } from '../../ui/Button';
import { EmptyState } from '../../ui/EmptyState';
import { Facts } from '../../ui/Facts';
import { Gain, PercentageGain } from '../../ui/Gain';
import { List, ListRow } from '../../ui/List';
import { Loading } from '../../ui/Loading';
import { Message } from '../../ui/Message';
import { Section } from '../../ui/Section';
import { Table } from '../../ui/Table';
import { buildingBlocksTexts } from './texts';

export function MessageExamples() {
  const t = useTexts(buildingBlocksTexts);
  return (
    <Section title={t.messages}>
      <div className="flex w-full flex-col gap-3">
        <Message>{t.info}</Message>
        <Message kind="success">{t.success}</Message>
        <Message kind="error">{t.error}</Message>
      </div>
    </Section>
  );
}

const holdings = [
  ['Global Index ETF', 'etf', '3901.50', '4536.00', '634.50', '0.1626'],
  ['Europe Bond ETF', 'bondEtf', '2985.00', '2902.80', '-82.20', '-0.0275'],
  ['Northwind Index Fund', 'fund', '1600.00', '1788.14', '188.14', '0.1176'],
  ['Bitcoin', 'crypto', '909.00', '960.00', '51.00', '0.0561'],
] as const;

export function ListExamples() {
  const t = useTexts(buildingBlocksTexts);
  const format = useFormat();
  return (
    <div className="grid gap-6 md:grid-cols-2 md:gap-18">
      <Section title={t.investments}>
        <List>
          {holdings.map(([name, kind, , value, , percentage]) => (
            <ListRow
              key={name}
              title={name}
              text={t[kind]}
              end={format.amount(value)}
              endText={<PercentageGain percentage={percentage} />}
            />
          ))}
        </List>
      </Section>
      <Section title={t.transactions}>
        <List>
          <ListRow
            icon="out"
            title={holdings[0][0]}
            text={`${t.purchase}, ${format.date('2026-12-15')}`}
            end={format.gain('-213.80')}
          />
          <ListRow
            icon="in"
            title={t.deposit}
            text={format.date('2026-12-10')}
            end={format.gain('500')}
          />
        </List>
      </Section>
    </div>
  );
}

export function FactsExample() {
  const t = useTexts(buildingBlocksTexts);
  const format = useFormat();
  return (
    <Section title={t.facts}>
      <Facts
        facts={[
          [t.purchase, format.amount('212.80')],
          [t.feeName, format.amount('1')],
          [t.total, format.amount('213.80')],
        ]}
      />
    </Section>
  );
}

export function TableExample() {
  const t = useTexts(buildingBlocksTexts);
  const format = useFormat();
  return (
    <Section title={t.table}>
      <Table
        label={t.holdings}
        columns={[
          { title: t.asset },
          { title: t.cost, figures: true },
          { title: t.value, figures: true },
          { title: t.gain, figures: true },
        ]}
        rows={holdings.map(([name, kind, cost, value, gain, percentage]) => ({
          id: name,
          cells: [
            <>
              {name}
              <span className="block text-[0.8125rem] font-medium text-soft">{t[kind]}</span>
            </>,
            format.amount(cost),
            format.amount(value),
            <Gain amount={gain} percentage={percentage} />,
          ],
        }))}
        total={[
          t.total,
          format.amount('9395.50'),
          format.amount('10186.94'),
          <Gain amount="791.44" />,
        ]}
      />
    </Section>
  );
}

export function FormatExamples() {
  const t = useTexts(buildingBlocksTexts);
  const format = useFormat();
  const examples: [string, ReactNode][] = [
    [t.amount, format.amount('1234.5')],
    [t.gain, <Gain amount="791.44" />],
    [t.loss, <Gain amount="-82.20" />],
    [t.percentage, format.percentageGain('0.163')],
    [t.date, format.date('2027-01-31')],
    [t.longAmount, format.amount('12345678901234567890.12')],
  ];
  return (
    <Section title={t.formats}>
      <dl className="flex flex-wrap gap-x-14 gap-y-5">
        {examples.map(([name, shown]) => (
          <div key={name} className="min-w-0">
            <dt className="text-soft">{name}</dt>
            <dd className="font-semibold wrap-anywhere">{shown}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}

export function EmptyExample() {
  const t = useTexts(buildingBlocksTexts);
  return (
    <>
      <Section title={t.loading}>
        <Loading />
      </Section>
      <Section title={t.empty}>
        <EmptyState title={t.noAccounts} text={t.noAccountsText}>
          <Button>{t.addAccount}</Button>
        </EmptyState>
      </Section>
    </>
  );
}