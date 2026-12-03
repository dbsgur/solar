import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { httpClient } from '~libs/http-client';
import { ROUTE_ROOT } from '~routes/const';

/**
 * 로그인이 필요한 라우트. 인증 정보가 없으면 ROUTE_ROOT(또는 로그인 페이지)로 보낸다.
 * TODO: 실제 인증 로직(useUser 등)으로 교체
 */
function AuthorizedRoute() {
  const location = useLocation();
  if (!httpClient.hasAuthorization()) {
    return <Navigate to={ROUTE_ROOT} state={{ from: location }} replace />;
  }
  return <Outlet />;
}

/** 로그인 여부와 상관없이 접근 가능한 라우트 */
function UnauthorizedRoute() {
  return <Outlet />;
}

export { AuthorizedRoute, UnauthorizedRoute };
