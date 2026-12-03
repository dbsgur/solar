import { Service } from 'typedi';
import { Example } from '../domain/model';

/**
 * Infrastructure: 저장소 구현. 지금은 메모리, 나중에 DB로 교체하면 된다.
 */
@Service()
export class ExampleRepository {
    private store = new Map<number, Example>();

    private sequence = 0;

    findAll(): Example[] {
        return [...this.store.values()];
    }

    findById(id: number): Example | undefined {
        return this.store.get(id);
    }

    save(title: string): Example {
        this.sequence += 1;
        const example = Example.create({
            id: this.sequence,
            title,
            createdAt: new Date(),
        });
        this.store.set(example.id, example);
        return example;
    }
}
