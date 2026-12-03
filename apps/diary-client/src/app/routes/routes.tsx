import { createBrowserRouter } from 'react-router-dom';
import { Layout, NotFound, RouteError } from '~components';
import { UnauthorizedRoute } from '~libs/auth-router';
import { DiaryWriteScreen, HomeScreen } from '~screens';
import { ROUTE_DIARY_WRITE, ROUTE_ROOT } from './const';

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
          { path: ROUTE_DIARY_WRITE, element: <DiaryWriteScreen /> },
        ],
      },
      { path: '*', element: <NotFound /> },
    ],
  },
]);
