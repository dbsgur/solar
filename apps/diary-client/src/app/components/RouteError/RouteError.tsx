import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { isRouteErrorResponse, useNavigate, useRouteError } from 'react-router-dom';
import { NotFound } from '../NotFound';

/**
 * 라우트 렌더링 / loader 에서 발생한 에러를 보여준다.
 * 404 는 NotFound, 그 외는 에러 메시지 + 다시 시도.
 */
function RouteError() {
  const error = useRouteError();
  const navigate = useNavigate();

  if (isRouteErrorResponse(error) && error.status === 404) return <NotFound />;

  const message = error instanceof Error ? error.message : '알 수 없는 오류가 발생했어요.';
  return (
    <Stack role="alert" alignItems="center" justifyContent="center" spacing={2} sx={{ py: 12 }}>
      <Typography variant="h5">문제가 발생했어요 😢</Typography>
      <Typography color="text.secondary">{message}</Typography>
      <Button variant="contained" onClick={() => navigate(0)}>
        다시 시도
      </Button>
    </Stack>
  );
}

export { RouteError };
