import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import * as D from '../src';

const HOST_ZONES = ['UTC', 'Asia/Seoul', 'America/Los_Angeles', 'Europe/London'];
const TARGET_ZONES = [
  'Asia/Seoul',
  'America/Los_Angeles',
  'America/New_York',
  'Europe/Berlin',
  'Australia/Sydney',
  'UTC',
];

/** Intl 로 instant 를 timezone 의 "YYYY-MM-DD HH:mm:ss" 로 */
const wallClock = (instant: Date, timeZone: string) =>
  new Intl.DateTimeFormat('sv-SE', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).format(instant);

const everyDayOf2024 = () => {
  const days: string[] = [];
  for (let d = Date.UTC(2024, 0, 1); d < Date.UTC(2025, 0, 1); d += 86_400_000) {
    days.push(new Date(d).toISOString().slice(0, 10));
  }
  return days;
};

// NOTE: 호스트 타임존(process.env.TZ)을 바꿔가며 돌려야 로컬 파싱 버그가 드러난다.
HOST_ZONES.forEach((hostZone) => {
  describe(`host TZ=${hostZone}`, () => {
    it('startOfDay / endOfDay are exact for every day of 2024 (DST safe)', () => {
      process.env.TZ = hostZone;
      TARGET_ZONES.forEach((tz) => {
        everyDayOf2024().forEach((day) => {
          const start = D.startOfDay(day, tz);
          const end = D.endOfDay(day, tz);
          assert.equal(wallClock(start, tz), `${day} 00:00:00`, `start ${day} ${tz}`);
          assert.equal(
            wallClock(new Date(start.valueOf() - 1), tz).slice(0, 10),
            D.addDays(day, -1),
            `start-1ms ${day} ${tz}`,
          );
          assert.equal(wallClock(end, tz).slice(0, 10), day, `end ${day} ${tz}`);
          assert.equal(
            wallClock(new Date(end.valueOf() + 1), tz),
            `${D.addDays(day, 1)} 00:00:00`,
            `end+1ms ${day} ${tz}`,
          );
        });
      });
    });

    it('calendar arithmetic does not depend on host TZ', () => {
      process.env.TZ = hostZone;
      assert.equal(D.addDays('2024-03-10', 1), '2024-03-11');
      assert.equal(D.addDays('2024-12-31', 1), '2025-01-01');
      assert.equal(D.addMonths('2024-01-31', 1), '2024-02-29');
      assert.equal(D.startOfMonth('2024-02-15'), '2024-02-01');
      assert.equal(D.endOfMonth('2024-02-15'), '2024-02-29');
      assert.equal(D.dayOfWeek('2024-01-07'), 0);
      assert.equal(D.toDayOfWeekString('2024-01-08'), 'Monday');
      assert.equal(D.differenceInDays('2024-03-11', '2024-03-10'), 1);
      assert.equal(D.differenceInDays('2024-03-11T09:00:00', '2024-03-10'), 1);
      assert.equal(D.differenceInMonths('2024-02-01', '2023-11-30'), 3);
      assert.equal(D.format({ date: '2024-01-05', format: 'YYYYMMDD' }), '20240105');
      assert.equal(D.isBefore('2024-01-01', '2024-01-02'), true);
    });

    it('parse keeps date-only strings and converts instants per timezone', () => {
      process.env.TZ = hostZone;
      assert.equal(D.parse('2024-01-15'), '2024-01-15');
      assert.equal(D.parse('2024-01-15T20:00:00Z', 'Asia/Seoul'), '2024-01-16');
      assert.equal(D.parse('2024-01-15T05:00:00Z', 'America/Los_Angeles'), '2024-01-14');
      assert.equal(D.toISOString('2024-01-15', 'Asia/Seoul'), '2024-01-14T15:00:00.000Z');
    });
  });
});

describe('DST transitions at midnight', () => {
  // NOTE: 대부분의 지역은 02:00~03:00 에 바뀌지만, 아래 지역은 자정에 바뀐다.
  const CASES: [string, string, string][] = [
    // [timezone, 날짜, 그날 시작 시각(현지)] — 자정이 없는 날은 01:00 에 시작
    ['America/Santiago', '2024-09-08', '01:00:00'],
    ['America/Havana', '2024-03-10', '01:00:00'],
    ['America/Sao_Paulo', '2018-11-04', '01:00:00'],
    ['Atlantic/Azores', '2024-03-31', '01:00:00'],
    // 자정이 두 번 있는 날은 첫 번째 자정
    ['Asia/Amman', '2010-10-29', '00:00:00'],
    ['America/Santiago', '2024-04-07', '00:00:00'],
  ];

  CASES.forEach(([tz, day, startTime]) => {
    it(`${tz} ${day} starts at ${startTime} and touches the previous day`, () => {
      const start = D.startOfDay(day, tz);
      assert.equal(wallClock(start, tz), `${day} ${startTime}`);
      assert.equal(wallClock(new Date(start.valueOf() - 1), tz).slice(0, 10), D.addDays(day, -1));
      // 어제의 끝 + 1ms = 오늘의 시작 (겹치거나 빈 시간이 없음)
      assert.equal(D.endOfDay(D.addDays(day, -1), tz).valueOf() + 1, start.valueOf());
    });
  });
});

describe('edge cases', () => {
  it('setDate clamps to the month', () => {
    assert.equal(D.setDate('2024-02-10', 31), '2024-02-29');
    assert.equal(D.setDate('2024-02-10', 0), '2024-02-01');
    assert.equal(D.setDate('2024-04-30', 15), '2024-04-15');
  });

  it('date() reads the day from date-time strings too', () => {
    assert.equal(D.date('2024-01-05'), 5);
    assert.equal(D.date('2024-01-05T10:00'), 5);
    assert.equal(D.date('2024-01-05 10:00'), 5);
  });

  it('rejects invalid calendar dates instead of returning "Invalid Date"', () => {
    assert.throws(() => D.addDays('garbage', 1), RangeError);
    assert.throws(() => D.addDays('2024-02-30', 1), RangeError);
    assert.throws(() => D.parse('nope'), RangeError);
    // 끝에 쓰레기가 붙은 값 / 존재하지 않는 날짜의 date-time
    assert.throws(() => D.addDays('2024-01-150', 0), RangeError);
    assert.throws(() => D.addDays('2024-01-15garbage', 0), RangeError);
    assert.throws(() => D.parse('2024-02-30T00:00:00Z'), RangeError);
    assert.throws(() => D.parse('2024-13-01T00:00'), RangeError);
  });

  it('rejects non-integer counts', () => {
    assert.throws(() => D.addDays('2024-01-15', NaN), RangeError);
    assert.throws(() => D.addDays('2024-01-15', 1.5), RangeError);
    assert.throws(() => D.addMonths('2024-01-15', 0.5), RangeError);
    assert.throws(() => D.add('2024-01-15', Infinity, 'day'), RangeError);
    assert.throws(() => D.setDate('2024-01-15', NaN), RangeError);
  });

  it('nextDayDiff', () => {
    // 2024-01-08 = Monday
    assert.equal(D.nextDayDiff('2024-01-08', ['Wednesday']), 2);
    assert.equal(D.nextDayDiff('2024-01-08', ['Monday']), 7);
    assert.equal(D.nextDayDiff('2024-01-08', ['Sunday', 'Tuesday']), 1);
    assert.equal(D.nextDayDiff('2024-01-08', ['AnyDay']), 1);
    assert.equal(D.nextDayDiff('2024-01-08', []), 7);
  });

  it('today(tz) returns YYYY-MM-DD', () => {
    assert.match(D.today('Asia/Seoul'), /^\d{4}-\d{2}-\d{2}$/);
    assert.match(D.today(), /^\d{4}-\d{2}-\d{2}$/);
  });
});
