// Japanese era (wareki / nengo) <-> Gregorian conversion.
//
// Era boundaries: day-level boundaries are exact from Taisho onward.
// Meiji day boundaries are nominal: Japan used a lunisolar calendar
// until 1872, so day precision for early Meiji is conventional, and the
// era start below is the conventional 1868-01-01 used by most converters.

const ERAS = [
  { kanji: '令和', short: '令', name: 'Reiwa', letter: 'R', start: '2019-05-01', end: null, startYear: 2019 },
  { kanji: '平成', short: '平', name: 'Heisei', letter: 'H', start: '1989-01-08', end: '2019-04-30', startYear: 1989 },
  { kanji: '昭和', short: '昭', name: 'Showa', letter: 'S', start: '1926-12-25', end: '1989-01-07', startYear: 1926 },
  { kanji: '大正', short: '大', name: 'Taisho', letter: 'T', start: '1912-07-30', end: '1926-12-24', startYear: 1912 },
  { kanji: '明治', short: '明', name: 'Meiji', letter: 'M', start: '1868-01-01', end: '1912-07-29', startYear: 1868 },
];

export { ERAS };

function pad2(n) {
  return String(n).padStart(2, '0');
}

function isoOf(year, month, day) {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function isLeapYear(y) {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

export function isValidDate(year, month, day) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false;
  if (month < 1 || month > 12 || day < 1) return false;
  const max = month === 2 && isLeapYear(year) ? 29 : DAYS_IN_MONTH[month - 1];
  return day <= max;
}

/** Find an era by kanji name, single-kanji abbreviation, romaji name, or letter. */
export function findEra(token) {
  if (typeof token !== 'string') return null;
  const t = token.trim();
  for (const era of ERAS) {
    if (t === era.kanji || t === era.short || t === era.letter || t.toLowerCase() === era.name.toLowerCase()) {
      return era;
    }
  }
  return null;
}

/** The last valid year of an era (Reiwa: the current year). */
export function maxEraYear(era, now = new Date()) {
  if (era.end) return Number(era.end.slice(0, 4)) - era.startYear + 1;
  return now.getFullYear() - era.startYear + 1;
}

/**
 * Convert a wareki date to Gregorian.
 * month/day may be omitted for a year-only conversion.
 * Returns { year } or { year, month, day, iso }.
 * Throws RangeError on impossible era years / dates outside the era.
 */
export function toGregorian(eraToken, eraYear, month = null, day = null, now = new Date()) {
  const era = findEra(eraToken);
  if (!era) throw new RangeError(`unknown era: ${eraToken}`);
  if (!Number.isInteger(eraYear) || eraYear < 1) {
    throw new RangeError(`era year must be a positive integer, got: ${eraYear}`);
  }
  const max = maxEraYear(era, now);
  if (eraYear > max) {
    throw new RangeError(`${era.kanji}${eraYear}年 does not exist (${era.kanji} runs 1..${max})`);
  }
  const year = era.startYear + eraYear - 1;
  if (month === null || month === undefined) return { era, eraYear, year };
  if (!isValidDate(year, month, day)) {
    throw new RangeError(`invalid date: ${year}-${month}-${day}`);
  }
  const iso = isoOf(year, month, day);
  if (iso < era.start || (era.end && iso > era.end)) {
    throw new RangeError(`${iso} is not in ${era.kanji} (${era.start} .. ${era.end ?? 'present'})`);
  }
  return { era, eraYear, year, month, day, iso };
}

/**
 * Convert a Gregorian date to wareki.
 * Returns { era, eraYear, year, month, day, iso }.
 * Throws RangeError for invalid dates or dates before Meiji.
 */
export function fromGregorian(year, month, day) {
  if (!isValidDate(year, month, day)) {
    throw new RangeError(`invalid date: ${year}-${month}-${day}`);
  }
  const iso = isoOf(year, month, day);
  for (const era of ERAS) {
    if (iso >= era.start && (era.end === null || iso <= era.end)) {
      return { era, eraYear: year - era.startYear + 1, year, month, day, iso };
    }
  }
  throw new RangeError(`${iso} is before the start of Meiji (1868)`);
}

/** Format a wareki result, e.g. 令和5年11月28日 / 令和元年5月1日 / 令和5年. */
export function formatWareki(w, { gannen = true } = {}) {
  const yearPart = gannen && w.eraYear === 1 ? '元' : String(w.eraYear);
  let out = `${w.era.kanji}${yearPart}年`;
  if (w.month !== undefined && w.month !== null) {
    out += `${w.month}月${w.day}日`;
  }
  return out;
}

const KANJI_DATE_RE = /^((?:明治|大正|昭和|平成|令和)|[明大昭平令])(元|\d{1,3})年(?:(\d{1,2})月(?:(\d{1,2})日)?)?$/;
const LETTER_DATE_RE = /^([MTSHR])(\d{1,3})(?:[-/.](\d{1,2})(?:[-/.](\d{1,2}))?)?$/i;

/**
 * Parse a wareki string: 令和5年, 令和元年5月1日, 平31年4月30日, R5, H31-4-30.
 * Returns the toGregorian() result. Throws on unparseable input.
 */
export function parseWareki(str, now = new Date()) {
  const s = String(str).trim();
  let m = KANJI_DATE_RE.exec(s);
  if (m) {
    const eraYear = m[2] === '元' ? 1 : Number(m[2]);
    return toGregorian(m[1], eraYear, m[3] ? Number(m[3]) : null, m[4] ? Number(m[4]) : null, now);
  }
  m = LETTER_DATE_RE.exec(s);
  if (m) {
    return toGregorian(m[1].toUpperCase(), Number(m[2]), m[3] ? Number(m[3]) : null, m[4] ? Number(m[4]) : null, now);
  }
  throw new RangeError(`cannot parse as a wareki date: ${str}`);
}

const GREGORIAN_RE = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/;

/** Parse a Gregorian date string: 2023-11-28 or 2023/11/28. Returns fromGregorian() result. */
export function parseGregorian(str) {
  const m = GREGORIAN_RE.exec(String(str).trim());
  if (!m) throw new RangeError(`cannot parse as a Gregorian date (want YYYY-MM-DD): ${str}`);
  return fromGregorian(Number(m[1]), Number(m[2]), Number(m[3]));
}

/**
 * Convert a date string in either system to the other.
 * Returns { input, kind: 'wareki'|'gregorian', gregorian, wareki }
 * where gregorian is { year, month?, day?, iso? } and wareki is a
 * fromGregorian/toGregorian-style record usable with formatWareki().
 */
export function convert(str, now = new Date()) {
  const s = String(str).trim();
  if (GREGORIAN_RE.test(s)) {
    const w = parseGregorian(s);
    return {
      input: s,
      kind: 'gregorian',
      gregorian: { year: w.year, month: w.month, day: w.day, iso: w.iso },
      wareki: w,
    };
  }
  const g = parseWareki(s, now);
  let wareki;
  if (g.month !== undefined && g.month !== null) {
    wareki = fromGregorian(g.year, g.month, g.day);
  } else {
    wareki = { era: g.era, eraYear: g.eraYear };
  }
  const gregorian = { year: g.year };
  if (g.iso) {
    gregorian.month = g.month;
    gregorian.day = g.day;
    gregorian.iso = g.iso;
  }
  return { input: s, kind: 'wareki', gregorian, wareki };
}
