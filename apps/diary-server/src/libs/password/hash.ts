import { createHash, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt) as (
    password: string,
    salt: string,
    keylen: number,
) => Promise<Buffer>;

/** 단순 SHA-512 해시 (비밀번호 저장용이 아님) */
export const generateHash = (str: string) =>
    createHash('sha512').update(str).digest('hex');

const KEY_LENGTH = 64;

/**
 * 비밀번호 저장용 해시. `salt:hash` 형태로 반환한다.
 * NOTE: scrypt 는 일부러 느린 연산이라 sync 버전은 이벤트 루프를 막는다. async 로 libuv 스레드풀에서 돌린다.
 */
export const hashPassword = async (password: string, salt: string) =>
    `${salt}:${(await scryptAsync(password, salt, KEY_LENGTH)).toString('hex')}`;

export const verifyPassword = async (password: string, stored: string) => {
    const [salt, hash] = stored.split(':');
    if (!salt || !hash) return false;
    const expected = Buffer.from(hash, 'hex');
    const actual = await scryptAsync(password, salt, KEY_LENGTH);
    return (
        expected.length === actual.length && timingSafeEqual(expected, actual)
    );
};
