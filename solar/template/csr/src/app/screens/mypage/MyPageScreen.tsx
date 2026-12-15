import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Loading } from '~components';
import { useMe } from '~hooks';

/** AuthorizedRoute 아래의 예시 화면. /auth/me 로 로그인한 유저를 보여준다. */
function MyPageScreen() {
  const { data: user, isPending, isError, error } = useMe();
  if (isPending) return <Loading fullScreen={false} />;
  if (isError) return <Typography color="error">{error.message}</Typography>;

  return (
    <Stack spacing={3}>
      <Typography variant="h4" fontWeight={800}>
        마이페이지
      </Typography>
      <Card variant="outlined">
        <CardContent>
          <Typography fontWeight={600}>{user.email}</Typography>
          <Typography color="text.secondary" variant="body2">
            가입일 {new Date(user.createdAt).toLocaleDateString()}
          </Typography>
        </CardContent>
      </Card>
    </Stack>
  );
}

export { MyPageScreen };
