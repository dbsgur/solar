import { Inject, Service } from 'typedi';
import { OpenAIClient, TextStyle } from '../../../libs/openai';
import { HttpError } from '../../../middlewares';
import { Diary } from '../domain/model';

const IMAGE_COUNT = 3;

@Service()
export class DiaryService {
    @Inject()
    private openAIClient!: OpenAIClient;

    private parse(input: unknown) {
        try {
            return Diary.from(input);
        } catch (error) {
            throw new HttpError(400, (error as Error).message);
        }
    }

    createText(style: TextStyle, input: unknown) {
        return this.openAIClient.createText(style, this.parse(input).original);
    }

    createSpeech(input: unknown) {
        return this.openAIClient.createSpeech(this.parse(input).original);
    }

    async createImages(input: unknown) {
        const diary = this.parse(input);
        const urls = await Promise.all(
            Array.from({ length: IMAGE_COUNT }, () =>
                this.openAIClient.createImage(diary.original),
            ),
        );
        return urls.filter((url): url is string => Boolean(url));
    }
}
