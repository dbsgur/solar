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
        // NOTE: 하나가 실패해도 이미 비용이 든 나머지 결과는 돌려준다.
        const results = await Promise.allSettled(
            Array.from({ length: IMAGE_COUNT }, () =>
                this.openAIClient.createImage(diary.original),
            ),
        );
        // NOTE: 일부만 실패하면 응답은 성공이므로, 실패 원인을 로그로라도 남긴다.
        results.forEach((result) => {
            if (result.status === 'rejected') {
                console.warn('[diary] image generation failed', result.reason);
            }
        });
        const urls = results.flatMap((result) =>
            result.status === 'fulfilled' && result.value ? [result.value] : [],
        );
        if (urls.length === 0) {
            const failure = results.find(
                (result): result is PromiseRejectedResult =>
                    result.status === 'rejected',
            );
            throw (
                failure?.reason ?? new HttpError(502, 'image generation failed')
            );
        }
        return urls;
    }
}
