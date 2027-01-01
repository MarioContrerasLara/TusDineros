# Data model

Status: draft for review. Exact columns are settled in the feature that creates each table.

## Main idea

Every financial action is one **event** with one or more **entries**. Each entry says how much of one asset or currency entered (+) or left (−) one account.

Holdings, cost and gains are never stored as editable values. They are calculated from confirmed events.

## Tables

| Table | Main fields | Notes |
|---|---|---|
| `users` | Our own ID, login (email), base currency | Base currency is EUR for now |
| `institutions` | Owner, bank in the list or own **name** | The list of well-known banks is part of the code |
| `accounts` | Owner, institution, type, **name**, **last four characters**, cash account | Investments, cash or savings |
| `instruments` | ISIN or symbol, name, type, asset class, currency | Shared, or private to one user |
| `events` | Owner, type, date, status, source, **note** | Planned, confirmed or cancelled |
| `entries` | Owner, event, account, instrument *or* currency, quantity, role, unit price, exchange rate | Role: trade, fee, tax, income, transfer, opening or split |
| `prices` | Instrument, date, close, currency, source | One per instrument, day and source |
| `fx_rates` | Currency, date, rate to EUR | Daily |
| `imports` | Owner, platform, date, file fingerprint | Allows undo |
| `schedules` | Owner, instrument, account, amount, frequency | Creates planned events |

Fields in **bold** are encrypted by the app.

Type and asset class are separate because a bond ETF is an ETF *and* fixed income.

## Rules

1. Every private record has an owner. An entry cannot use another user's account.
2. Amounts and units are exact decimals stored as text. Rounding happens only for display.
3. An entry refers to either an instrument or a currency, never both.
4. Purchase fees increase the cost. Sale fees reduce the proceeds.
5. Sales use the oldest units first (FIFO).
6. A traspaso realises no gain. Cost and purchase dates move to the new fund.
7. A split changes units, not total cost or purchase dates.
8. Units can never go below zero. If they would, history is missing and the user is asked for an opening balance.
9. Foreign amounts keep the original currency and the exchange rate used.
10. Planned and cancelled events never affect holdings.

## Worked examples

**Please check these by hand.** Once approved, they become automated tests. All figures are invented.

### 1. Purchase with a fee

Buy 2 units at €100, with a €1 fee.

| Account | Asset | Quantity | Role |
|---|---|---|---|
| Broker | ETF | +2 | trade |
| Broker cash | EUR | −200 | trade |
| Broker cash | EUR | −1 | fee |

**Result:** 2 units, cost €201. Cash falls by €201.

### 2. Partial sale using FIFO

Buy 10 at €50, later buy 10 at €60, then sell 15 at €70 with a €1.50 fee.

- Proceeds: 15 × 70 − 1.50 = €1,048.50
- Cost of units sold: 10 × 50 + 5 × 60 = €800
- **Realised gain: €248.50**
- Remaining: 5 units, cost €300

### 3. Dividend with tax withheld

A gross dividend of €100, with €19 withheld.

| Account | Asset | Quantity | Role |
|---|---|---|---|
| Broker cash | EUR | +100 | income |
| Broker cash | EUR | −19 | tax |

**Result:** cash rises by €81. Units and cost do not change.

### 4. Purchase in US dollars

Buy 10 shares at $150 with a $1 fee. The rate is €1 = $1.25, paid from a euro account.

- Shares: 1,500 / 1.25 = €1,200
- Fee: 1 / 1.25 = €0.80
- **Cost: €1,200.80**

Later the price is $160 and the rate is €1 = $1.28. The value is 1,600 / 1.28 = €1,250, so the **unrealised gain is €49.20**.

### 5. Partial traspaso

Fund A was bought twice: 10 units at €80 in March 2024, and 10 units at €100 in March 2025. Move 15 units to Fund B when A is worth €120 and B is worth €60.

- Amount moved: 15 × 120 = €1,800, which buys 30 units of B
- Cost moved: 10 × 80 + 5 × 100 = €1,300

| Holding | Units | Cost | Purchase date kept |
|---|---|---|---|
| Fund B | 20 | €800 | March 2024 |
| Fund B | 10 | €500 | March 2025 |
| Fund A | 5 | €500 | March 2025 |

**Result:** realised gain €0. Total cost is still €1,800. Fund B has an unrealised gain of €500.

### 6. Split

Hold 10 units with a cost of €400, then a 4-for-1 split adds 30 units.

**Result:** 40 units, cost still €400, or €10 each.

## Open questions

1. **FIFO across brokers.** Spanish rules appear to treat identical assets as one pool, even across brokers. If confirmed, a sale at one broker could use the cost of units bought at another, so the broker view and the overall view could show different gains.
2. **Exchange rates.** Use the broker's rate when the file includes it, and a daily reference rate otherwise?
3. **Corrections.** Should editing an event keep its previous version?