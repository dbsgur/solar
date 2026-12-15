import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { questions } from '../questions';
import { normalizeAnswer, parseArgs, validateAnswers } from '../prompt/args';

const keys = questions.map((q) => q.key);
const byKey = (key: string) => questions.find((q) => q.key === key)!;

describe('parseArgs', () => {
  it('parses long, short and inline flags', () => {
    assert.deepEqual(parseArgs(['--name', 'web', '-t', 'csr', '--version=2.0.0'], keys), {
      name: 'web',
      renderType: 'csr',
      version: '2.0.0',
    });
  });

  it('keeps everything after the first "="', () => {
    assert.equal(parseArgs(['--name=a=b'], keys).name, 'a=b');
  });

  it('does not swallow the next flag as a value', () => {
    assert.throws(() => parseArgs(['--name', '--type', 'csr'], keys), /값이 필요/);
  });

  it('rejects unknown options and positional args', () => {
    assert.throws(() => parseArgs(['--nope', 'x'], keys), /알 수 없는 옵션/);
    assert.throws(() => parseArgs(['web'], keys), /알 수 없는 인자/);
  });

  it('supports --help', () => {
    assert.equal(parseArgs(['-h'], keys).help, 'true');
  });
});

describe('normalizeAnswer', () => {
  it('matches list choices case-insensitively', () => {
    assert.equal(normalizeAnswer(byKey('renderType'), 'server'), 'SERVER');
    assert.throws(() => normalizeAnswer(byKey('renderType'), 'foo'), /중 하나여야/);
  });

  it('validates the name (no scope / path / uppercase)', () => {
    assert.equal(normalizeAnswer(byKey('name'), 'my-app'), 'my-app');
    ['my.app', 'a_b', 'web2', 'my--app'].forEach((good) =>
      assert.equal(normalizeAnswer(byKey('name'), good), good),
    );
    // 경로 / 대문자 / 끝이나 연속된 구분자 / ~ (Docker 이미지명 불가) / 너무 긴 이름
    [
      '@scope/x',
      '../x',
      'MyApp',
      '',
      'a.',
      'my-app-',
      'a..b',
      'x~y',
      '-a',
      'a'.repeat(215),
    ].forEach((bad) => assert.throws(() => normalizeAnswer(byKey('name'), bad), Error, bad));
  });

  it('uses the default version only when empty', () => {
    assert.equal(normalizeAnswer(byKey('version'), ''), '1.0.0');
    assert.equal(normalizeAnswer(byKey('version'), '2.3.4'), '2.3.4');
    assert.throws(() => normalizeAnswer(byKey('version'), '1.0'));
  });
});

describe('validateAnswers', () => {
  it('fills defaults and normalizes', () => {
    assert.deepEqual(validateAnswers(questions, { name: 'api', renderType: 'server' }), {
      name: 'api',
      version: '1.0.0',
      renderType: 'SERVER',
    });
  });
});
