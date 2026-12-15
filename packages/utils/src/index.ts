/**
 * undefined 값을 가진 키를 제거한다.
 * 남는 키가 없으면 `undefined` 를 반환한다. (PATCH body 등에서 "보낼 것 없음"을 표현하기 위함)
 */
export function stripUndefined<T extends Record<string, unknown>>(obj: T): Partial<T> | undefined {
  const entries = Object.entries(obj).filter(([, value]) => value !== undefined);
  return entries.length === 0 ? undefined : (Object.fromEntries(entries) as Partial<T>);
}

/**
 * numerator / denominator 를 퍼센트 문자열(소수 2자리)로 반환한다.
 * 분모가 0 이거나 계산할 수 없는 값이면 '-'.
 */
export function conversionRate(numerator: number, denominator: number): string {
  const rate = (numerator / denominator) * 100;
  if (denominator === 0 || !Number.isFinite(rate)) return '-';
  const fixed = rate.toFixed(2);
  return fixed === '-0.00' ? '0.00' : fixed;
}

/** Date 는 시각으로, 배열 / plain object 는 값(재귀)으로 비교한다. (0 과 -0, NaN 과 NaN 은 같다고 본다) */
export function isEqual(a: unknown, b: unknown): boolean {
  if (a === b || Object.is(a, b)) return true;
  if (a instanceof Date && b instanceof Date) return Object.is(a.getTime(), b.getTime());
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    // NOTE: every 는 빈 칸(sparse)을 건너뛰므로 인덱스로 직접 비교한다.
    for (let i = 0; i < a.length; i += 1) {
      if (i in a !== i in b || !isEqual(a[i], b[i])) return false;
    }
    return true;
  }
  const isPlain = (v: unknown): v is Record<string, unknown> => {
    if (typeof v !== 'object' || v === null) return false;
    const proto = Object.getPrototypeOf(v);
    return proto === Object.prototype || proto === null;
  };
  if (isPlain(a) && isPlain(b)) {
    const keys = Object.keys(a);
    return (
      keys.length === Object.keys(b).length &&
      keys.every((key) => Object.prototype.hasOwnProperty.call(b, key) && isEqual(a[key], b[key]))
    );
  }
  return false;
}

/** changedObject 중 object 와 값이 달라진 키만 남긴다. (폼 수정분만 PATCH 할 때) */
export function strippedUnchanged<T extends Record<string, unknown>>(
  object: Partial<T>,
  changedObject: T,
): Partial<T> {
  return Object.fromEntries(
    Object.entries(changedObject).filter(([key, value]) => !isEqual(object[key], value)),
  ) as Partial<T>;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
