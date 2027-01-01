import { remember } from '../../app/remember';

// 'device' follows the phone or computer, also when it changes at night. It is the default.
export type Appearance = 'device' | 'light' | 'dark';

// The choice is an attribute of <html>, which the colours in styles.css follow. A script in
// index.html sets it when the page opens. Without the attribute, the device decides.
const page = document.documentElement;

export function currentAppearance(): Appearance {
  const chosen = page.dataset.appearance;
  return chosen === 'light' || chosen === 'dark' ? chosen : 'device';
}

export function changeAppearance(chosen: Appearance) {
  if (chosen === 'device') delete page.dataset.appearance;
  else page.dataset.appearance = chosen;
  remember('appearance', chosen);
}