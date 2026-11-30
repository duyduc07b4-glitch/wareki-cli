---
name: wareki-cli
description: Convert Japanese era (wareki) dates to Gregorian and back with real era-boundary validation, so impossible dates such as a Heisei date after Heisei ended are rejected instead of silently misconverted. Use when cleaning Japanese documents, forms, pension records or legacy data that contain era dates in kanji, single-kanji or letter form, including batch conversion from stdin and JSON output. Never use it for Gregorian year-only input, for wareki years beyond the current Reiwa year, or where day-exact early-Meiji dates matter, since those boundaries are nominal.
---

# wareki-cli

`wareki-cli` converts Japanese era dates to Gregorian and
back — and validates against the real era boundaries, so it
rejects impossible dates instead of returning
plausible-looking wrong answers. Naive year math fails on
real documents: Heisei ended on 2019-04-30, so
`平成31年5月1日` does not exist (that day is `令和元年5月1日`);
`昭和64年` lasted exactly seven days; and year 1 of an era is
written `元年`, not `1年`, which digit-expecting parsers miss.
All five eras from Meiji to Reiwa are supported, at
day-level accuracy from Taisho onward.

Requires Node.js ≥ 18. Zero dependencies, fully offline. Not
on npm — run it in place from a clone of the repository (the
`npx wareki-cli` form in the README only works once the
package is published; from a clone use the `node src/cli.js`
form below).

## When to use

- Converting era dates found in Japanese government forms,
  pension records, invoices or legacy databases, in either
  direction.
- Cleaning a list of dates in bulk — pipe one date per line
  on stdin with `-` as the argument.
- Feeding dates into another program with `--format json`.
- Validating that an era date could actually have existed
  before trusting it downstream.

## When NOT to use

- Gregorian year-only input — a bare year such as 2019 is
  ambiguous (both Heisei 31 and Reiwa 1), so a full
  Gregorian date is required in that direction.
- Wareki years beyond the current Reiwa year — they are
  rejected, not extrapolated.
- Day-exact early-Meiji work — Japan used a lunisolar
  calendar until 1872, so Meiji day boundaries are the
  conventional nominal mapping, not historical day truth.

## Commands

Run from the repository clone:

```bash
node src/cli.js 令和5年11月28日        # => 2023-11-28
node src/cli.js 2019-05-01             # => 令和元年5月1日
node src/cli.js R5                     # => 2023
node src/cli.js H31-4-30               # => 2019-04-30
node src/cli.js --format json 2023-11-28
# {"input":"2023-11-28","gregorian":"2023-11-28","wareki":"令和5年11月28日","era":"Reiwa","eraYear":5}
node src/cli.js --no-gannen 2019-05-01 # => 令和1年5月1日
printf 'R5\n2023-11-28\n' | node src/cli.js -   # batch from stdin
node src/cli.js -h                     # help
node src/cli.js -v                     # version (0.1.0)
```

Accepted input: kanji full dates and year-only forms
(`令和5年11月28日`, `令和元年5月1日`, `平成31年`), single-kanji
eras (明・大・昭・平・令), letter eras (`R5`, `H31-4-30`,
`S64`; letters M/T/S/H/R), and Gregorian dates
(`2023-11-28`, `2023/11/28`). Several dates can be passed as
several arguments.

Exit codes: `0` ok; `2` usage or conversion error, with the
message on stderr.

## Verified behavior (smoke-tested 30/11/2026, fictional data)

- `令和5年11月28日` converted to `2023-11-28`; `2019-05-01`
  converted back to `令和元年5月1日` (元年 for year 1);
  `--no-gannen` printed `令和1年5月1日` instead.
- `R5` gave `2023`, `H31-4-30` gave `2019-04-30`, and
  `昭和64年1月7日` — the last valid day of Showa 64 — gave
  `1989-01-07`.
- `--format json` printed exactly the object shown above;
  `--format wareki` and `--format iso` forced each output
  system regardless of the input system.
- `平成31年5月1日` was rejected with exit 2 and the message
  `2019-05-01 is not in 平成 (1989-01-08 .. 2019-04-30)`;
  `昭和64年1月8日` was rejected the same way; unparseable
  input also exited 2.
- Piping three dates through stdin with `-` printed the
  three conversions in order and exited 0.
- Library calls verified: `toGregorian('平成', 31, 4, 30)`
  returned 2019-04-30, `formatWareki(fromGregorian(1989, 1, 7))`
  returned `昭和64年1月7日`, `parseWareki('R5').year` returned
  2023, and `toGregorian('平成', 31, 5, 1)` threw a
  `RangeError`.

## Library use

```js
import { toGregorian, fromGregorian, formatWareki, parseWareki } from './src/wareki.js';

toGregorian('平成', 31, 4, 30).iso;        // '2019-04-30'
formatWareki(fromGregorian(1989, 1, 7));   // '昭和64年1月7日'
parseWareki('R5').year;                    // 2023
toGregorian('平成', 31, 5, 1);             // throws RangeError — no such date
```

## Limitations

Honest list:

- Day-level boundaries are exact from Taisho onward;
  Meiji day boundaries are nominal (lunisolar calendar
  until 1872).
- Wareki years beyond the current Reiwa year are rejected.
- Gregorian input needs a full date — year-only Gregorian
  years are ambiguous and refused.
