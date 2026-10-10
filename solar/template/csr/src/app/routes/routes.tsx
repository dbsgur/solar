import { createBrowserRouter } from 'react-router-dom';
import { Layout, NotFound, RouteError } from '~components';
import { AuthorizedRoute, UnauthorizedRoute } from '~libs/auth-router';
import { HomeScreen, LoginScreen, MyPageScreen } from '~screens';
import { ROUTE_LOGIN, ROUTE_MYPAGE, ROUTE_ROOT } from './const';

export const AppRouter = createBrowserRouter([
  {
    path: ROUTE_ROOT,
    element: <Layout />,
    // NOTE: Layout 자체가 깨졌을 때의 최후 방어선
    errorElement: <RouteError />,
    children: [
      {
        // NOTE: pathless 라우트에 errorElement 를 두면 에러가 나도 Layout(헤더)은 유지된다.
        errorElement: <RouteError />,
        element: <UnauthorizedRoute />,
        children: [
          { index: true, element: <HomeScreen /> },
          { path: ROUTE_LOGIN, element: <LoginScreen /> },
        ],
      },
      {
        // NOTE: 로그인이 필요한 화면은 AuthorizedRoute 아래에 둔다.
        errorElement: <RouteError />,
        element: <AuthorizedRoute redirectTo={ROUTE_LOGIN} />,
        children: [{ path: ROUTE_MYPAGE, element: <MyPageScreen /> }],
      },
      { path: '*', element: <NotFound /> },
    ],
  },
]);
