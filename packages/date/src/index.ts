import dayjs, { Dayjs } from 'dayjs';
import timezone from 'dayjs/plugin/timezone';
import utc from 'dayjs/plugin/utc';

dayjs.extend(utc);
dayjs.extend(timezone);

/** `YYYY-MM-DD` */
export type CalendarDate = string;
/** ISO 8601 (UTC) */
export type DateTime = string;
export type DayOfWeek =
  | 'Sunday'
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'AnyDay';

const DAYS: Exclude<DayOfWeek, 'AnyDay'>[] = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];
const CALENDAR_DATE = /^(\d{4})-(\d{2})-(\d{2})/;
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

/*
 * NOTE: CalendarDate 는 "타임존이 없는 달력 날짜"다.
 * dayjs(date) 는 호스트 로컬 타임존으로 파싱하므로 서버/브라우저 타임존에 따라 결과가 달라질 수 있다.
 * 달력 연산은 전부 UTC 로 고정하고, 특정 타임존의 "순간(instant)"이 필요할 때만 timezone 을 받는다.
 */
function cal(date: CalendarDate): Dayjs {
  const match = CALENDAR_DATE.exec(date);
  if (!match) throw new RangeError(`Invalid CalendarDate: "${date}" (expected YYYY-MM-DD)`);
  const parsed = dayjs.utc(match[0]);
  if (!parsed.isValid() || parsed.format('YYYY-MM-DD') !== match[0]) {
    throw new RangeError(`Invalid CalendarDate: "${date}"`);
  }
  return parsed;
}

const toCalendarDate = (d: Dayjs): CalendarDate => d.format('YYYY-MM-DD');

/** 해당 instant 에서 timezone 의 UTC offset(ms). Intl 기반이라 DST 를 정확히 반영한다. */
function tzOffset(instant: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(new Date(instant));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const asUTC = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour'),
    get('minute'),
    get('second'),
  );
  return asUTC - Math.floor(instant / 1000) * 1000;
}

/** timezone 기준 해당 날짜 00:00 의 instant(ms) */
function zonedMidnight(date: CalendarDate, timeZone: string): number {
  const wallClock = cal(date).valueOf();
  let instant = wallClock - tzOffset(wallClock, timeZone);
  // NOTE: 첫 추정값이 DST 경계 반대편에 있을 수 있으므로 한 번 더 보정한다.
  instant = wallClock - tzOffset(instant, timeZone);
  return instant;
}

/** timezone 을 주면 해당 지역의 오늘, 없으면 호스트 로컬 기준 오늘 */
export function today(timeZone?: string): CalendarDate {
  if (!timeZone) return dayjs().format('YYYY-MM-DD');
  // en-CA 로케일은 YYYY-MM-DD 형식으로 포맷된다.
  return new Intl.DateTimeFormat('en-CA', { timeZone }).format(new Date());
}

export function startOfMonth(date: CalendarDate): CalendarDate {
  return toCalendarDate(cal(date).startOf('month'));
}

export function endOfMonth(date: CalendarDate): CalendarDate {
  return toCalendarDate(cal(date).endOf('month'));
}

export function nextCalendarDate(date: CalendarDate): CalendarDate {
  return addDays(date, 1);
}

/** 월 덧셈. 말일은 넘치지 않고 해당 월의 마지막 날로 맞춰진다. (1/31 + 1개월 = 2/29) */
export function addMonths(date: CalendarDate, count: number): CalendarDate {
  return toCalendarDate(cal(date).add(count, 'month'));
}

/** 같은 달의 dayOfMonth 일. 범위를 넘으면 1일 / 말일로 맞춘다. (2월에 31 -> 2월 말일) */
export function setDate(calendarDate: CalendarDate, dayOfMonth: number): CalendarDate {
  const base = cal(calendarDate);
  const clamped = Math.min(Math.max(1, Math.trunc(dayOfMonth)), base.daysInMonth());
  return toCalendarDate(base.date(clamped));
}

/** timezone 기준 해당 날짜의 시작 instant (DST 안전) */
export function startOfDay(date: CalendarDate, timeZone: string): Date {
  return new Date(zonedMidnight(date, timeZone));
}

/** timezone 기준 해당 날짜의 마지막 instant (다음 날 00:00 - 1ms, DST 안전) */
export function endOfDay(date: CalendarDate, timeZone: string): Date {
  return new Date(zonedMidnight(addDays(date, 1), timeZone) - 1);
}

/** Date of month */
export function date(date: CalendarDate): number {
  return cal(date).date();
}

export function format({
  date,
  format,
}: {
  date: CalendarDate;
  format:
    | 'YYYY-MM-DD'
    | 'MM/DD/YYYY'
    | 'YYYY-MM'
    | 'MMM, YYYY'
    | 'YYYYMMDD'
    | 'MM-DD-YYYY'
    | 'MMDDYY'
    | 'M/DD/YYYY'
    | 'MMDD'
    | 'MMMM YYYY'
    | 'MMMM, YYYY'
    | 'MMMM D'
    | 'MMMM'
    | 'MMMM-YYYY'
    | 'YYYY'
    | 'MM/YYYY'
    | 'MM/DD/YYYY(ddd)';
}): string {
  return cal(date).format(format);
}

/**
 * 달력상 월 차이. 일(day)은 무시한다.
 * @example differenceInMonths('2024-02-01', '2024-01-31') // 1
 */
export function differenceInMonths(dateLeft: CalendarDate, dateRight: CalendarDate): number {
  const left = cal(dateLeft);
  const right = cal(dateRight);
  return (left.year() - right.year()) * 12 + (left.month() - right.month());
}

export function addDays(calendarDate: CalendarDate, count: number): CalendarDate {
  return toCalendarDate(cal(calendarDate).add(count, 'day'));
}

/** 달력상 일 차이 (정수). 시간 부분은 무시한다. */
export function differenceInDays(dateLeft: CalendarDate, dateRight: CalendarDate): number {
  return Math.round((cal(dateLeft).valueOf() - cal(dateRight).valueOf()) / DAY_MS);
}

export function add(
  date: CalendarDate,
  count: number,
  unit: 'day' | 'week' | 'month' | 'year',
): CalendarDate {
  return toCalendarDate(cal(date).add(count, unit));
}

/**
 * instant(ISO 문자열, epoch ms) -> 해당 timezone 의 달력 날짜.
 * 이미 `YYYY-MM-DD` 인 값은 그대로 반환한다. (UTC 자정으로 해석돼 하루 밀리는 문제 방지)
 * timezone 을 생략하면 호스트 로컬 타임존을 쓴다.
 */
export function parse(date: string | number, timeZone?: string): CalendarDate {
  if (typeof date === 'string' && DATE_ONLY.test(date)) return toCalendarDate(cal(date));
  const instant = dayjs(date);
  if (!instant.isValid()) throw new RangeError(`Invalid date: "${date}"`);
  return (timeZone ? instant.tz(timeZone) : instant).format('YYYY-MM-DD');
}

/** timezone 기준 해당 날짜 00:00 의 ISO 문자열 */
export function toISOString(calendarDate: CalendarDate, timeZone: string): DateTime {
  return startOfDay(calendarDate, timeZone).toISOString();
}

export function isBefore(date1: CalendarDate, date2: CalendarDate): boolean {
  return cal(date1).isBefore(cal(date2));
}

/** @returns 0 (Sunday) to 6 (Saturday) */
export function dayOfWeek(date: CalendarDate): number {
  return cal(date).day();
}

export function toDayOfWeekString(date: CalendarDate): Exclude<DayOfWeek, 'AnyDay'> {
  return DAYS[dayOfWeek(date)];
}

/** 같은 주(일요일 시작)의 day 요일 날짜 */
export function day(date: CalendarDate, day: number): CalendarDate {
  return toCalendarDate(cal(date).day(day));
}

/**
 * initialDate 다음 날부터 dayOfWeeks 중 하나가 나올 때까지 남은 일수 (1~7).
 * - 같은 요일만 지정하면 다음 주 같은 요일이므로 7
 * - 'AnyDay' 가 포함되면 바로 다음 날이므로 1
 * - 빈 배열이면 매칭되는 날이 없으므로 7 (기존 동작 유지)
 */
export function nextDayDiff(initialDate: CalendarDate, dayOfWeeks: DayOfWeek[]): number {
  if (dayOfWeeks.includes('AnyDay')) return 1;
  const weekday = dayOfWeek(initialDate);
  for (let offset = 1; offset <= 7; offset += 1) {
    if (dayOfWeeks.includes(DAYS[(weekday + offset) % 7])) return offset;
  }
  return 7;
}
