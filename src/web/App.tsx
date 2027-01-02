import type { ComponentType } from 'react';
import type { RouteObject } from 'react-router';
import { CrashPage } from './app/CrashPage';
import { Layout } from './app/Layout';
import type { MenuItem } from './app/Menu';
import { NotFoundPage } from './app/NotFoundPage';
import { AccountPage } from './features/accounts/AccountPage';
import { AccountsPage } from './features/accounts/AccountsPage';
import { AccountsProvider } from './features/accounts/AccountsProvider';
import { AddAccountPage } from './features/accounts/AddAccountPage';
import { accountsTexts } from './features/accounts/texts';
import { BuildingBlocksPage } from './features/building-blocks/BuildingBlocksPage';
import { HealthProvider } from './features/health/HealthProvider';
import { HoldingsPage } from './features/holdings/HoldingsPage';
import { holdingsTexts } from './features/holdings/texts';
import { OverviewPage } from './features/overview/OverviewPage';
import { overviewTexts } from './features/overview/texts';
import { SettingsPage } from './features/settings/SettingsPage';
import { settingsTexts } from './features/settings/texts';
import { TransactionsPage } from './features/transactions/TransactionsPage';
import { transactionsTexts } from './features/transactions/texts';
import { LanguageProvider } from './language/LanguageProvider';

type PageAt = { path: string; page: ComponentType };

// What the menu shows, in this order. A new section is one line here.
const sections: (PageAt & MenuItem)[] = [
  { path: '/', title: overviewTexts.title, icon: 'overview', page: OverviewPage },
  { path: '/holdings', title: holdingsTexts.title, icon: 'holdings', page: HoldingsPage },
  {
    path: '/transactions',
    title: transactionsTexts.title,
    icon: 'transactions',
    page: TransactionsPage,
  },
  { path: '/accounts', title: accountsTexts.title, icon: 'accounts', page: AccountsPage },
  {
    path: '/settings',
    title: settingsTexts.title,
    icon: 'settings',
    aside: true,
    page: SettingsPage,
  },
];

// Pages that are opened from another page. A new one is one line here.
const pages: PageAt[] = [
  { path: '/accounts/new', page: AddAccountPage },
  { path: '/accounts/:id', page: AccountPage },
  { path: '/settings/building-blocks', page: BuildingBlocksPage },
  // Any other address.
  { path: '*', page: NotFoundPage },
];

export const routes: RouteObject[] = [
  {
    element: (
      <LanguageProvider>
        <HealthProvider>
          <AccountsProvider>
            <Layout sections={sections} />
          </AccountsProvider>
        </HealthProvider>
      </LanguageProvider>
    ),
    children: [
      {
        errorElement: <CrashPage />,
        children: [...sections, ...pages].map(({ path, page }) => ({ path, Component: page })),
      },
    ],
  },
];