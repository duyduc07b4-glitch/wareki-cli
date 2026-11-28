import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  toGregorian,
  fromGregorian,
  parseWareki,
  parseGregorian,
  convert,
  formatWareki,
  findEra,
  isValidDate,
} from '../src/wareki.js';

test('era boundary: last day of Heisei / first day of Reiwa', () => {
  assert.equal(fromGregorian(2019, 4, 30).era.kanji, '平成');
  assert.equal(fromGregorian(2019, 4, 30).eraYear, 31);
  assert.equal(fromGregorian(2019, 5, 1).era.kanji, '令和');
  assert.equal(fromGregorian(2019, 5, 1).eraYear, 1);
});

test('era boundary: Showa 64 ends 1989-01-07, Heisei starts 1989-01-08', () => {
  assert.equal(formatWareki(fromGregorian(1989, 1, 7)), '昭和64年1月7日');
  assert.equal(formatWareki(fromGregorian(1989, 1, 8)), '平成元年1月8日');
});

test('era boundary: Meiji 45 / Taisho 1 and Taisho 15 / Showa 1', () => {
  assert.equal(formatWareki(fromGregorian(1912, 7, 29)), '明治45年7月29日');
  assert.equal(formatWareki(fromGregorian(1912, 7, 30)), '大正元年7月30日');
  assert.equal(formatWareki(fromGregorian(1926, 12, 24)), '大正15年12月24日');
  assert.equal(formatWareki(fromGregorian(1926, 12, 25)), '昭和元年12月25日');
});

test('toGregorian: full dates and year-only', () => {
  assert.equal(toGregorian('令和', 5, 11, 28).iso, '2023-11-28');
  assert.equal(toGregorian('平成', 31, 4, 30).iso, '2019-04-30');
  assert.equal(toGregorian('R', 1, 5, 1).iso, '2019-05-01');
  assert.deepEqual(toGregorian('昭和', 64).year, 1989);
});

test('toGregorian rejects dates outside the era', () => {
  assert.throws(() => toGregorian('平成', 31, 5, 1), RangeError); // Heisei ended 2019-04-30
  assert.throws(() => toGregorian('昭和', 64, 1, 8), RangeError); // that day is Heisei 1
  assert.throws(() => toGregorian('令和', 1, 4, 30), RangeError); // Reiwa starts 2019-05-01
});

test('toGregorian rejects impossible era years', () => {
  assert.throws(() => toGregorian('平成', 32), RangeError);
  assert.throws(() => toGregorian('昭和', 65), RangeError);
  assert.throws(() => toGregorian('大正', 16), RangeError);
  assert.throws(() => toGregorian('明治', 46), RangeError);
  assert.throws(() => toGregorian('平成', 0), RangeError);
});

test('fromGregorian rejects invalid dates and pre-Meiji dates', () => {
  assert.throws(() => fromGregorian(2023, 2, 29), RangeError);
  assert.throws(() => fromGregorian(1800, 1, 1), RangeError);
  assert.equal(isValidDate(2024, 2, 29), true);
  assert.equal(isValidDate(2023, 2, 29), false);
});

test('parseWareki: kanji, gannen, abbreviations, letter forms', () => {
  assert.equal(parseWareki('令和5年11月28日').iso, '2023-11-28');
  assert.equal(parseWareki('令和元年5月1日').iso, '2019-05-01');
  assert.equal(parseWareki('平31年4月30日').iso, '2019-04-30');
  assert.equal(parseWareki('R5').year, 2023);
  assert.equal(parseWareki('H31-4-30').iso, '2019-04-30');
  assert.equal(parseWareki('S64').year, 1989);
  assert.throws(() => parseWareki('来年3月'), RangeError);
});

test('parseGregorian and round-trip', () => {
  const w = parseGregorian('2023-11-28');
  assert.equal(formatWareki(w), '令和5年11月28日');
  assert.equal(formatWareki(w, { gannen: false }), '令和5年11月28日');
  assert.equal(formatWareki(parseGregorian('2019/05/01')), '令和元年5月1日');
});

test('convert auto-detects the input system', () => {
  const a = convert('令和5年11月28日');
  assert.equal(a.kind, 'wareki');
  assert.equal(a.gregorian.iso, '2023-11-28');
  const b = convert('2023-11-28');
  assert.equal(b.kind, 'gregorian');
  assert.equal(b.wareki.eraYear, 5);
  const c = convert('令和5年');
  assert.equal(c.gregorian.year, 2023);
  assert.equal(c.gregorian.iso, undefined);
});

test('findEra accepts kanji, short, romaji and letter tokens', () => {
  assert.equal(findEra('平成').name, 'Heisei');
  assert.equal(findEra('平').name, 'Heisei');
  assert.equal(findEra('heisei').name, 'Heisei');
  assert.equal(findEra('H').name, 'Heisei');
  assert.equal(findEra('江戸'), null);
});
