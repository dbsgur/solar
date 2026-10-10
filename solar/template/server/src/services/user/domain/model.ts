export interface UserProps {
    id: string;
    email: string;
    passwordHash: string;
    createdAt: Date;
}

// NOTE: 겹치는 수량자(`[^@]+\.[^@]+`)는 실패 시 O(n²) 백트래킹(ReDoS)이 생긴다. 도메인 라벨에서 `.` 를 빼서 겹치지 않게 한다.
const EMAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;
/** RFC 5321 상한. 정규식 전에 길이부터 자른다. */
export const EMAIL_MAX = 254;
export const PASSWORD_MIN = 8;
// NOTE: 비정상적으로 긴 입력을 거르기 위한 상한 (body 는 1MB 까지 허용되므로)
export const PASSWORD_MAX = 128;

export const normalizeEmail = (email: string) => email.trim().toLowerCase();
/** NOTE: 같은 비밀번호라도 입력기/OS 에 따라 NFC / NFD 로 들어올 수 있다. (한글 등) */
export const normalizePassword = (password: string) =>
    password.normalize('NFKC');

/** 회원가입 입력 검증. 통과하면 정규화된 값을, 아니면 에러 메시지를 던진다. */
export function validateCredentials(
    email: unknown,
    password: unknown,
): { email: string; password: string } {
    if (
        typeof email !== 'string' ||
        email.length > EMAIL_MAX ||
        !EMAIL.test(normalizeEmail(email))
    ) {
        throw new Error('email is invalid');
    }
    if (
        typeof password !== 'string' ||
        normalizePassword(password).length < PASSWORD_MIN ||
        normalizePassword(password).length > PASSWORD_MAX
    ) {
        throw new Error(
            `password must be ${PASSWORD_MIN}-${PASSWORD_MAX} characters`,
        );
    }
    return {
        email: normalizeEmail(email),
        password: normalizePassword(password),
    };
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
