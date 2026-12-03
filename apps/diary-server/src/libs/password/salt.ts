import { randomBytes } from 'crypto';

/** 암호학적으로 안전한 랜덤 salt */
export const generateSalt = (bytes = 16) => randomBytes(bytes).toString('hex');
