type StorageType = 'local' | 'session';

let defaultStorage: StorageType = 'session';

/**
 * SSR / 프라이빗 모드 등 storage 접근이 막힌 환경에서도 터지지 않도록 lazy + try/catch로 감싼다.
 */
const getStorage = (type: StorageType): Storage | null => {
  try {
    return type === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
};

const TYPES: StorageType[] = ['local', 'session'];

export const storage = {
  setDefault(type: StorageType) {
    defaultStorage = type;
  },

  getItem(key: string, type: StorageType = defaultStorage) {
    return getStorage(type)?.getItem(key) ?? null;
  },

  setItem(key: string, value: string, type: StorageType = defaultStorage) {
    getStorage(type)?.setItem(key, value);
  },

  removeItem(key: string, type: StorageType = defaultStorage) {
    getStorage(type)?.removeItem(key);
  },

  clear(type: StorageType = defaultStorage) {
    getStorage(type)?.clear();
  },

  setItemAll(key: string, value: string) {
    TYPES.forEach((type) => getStorage(type)?.setItem(key, value));
  },

  removeItemAll(key: string) {
    TYPES.forEach((type) => getStorage(type)?.removeItem(key));
  },

  clearAll() {
    TYPES.forEach((type) => getStorage(type)?.clear());
  },
};
