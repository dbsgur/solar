const MAX_LENGTH = 2000;

/**
 * Domain: 일기 본문 검증 규칙
 */
export class Diary {
    readonly original: string;

    private constructor(original: string) {
        this.original = original;
    }

    static from(input: unknown): Diary {
        if (typeof input !== 'string' || !input.trim()) {
            throw new Error('diary is required');
        }
        if (input.length > MAX_LENGTH) {
            throw new Error(`diary must be at most ${MAX_LENGTH} characters`);
        }
        return new Diary(input.trim());
    }
}
