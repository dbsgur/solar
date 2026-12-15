import Router from '@koa/router';
import KoaRatelimit from 'koa-ratelimit';
import { Container } from 'typedi';
import { config } from '../../config';
import { TextStyle } from '../../libs/openai';
import { HttpError } from '../../middlewares';
import { DiaryService } from '../../services/diary/application/service';

const router = new Router({ prefix: '/diary' });

const body = (ctx: { request: { body?: unknown } }) =>
    (ctx.request.body ?? {}) as { diary?: unknown; style?: unknown };

/** POST /diary/chat { diary, style?: 'poem' | 'rap' } -> { data: string } */
router.post('/chat', async (ctx) => {
    const { diary, style } = body(ctx);
    if (style !== undefined && style !== 'poem' && style !== 'rap') {
        throw new HttpError(400, "style must be 'poem' or 'rap'");
    }
    const textStyle: TextStyle = style ?? 'poem';
    ctx.body = {
        data: await Container.get(DiaryService).createText(textStyle, diary),
    };
});

/** POST /diary/speech { diary } -> audio/mpeg */
router.post('/speech', async (ctx) => {
    const { diary } = body(ctx);
    ctx.type = 'audio/mpeg';
    ctx.body = await Container.get(DiaryService).createSpeech(diary);
});

// NOTE: 이미지 생성은 요청당 DALL·E 3회라 전역 제한과 별도로 더 낮게 제한한다.
const imageRateLimitDb = new Map();
setInterval(() => imageRateLimitDb.clear(), 10 * 60_000).unref();
const imageRateLimit = KoaRatelimit({
    driver: 'memory',
    db: imageRateLimitDb,
    duration: 60_000,
    max: config.imageRateLimitPerMinute,
    throw: true,
    errorMessage: 'Too many image requests',
    id: (ctx) => `images:${ctx.ip}`,
});

/** POST /diary/images { diary } -> { data: string[] } */
router.post('/images', imageRateLimit, async (ctx) => {
    const { diary } = body(ctx);
    ctx.status = 201;
    ctx.body = { data: await Container.get(DiaryService).createImages(diary) };
});

export { router as diaryRouter };
