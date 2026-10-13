import OpenAI from 'openai';
import { Service } from 'typedi';
import { config } from '../../config';
import { HttpError } from '../../middlewares';

export type TextStyle = 'poem' | 'rap';

const SYSTEM_PROMPTS: Record<TextStyle, string> = {
    poem: '너는 시인이야. 사용자가 쓴 일기를 감성적인 한국어 시로 바꿔줘. 제목 없이 본문만 출력해.',
    rap: '너는 래퍼야. 사용자가 쓴 일기를 라임이 살아있는 한국어 랩 가사로 바꿔줘. 가사만 출력해.',
};

/**
 * OpenAI SDK 에러 → 클라이언트에 보여줄 수 있는 HttpError.
 * NOTE: SDK 에러 메시지에는 API 키 일부 등 내부 정보가 들어 있으므로 그대로 내보내지 않는다.
 */
export const toHttpError = (error: unknown): unknown => {
    if (error instanceof OpenAI.APIConnectionTimeoutError) {
        return new HttpError(
            504,
            'AI 응답이 너무 오래 걸려요. 잠시 후 다시 시도해 주세요.',
            true,
        );
    }
    if (error instanceof OpenAI.APIConnectionError) {
        return new HttpError(
            502,
            'AI 서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.',
            true,
        );
    }
    if (
        error instanceof OpenAI.APIError &&
        error.code === 'content_policy_violation'
    ) {
        return new HttpError(
            422,
            '일기 내용이 AI 정책에 맞지 않아 만들 수 없어요.',
        );
    }
    return error;
};

@Service()
export class OpenAIClient {
    private _client?: OpenAI;

    private get client(): OpenAI {
        if (!config.openai.apiKey) {
            // NOTE: 설정 문제라 production 에서도 이유를 보여준다. (expose)
            throw new HttpError(503, 'OPENAI_API_KEY is not configured', true);
        }
        if (!this._client) {
            // NOTE: SDK 기본값은 timeout 10분 + 재시도 2회라 요청이 오래 매달리고 비용이 늘어난다.
            this._client = new OpenAI({
                apiKey: config.openai.apiKey,
                timeout: 60_000,
                maxRetries: 1,
            });
        }
        return this._client;
    }

    private async call<T>(request: (client: OpenAI) => Promise<T>): Promise<T> {
        const { client } = this;
        try {
            return await request(client);
        } catch (error) {
            const mapped = toHttpError(error);
            // NOTE: 클라이언트용 메시지로 바꾸면 원래 원인(연결 실패, timeout 등)이 사라지므로 여기서 남긴다.
            if (mapped !== error) console.error('[openai]', error);
            throw mapped;
        }
    }

    async createText(style: TextStyle, diary: string): Promise<string> {
        const completion = await this.call((client) =>
            client.chat.completions.create({
                model: config.openai.chatModel,
                messages: [
                    { role: 'system', content: SYSTEM_PROMPTS[style] },
                    { role: 'user', content: diary },
                ],
            }),
        );
        // NOTE: 최신 모델은 거절 시 content 대신 refusal 을 준다. (설치된 SDK 타입에는 아직 없음)
        const message = completion.choices[0]?.message as
            | { content: string | null; refusal?: string | null }
            | undefined;
        if (message?.refusal) {
            throw new HttpError(
                422,
                '일기 내용이 AI 정책에 맞지 않아 만들 수 없어요.',
            );
        }
        if (!message?.content) {
            throw new HttpError(
                502,
                'AI 가 빈 응답을 보냈어요. 다시 시도해 주세요.',
                true,
            );
        }
        return message.content;
    }

    async createSpeech(text: string): Promise<Buffer> {
        const response = await this.call((client) =>
            client.audio.speech.create({
                model: 'tts-1-hd',
                voice: 'nova',
                input: text,
            }),
        );
        return Buffer.from(await response.arrayBuffer());
    }

    async createImage(prompt: string): Promise<string | undefined> {
        const { data } = await this.call((client) =>
            client.images.generate({
                model: 'dall-e-3',
                style: 'natural',
                prompt,
            }),
        );
        return data?.[0]?.url;
    }
}
