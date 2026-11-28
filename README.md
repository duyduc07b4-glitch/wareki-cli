# wareki-cli

**Convert Japanese era (wareki / 年号） dates to Gregorian and back — with real era-boundary validation.**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
![Node](https://img.shields.io/badge/node-%3E%3D18-brightgreen)
![Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)

Japanese government forms, pension records, invoices and legacy databases are full of era dates: `平成31年4月30日`, `R5`, `昭和64年`. Converting them looks trivial — add a constant to the year — until it isn't:

- `平成31年5月1日` **does not exist**. Heisei ended on 2019-04-30; that day is `令和元年5月1日`. Naive year math silently produces a wrong date.
- `昭和64年` lasted exactly **7 days** (1989-01-01 – 1989-01-07).
- `令和元年` is year 1 written as 元年 — parsers that expect a digit fail on real documents.

`wareki-cli` converts in both directions and **rejects impossible dates** instead of returning plausible-looking wrong answers.

## Quick start

```sh
# no install
npx wareki-cli 令和5年11月28日
# => 2023-11-28

npx wareki-cli 2019-05-01
# => 令和元年5月1日

# or install
npm install -g wareki-cli
wareki-cli H31-4-30        # => 2019-04-30
wareki-cli R5              # => 2023
wareki-cli 平成31年5月1日   # => error: 2019-05-01 is not in 平成 ... (exit 2)
```

Batch conversion from stdin, one date per line:

```sh
cat dates.txt | wareki-cli -
```

Machine-readable output:

```sh
wareki-cli --format json 2023-11-28
# {"input":"2023-11-28","gregorian":"2023-11-28","wareki":"令和5年11月28日","era":"Reiwa","eraYear":5}
```

## Accepted input

| Form | Examples |
|---|---|
| Kanji full date | `令和5年11月28日`, `令和元年5月1日` |
| Kanji year only | `平成31年`, `令和5年` |
| Single-kanji era | `平31年4月30日`, `令5年` （明・大・昭・平・令） |
| Letter era | `R5`, `H31-4-30`, `S64` (M/T/S/H/R) |
| Gregorian | `2023-11-28`, `2023/11/28` |

## Options

| Flag | Description |
|---|---|
| `--format <iso\|wareki\|json>` | Output format (default: convert to the "other" system) |
| `--no-gannen` | Print `令和1年` instead of `令和元年` |
| `-h, --help` / `-v, --version` | Help / version |

Exit codes: `0` ok · `2` usage or conversion error (message on stderr).

## Library use

```js
import { toGregorian, fromGregorian, formatWareki, parseWareki } from 'wareki-cli/src/wareki.js';

toGregorian('平成', 31, 4, 30).iso;        // '2019-04-30'
formatWareki(fromGregorian(1989, 1, 7));   // '昭和64年1月7日'
parseWareki('R5').year;                    // 2023
toGregorian('平成', 31, 5, 1);             // throws RangeError — no such date
```

## Era table used

| Era | Letters | Starts | Ends |
|---|---|---|---|
| 明治 Meiji | M / 明 | 1868 | 1912-07-29 |
| 大正 Taisho | T / 大 | 1912-07-30 | 1926-12-24 |
| 昭和 Showa | S / 昭 | 1926-12-25 | 1989-01-07 |
| 平成 Heisei | H / 平 | 1989-01-08 | 2019-04-30 |
| 令和 Reiwa | R / 令 | 2019-05-01 | — |

## Known limitations

- Day-level boundaries are exact from Taisho onward. Meiji day boundaries are nominal: Japan used a lunisolar calendar until 1872, so a "day" in early Meiji is the conventional mapping used by most converters.
- Wareki years beyond the current Reiwa year are rejected.
- Gregorian input needs a full date (year-only Gregorian years are ambiguous — 2019 is both Heisei 31 and Reiwa 1).

## Roadmap

- v0.2 — `--era-info` reference output, 六曜/旧暦 notes where deterministic
- v0.3 — CSV column conversion mode for data-cleaning pipelines

## Contributing

Issues and pull requests are welcome. Please run `npm test` before submitting.

## License

[MIT](LICENSE)
