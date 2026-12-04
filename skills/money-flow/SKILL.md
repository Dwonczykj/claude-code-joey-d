---
name: money-flow
description: Build or refresh Joey's interactive money-flow.html (net wealth, monthly income less spending with day-by-day zoom, spending by type, payees, and separate company and rental-property accounts) from an Emma bank export plus screenshots of account balances. Use when Joey says "money flow", "/money-flow", "rebuild my finances page", "update my net wealth chart", or hands over a new Emma export or balance screenshots.
---

# Money flow

Turns an Emma bank export (`.xlsx`) and app screenshots of balances into one self-contained page, `money-flow.html`.

## Files

| Path | What | In git? |
|---|---|---|
| `scripts/build.py` | Reads the export, sorts each row into a bucket, writes the page | yes |
| `scripts/template.html` | The page (Chart.js 4.4.1 from cdnjs); `{{text}}`, `__CFG__` and `__DATA__` are filled by build.py | yes |
| `config.example.json` | Shape of the config, with dummy values | yes |
| `private/config.json` | Joey's real rules, labels, gaps and balances | **no** |
| `.env` | `EMMA_SHEET_URL`: the Google Sheet Joey keeps his Emma export in, kept current | **no** |
| `private/builds/<date>/` | Each build: `manifest.md` (input paths, facts given), `screenshots/`, `money-flow.html` | **no** |

Everything under `private/` holds personal finance data. Never copy it into a tracked file, a commit, a PR or an outside service.

## Steps

1. **Start from the last build.** List `private/builds/` and read the newest `manifest.md` and `private/config.json`. If neither exists, copy `config.example.json` to `private/config.json`.
2. **Ask for inputs**, in one message, offering the last build's values as defaults:
   - the new Emma export. First read `EMMA_SHEET_URL` from `.env`: that sheet is kept up to date, so download it as xlsx (google-workspace skill, or the browser pane at `<url minus /edit…>/export?format=xlsx`) into `private/builds/<date>/` and use that path. Only if `.env` is missing or the download fails, ask for a file (Emma app → Settings → Export data → xlsx). Never copy the URL into a tracked file;
   - screenshots of each account's balance today (savings, ISAs, brokers, current accounts, credit card owed);
   - anything that changed: loans owed to or by Joey, house value and mortgage, new payees to reclassify, accounts to split out, months known to be missing.
   Read every screenshot and type the figures into `balances` in `private/config.json`. Update `balances_date`, `lastMonthData` (last month in the export), `page.lastMonth` (last full month) and the export path.
3. **Check the export before building.** Count rows per account per month; any month where an account drops to near zero is a gap. Put gap months in `page.gap` and missing salary stretches in `page.payGap`, and tell Joey which account to download a statement for.
4. **Build.** Set up a venv once (`python3 -m venv <scratch>/venv && <scratch>/venv/bin/pip install pandas openpyxl`), then:
   `<scratch>/venv/bin/python -I scripts/build.py private/config.json private/builds/<YYYY-MM-DD>/money-flow.html`
   The script fails loudly if a `{{placeholder}}` in the template has no text in the config.
5. **Look at it.** Serve the build folder with `python3 -m http.server <port> --bind 127.0.0.1` (the browser pane refuses `file://`), check there are no console errors and every chart draws, then stop the server.
6. **Record the build.** Write `private/builds/<date>/manifest.md`: input paths, screenshots copied into `screenshots/` (temp folders get cleared), facts Joey gave, known gaps, today's total. Copy the html to wherever Joey wants it.

## How rows are sorted (build.py)

In order, first match wins:
1. `overrides` (payee regex, optional `category`, `max_amount`, `from`/`to` dates). `bucket: null` leaves the row out.
2. `patterns.property` → Property (house buys, sales, works; hidden from spending by default).
3. `patterns.investments` or Emma category Investments/Crypto → Investments (saving, not spending).
4. `patterns.card_repayment`, or Emma category Excluded/Transfer → left out.
5. Income: `patterns.self` → left out (own transfers); `patterns.rent` or Rental Income → Rent; ≥ `oneoff_min` or `patterns.oneoff` → One-off income; else Pay & work.
6. Emma "General" paid to `patterns.self` → left out. Otherwise Emma's category maps to one of 8 spending types.

Accounts in `groups` (1 = company, 2 = rental property) get their own charts and stay out of personal numbers. Net wealth works back from `balances` using personal and group-2 flows.

## Lessons from the first build (2026-12-03)

- Emma silently drops Revolut rows for months at a time, including salary. Always run step 3; a "loss" in a gap month is usually missing pay.
- Card payoffs show up as transfers from Revolut to Lloyds and as "PAYMENT RECEIVED" on the card; both must stay out, or spending counts twice.
- Ask before treating big one-off payments as spending; several turned out to be house works or loans.
