import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthToken } from '~libs/auth';
import { ROUTE_ROOT } from '~routes/const';

interface AuthorizedRouteProps {
  /** 로그인하지 않았을 때 보낼 경로 (보통 로그인 화면). 원래 가려던 위치는 state.from 으로 넘긴다. */
  redirectTo?: string;
}

/** 로그인이 필요한 라우트. 토큰이 없으면 redirectTo 로 보낸다. */
function AuthorizedRoute({ redirectTo = ROUTE_ROOT }: AuthorizedRouteProps) {
  const location = useLocation();
  const token = useAuthToken();
  if (!token) {
    return <Navigate to={redirectTo} state={{ from: location }} replace />;
  }
  return <Outlet />;
}

/** 로그인 여부와 상관없이 접근 가능한 라우트 */
function UnauthorizedRoute() {
  return <Outlet />;
}

export { AuthorizedRoute, UnauthorizedRoute };
