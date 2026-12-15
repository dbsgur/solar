'use client';

import { useEffect } from 'react';

/** 렌더링 중 에러가 나면 이 화면을 보여준다. (layout 은 유지) */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // TODO: Sentry 등 에러 리포팅 연동
    console.error(error);
  }, [error]);

  return (
    <>
      <h1>문제가 발생했어요 😢</h1>
      <p className="muted">
        {/* NOTE: production 에서는 서버 에러 메시지가 숨겨지고 digest 만 전달된다. */}
        {error.digest ? `오류 코드: ${error.digest}` : error.message}
      </p>
      <button type="button" onClick={reset}>
        다시 시도
      </button>
    </>
  );
}
