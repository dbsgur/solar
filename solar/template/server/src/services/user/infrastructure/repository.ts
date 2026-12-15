import { Service } from 'typedi';
import { User } from '../domain/model';

/**
 * Infrastructure: 지금은 메모리 저장소. (재시작하면 사라짐)
 * DB 로 바꿀 때는 email 에 unique index 를 걸 것.
 */
@Service()
export class UserRepository {
    private byId = new Map<string, User>();

    private byEmail = new Map<string, User>();

    findById(id: string): User | undefined {
        return this.byId.get(id);
    }

    findByEmail(email: string): User | undefined {
        return this.byEmail.get(email);
    }

    save(user: User): User {
        if (this.byEmail.has(user.email)) {
            throw new Error('email already registered');
        }
        this.byId.set(user.id, user);
        this.byEmail.set(user.email, user);
        return user;
    }
}
