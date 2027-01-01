// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { LanguageProvider } from '../language/LanguageProvider';
import { Gain, PercentageGain } from './Gain';

beforeEach(() => localStorage.setItem('language', 'en'));

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('a gain or a loss', () => {
  it.each([
    ['0.163', '▲ 16.3%', '+16.3%', 'text-gain'],
    ['-0.028', '▼ 2.8%', '−2.8%', 'text-loss'],
    ['0', '0.0%', '0.0%', ''],
    // Too small to be shown: no arrow and no colour for a zero.
    ['0.0001', '0.0%', '0.0%', ''],
  ])('%s is drawn as %s and read as %s', (percentage, drawn, read, colour) => {
    const { container } = render(
      <LanguageProvider>
        <PercentageGain percentage={percentage} />
      </LanguageProvider>,
    );
    const [seen, heard] = container.querySelectorAll('span > span');

    expect(seen?.textContent).toBe(drawn);
    expect(seen?.getAttribute('aria-hidden')).toBe('true');
    expect(heard?.textContent).toBe(read);
    expect(container.firstElementChild?.className.trim()).toBe(
      `whitespace-nowrap ${colour}`.trim(),
    );
  });

  it('shows the amount with its sign, and the percentage below', () => {
    render(
      <LanguageProvider>
        <Gain amount="-82.20" percentage="-0.0275" />
      </LanguageProvider>,
    );

    expect(screen.getByText('−€82.20').className).toContain('text-loss');
    expect(screen.getByText('▼ 2.8%')).toBeDefined();
  });
});