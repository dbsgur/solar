/** Route Handler 예시 (헬스체크 / LB probe 용) */
export function GET() {
  return new Response('pong', { headers: { 'content-type': 'text/plain' } });
}
