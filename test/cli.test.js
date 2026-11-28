import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const CLI = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'cli.js');

function run(args, input) {
  return spawnSync('node', [CLI, ...args], { encoding: 'utf8', input });
}

test('CLI converts wareki to ISO by default', () => {
  const out = execFileSync('node', [CLI, '令和5年11月28日'], { encoding: 'utf8' });
  assert.equal(out, '2023-11-28\n');
});

test('CLI converts Gregorian to wareki by default', () => {
  const out = execFileSync('node', [CLI, '2019-05-01'], { encoding: 'utf8' });
  assert.equal(out, '令和元年5月1日\n');
});

test('CLI --format json and --no-gannen', () => {
  const out = execFileSync('node', [CLI, '--format', 'json', '2023-11-28'], { encoding: 'utf8' });
  const parsed = JSON.parse(out);
  assert.equal(parsed.gregorian, '2023-11-28');
  assert.equal(parsed.wareki, '令和5年11月28日');
  assert.equal(parsed.era, 'Reiwa');
  const out2 = execFileSync('node', [CLI, '--no-gannen', '2019-05-01'], { encoding: 'utf8' });
  assert.equal(out2, '令和1年5月1日\n');
});

test('CLI handles multiple inputs and stdin', () => {
  const out = execFileSync('node', [CLI, 'R5', '1989-01-08'], { encoding: 'utf8' });
  assert.equal(out, '2023\n平成元年1月8日\n');
  const outStdin = execFileSync('node', [CLI, '-'], { encoding: 'utf8', input: '令和5年\n2020-01-01\n' });
  assert.equal(outStdin, '2023\n令和2年1月1日\n');
});

test('CLI exits 2 on an impossible date', () => {
  const res = run(['平成31年5月1日']);
  assert.equal(res.status, 2);
  assert.match(res.stderr, /not in 平成/);
});
