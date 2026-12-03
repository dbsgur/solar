import { createHash, scryptSync, timingSafeEqual } from 'crypto';

/** 단순 SHA-512 해시 (비밀번호 저장용이 아님) */
export const generateHash = (str: string) =>
    createHash('sha512').update(str).digest('hex');

const KEY_LENGTH = 64;

/** 비밀번호 저장용 해시. `salt:hash` 형태로 반환한다. */
export const hashPassword = (password: string, salt: string) =>
    `${salt}:${scryptSync(password, salt, KEY_LENGTH).toString('hex')}`;

export const verifyPassword = (password: string, stored: string) => {
    const [salt, hash] = stored.split(':');
    if (!salt || !hash) return false;
    const expected = Buffer.from(hash, 'hex');
    const actual = scryptSync(password, salt, KEY_LENGTH);
    return (
        expected.length === actual.length && timingSafeEqual(expected, actual)
    );
};
