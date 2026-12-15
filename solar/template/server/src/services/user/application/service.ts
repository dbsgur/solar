import { randomUUID } from 'node:crypto';
import { Inject, Service } from 'typedi';
import { config } from '../../../config';
import {
    generateSalt,
    hashPassword,
    signToken,
    verifyPassword,
} from '../../../libs';
import { HttpError } from '../../../middlewares';
import {
    EMAIL_MAX,
    PASSWORD_MAX,
    User,
    normalizeEmail,
    normalizePassword,
    validateCredentials,
} from '../domain/model';
import { UserRepository } from '../infrastructure/repository';

export interface AuthResult {
    user: User;
    token: string;
}

// NOTE: 없는 이메일로 로그인해도 같은 시간이 걸리도록 더미 해시와 비교한다. (가입 여부 노출 방지)
const dummyHash = hashPassword('dummy-password', generateSalt());

@Service()
export class AuthService {
    @Inject()
    private users!: UserRepository;

    async signup(email: unknown, password: unknown): Promise<AuthResult> {
        let credentials: { email: string; password: string };
        try {
            credentials = validateCredentials(email, password);
        } catch (error) {
            throw new HttpError(400, (error as Error).message);
        }
        if (this.users.findByEmail(credentials.email)) {
            throw new HttpError(409, 'email already registered');
        }
        const passwordHash = await hashPassword(
            credentials.password,
            generateSalt(),
        );
        let user: User;
        try {
            // NOTE: hash 를 기다리는 사이 같은 이메일로 가입이 끝났을 수 있으므로 save 에서 한 번 더 막는다.
            user = this.users.save(
                new User({
                    id: randomUUID(),
                    email: credentials.email,
                    passwordHash,
                    createdAt: new Date(),
                }),
            );
        } catch {
            throw new HttpError(409, 'email already registered');
        }
        return this.issue(user);
    }

    async login(email: unknown, password: unknown): Promise<AuthResult> {
        const invalid = new HttpError(401, 'invalid email or password');
        if (
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            email.length > EMAIL_MAX ||
            normalizePassword(password).length > PASSWORD_MAX
        ) {
            throw invalid;
        }
        const user = this.users.findByEmail(normalizeEmail(email));
        const matches = await verifyPassword(
            normalizePassword(password),
            user?.passwordHash ?? (await dummyHash),
        );
        if (!user || !matches) throw invalid;
        return this.issue(user);
    }

    me(userId: string): User {
        const user = this.users.findById(userId);
        // NOTE: 토큰은 유효하지만 유저가 없는 경우(메모리 저장소 재시작 등)
        if (!user) throw new HttpError(401, 'Authentication required');
        return user;
    }

    private issue(user: User): AuthResult {
        return {
            user,
            token: signToken(
                user.id,
                config.authSecret,
                config.authTokenTtlSeconds,
            ),
        };
    }
}
