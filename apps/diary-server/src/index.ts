import GracefulShutdown from 'http-graceful-shutdown';
import { createApp } from './app';
import { config } from './config';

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
