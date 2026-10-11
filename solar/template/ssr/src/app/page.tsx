import { apiGet, apiUrl, type Health } from '@/lib/api';

const STACK = ['Next.js 16', 'React 19', 'TypeScript', 'App Router', 'Server Components'];

// NOTE: 요청마다 서버에서 렌더링한다. (API 상태가 매번 바뀌므로) 정적 페이지면 지워도 된다.
export const dynamic = 'force-dynamic';

/** 서버 컴포넌트: API 서버의 /health 를 서버에서 호출해서 HTML 에 담아 보낸다. */
export default async function HomePage() {
  const health = await apiGet<Health>('/health');

  return (
    <>
      <h1>Hello, 1name1 ☀️</h1>
      <p className="muted">
        <code>src/app/page.tsx</code> 를 수정해서 시작하세요.
      </p>

      <section className="card" aria-label="API 상태">
        <strong>API</strong>
        <code className="muted">{apiUrl()}</code>
        {health.ok ? (
          <span className="chip" data-state="online">
            online · uptime {Math.round(health.data.uptime)}s
          </span>
        ) : (
          <span className="chip" data-state="offline" title={health.error}>
            offline
          </span>
        )}
      </section>

      <p>
        {STACK.map((name) => (
          <span key={name} className="chip" style={{ marginRight: 8 }}>
            {name}
          </span>
        ))}
      </p>
    </>
  );
}
