#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { convert, formatWareki } from './wareki.js';

const VERSION = '0.1.0';

const HELP = `wareki-cli ${VERSION} — convert Japanese era (wareki) dates to Gregorian and back.

Usage:
  wareki-cli [options] <date> [date ...]
  wareki-cli -                  read dates from stdin, one per line

Input formats:
  Wareki:     令和5年11月28日   令和元年5月1日   平31年4月30日   令和5年
              R5   H31-4-30   (letters: M=Meiji T=Taisho S=Showa H=Heisei R=Reiwa)
  Gregorian:  2023-11-28   2023/11/28

Options:
  --format <iso|wareki|json>  Output format (default: the "other" system)
  --no-gannen                 Print 令和1年 instead of 令和元年
  -h, --help                  Show this help
  -v, --version               Show version

Exit codes: 0 = ok, 2 = usage or conversion error.

Examples:
  $ wareki-cli 令和5年11月28日
  2023-11-28
  $ wareki-cli 2019-05-01
  令和元年5月1日
  $ wareki-cli R5
  2023
`;

function render(result, format, gannen) {
  if (format === 'json') {
    const g = result.gregorian;
    const w = result.wareki;
    return JSON.stringify({
      input: result.input,
      gregorian: g.iso ?? String(g.year),
      wareki: formatWareki(w, { gannen }),
      era: w.era.name,
      eraYear: w.eraYear,
    });
  }
  if (format === 'iso') {
    const g = result.gregorian;
    return g.iso ?? String(g.year);
  }
  if (format === 'wareki') {
    return formatWareki(result.wareki, { gannen });
  }
  // default: the "other" system
  return result.kind === 'wareki' ? render(result, 'iso', gannen) : formatWareki(result.wareki, { gannen });
}

function main(argv) {
  const args = argv.slice(2);
  if (args.includes('-h') || args.includes('--help')) {
    process.stdout.write(HELP);
    return 0;
  }
  if (args.includes('-v') || args.includes('--version')) {
    process.stdout.write(`${VERSION}\n`);
    return 0;
  }
  let format = null;
  let gannen = true;
  const inputs = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--format') {
      format = args[++i];
      if (!['iso', 'wareki', 'json'].includes(format)) {
        process.stderr.write(`error: --format must be iso, wareki or json\n`);
        return 2;
      }
    } else if (a === '--no-gannen') {
      gannen = false;
    } else if (a.startsWith('--')) {
      process.stderr.write(`error: unknown option: ${a}\n`);
      return 2;
    } else {
      inputs.push(a);
    }
  }
  let lines = inputs;
  if (inputs.length === 1 && inputs[0] === '-') {
    lines = readFileSync(0, 'utf8').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  }
  if (lines.length === 0) {
    process.stderr.write(HELP);
    return 2;
  }
  let failed = false;
  for (const line of lines) {
    try {
      process.stdout.write(`${render(convert(line), format, gannen)}\n`);
    } catch (err) {
      process.stderr.write(`error: ${line}: ${err.message}\n`);
      failed = true;
    }
  }
  return failed ? 2 : 0;
}

process.exit(main(process.argv));
