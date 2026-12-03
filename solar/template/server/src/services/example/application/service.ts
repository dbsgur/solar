import { Inject, Service } from 'typedi';
import { HttpError } from '../../../middlewares';
import { ExampleRepository } from '../infrastructure/repository';

/**
 * Application: 유스케이스 단위의 흐름을 조합한다.
 */
@Service()
export class ExampleService {
    @Inject()
    private exampleRepository!: ExampleRepository;

    list() {
        return this.exampleRepository.findAll();
    }

    get(id: number) {
        const example = this.exampleRepository.findById(id);
        if (!example) throw new HttpError(404, `example ${id} not found`);
        return example;
    }

    create(title: unknown) {
        if (typeof title !== 'string') {
            throw new HttpError(400, 'title must be a string');
        }
        try {
            return this.exampleRepository.save(title);
        } catch (error) {
            throw new HttpError(400, (error as Error).message);
        }
    }
}
