import Link from 'next/link';

export default function NotFound() {
  return (
    <>
      <h1>404</h1>
      <p className="muted">페이지를 찾을 수 없어요.</p>
      <Link href="/">홈으로</Link>
    </>
  );
}
