import OpenAI from 'openai';
import { Service } from 'typedi';
import { config } from '../../config';
import { HttpError } from '../../middlewares';

export type TextStyle = 'poem' | 'rap';

const SYSTEM_PROMPTS: Record<TextStyle, string> = {
    poem: '너는 시인이야. 사용자가 쓴 일기를 감성적인 한국어 시로 바꿔줘. 제목 없이 본문만 출력해.',
    rap: '너는 래퍼야. 사용자가 쓴 일기를 라임이 살아있는 한국어 랩 가사로 바꿔줘. 가사만 출력해.',
};

@Service()
export class OpenAIClient {
    private _client?: OpenAI;

    private get client(): OpenAI {
        if (!config.openai.apiKey) {
            throw new HttpError(503, 'OPENAI_API_KEY is not configured');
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

    async createText(style: TextStyle, diary: string): Promise<string> {
        const completion = await this.client.chat.completions.create({
            model: config.openai.chatModel,
            messages: [
                { role: 'system', content: SYSTEM_PROMPTS[style] },
                { role: 'user', content: diary },
            ],
        });
        return completion.choices[0]?.message?.content ?? '';
    }

    async createSpeech(text: string): Promise<Buffer> {
        const response = await this.client.audio.speech.create({
            model: 'tts-1-hd',
            voice: 'nova',
            input: text,
        });
        return Buffer.from(await response.arrayBuffer());
    }

    async createImage(prompt: string): Promise<string | undefined> {
        const { data } = await this.client.images.generate({
            model: 'dall-e-3',
            style: 'natural',
            prompt,
        });
        return data[0]?.url;
    }
}
