export interface ExampleProps {
    id: number;
    title: string;
    createdAt: Date;
}

/**
 * Domain model: 비즈니스 규칙(검증 등)은 여기에 둔다.
 */
export class Example {
    readonly id: number;

    readonly title: string;

    readonly createdAt: Date;

    private constructor(props: ExampleProps) {
        this.id = props.id;
        this.title = props.title;
        this.createdAt = props.createdAt;
    }

    static create(props: ExampleProps) {
        const title = props.title.trim();
        if (!title) throw new Error('title is required');
        if (title.length > 100) throw new Error('title is too long');
        return new Example({ ...props, title });
    }

    toJSON() {
        return {
            id: this.id,
            title: this.title,
            createdAt: this.createdAt.toISOString(),
        };
    }
}
