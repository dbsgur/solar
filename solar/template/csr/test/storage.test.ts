import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { storage } from '../src/app/libs/storage';

/** 브라우저 Storage 의 최소 구현 */
class MemoryStorage {
  private map = new Map<string, string>();

  getItem(key: string) {
    return this.map.get(key) ?? null;
  }

  setItem(key: string, value: string) {
    this.map.set(key, String(value));
  }

  removeItem(key: string) {
    this.map.delete(key);
  }

  clear() {
    this.map.clear();
  }
}

const g = globalThis as { window?: unknown };
let local: MemoryStorage;
let session: MemoryStorage;

beforeEach(() => {
  local = new MemoryStorage();
  session = new MemoryStorage();
  g.window = { localStorage: local, sessionStorage: session };
  storage.setDefault('session');
});

afterEach(() => {
  delete g.window;
});

describe('storage', () => {
  it('uses sessionStorage by default and localStorage on request', () => {
    storage.setItem('a', '1');
    storage.setItem('b', '2', 'local');
    assert.equal(session.getItem('a'), '1');
    assert.equal(local.getItem('b'), '2');
    assert.equal(storage.getItem('b'), null);
    assert.equal(storage.getItem('b', 'local'), '2');
  });

  it('setDefault() changes the default storage', () => {
    storage.setDefault('local');
    storage.setItem('a', '1');
    assert.equal(local.getItem('a'), '1');
  });

  it('*All() helpers touch both storages', () => {
    storage.setItemAll('t', 'x');
    assert.equal(local.getItem('t'), 'x');
    assert.equal(session.getItem('t'), 'x');
    storage.removeItemAll('t');
    assert.equal(local.getItem('t'), null);
    assert.equal(session.getItem('t'), null);
  });

  it('does not throw when storage access is blocked (private mode, sandboxed iframe)', () => {
    g.window = {
      get localStorage(): Storage {
        throw new DOMException('denied', 'SecurityError');
      },
      get sessionStorage(): Storage {
        throw new DOMException('denied', 'SecurityError');
      },
    };
    assert.doesNotThrow(() => storage.setItem('a', '1'));
    assert.equal(storage.getItem('a'), null);
    assert.doesNotThrow(() => storage.clearAll());
  });

  it('does not throw outside the browser (no window)', () => {
    delete g.window;
    assert.equal(storage.getItem('a'), null);
  });
});
