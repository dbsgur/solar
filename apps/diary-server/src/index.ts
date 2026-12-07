import GracefulShutdown from 'http-graceful-shutdown';
import { createApp } from './app';
import { config } from './config';

if (config.isProduction && config.corsOrigins.length === 0) {
    console.warn(
        '⚠️  CORS_ORIGIN 이 비어 있어 production 에서 모든 cross-origin 요청이 차단됩니다.',
    );
}

const app = createApp();

const server = app.listen(config.port, () => {
    console.log(`☀️  Server is running on http://localhost:${config.port}`);
});

GracefulShutdown(server, {
    signals: 'SIGINT SIGTERM',
    timeout: 30_000,
    development: !config.isProduction,
    forceExit: true,
    onShutdown: async (signal) => {
        // TODO: DB 커넥션 등 정리
        console.log('SERVER SHUTDOWN SIGNAL RECEIVED', signal);
    },
    finally: () => {
        console.log('SERVER GRACEFUL SHUTDOWN 🫡');
    },
});
