export interface UserProps {
    id: string;
    email: string;
    passwordHash: string;
    createdAt: Date;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PASSWORD_MIN = 8;
// NOTE: scrypt 비용이 입력 길이에 비례하므로 상한을 둔다. (긴 비밀번호로 CPU 를 태우는 공격 방지)
export const PASSWORD_MAX = 128;

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

/** 회원가입 입력 검증. 통과하면 정규화된 값을, 아니면 에러 메시지를 던진다. */
export function validateCredentials(
    email: unknown,
    password: unknown,
): { email: string; password: string } {
    if (typeof email !== 'string' || !EMAIL.test(normalizeEmail(email))) {
        throw new Error('email is invalid');
    }
    if (
        typeof password !== 'string' ||
        password.length < PASSWORD_MIN ||
        password.length > PASSWORD_MAX
    ) {
        throw new Error(
            `password must be ${PASSWORD_MIN}-${PASSWORD_MAX} characters`,
        );
    }
    return { email: normalizeEmail(email), password };
}

export class User {
    readonly id: string;

    readonly email: string;

    readonly passwordHash: string;

    readonly createdAt: Date;

    constructor(props: UserProps) {
        this.id = props.id;
        this.email = props.email;
        this.passwordHash = props.passwordHash;
        this.createdAt = props.createdAt;
    }

    /** NOTE: passwordHash 는 절대 응답에 포함하지 않는다. */
    toJSON() {
        return {
            id: this.id,
            email: this.email,
            createdAt: this.createdAt.toISOString(),
        };
    }
}
