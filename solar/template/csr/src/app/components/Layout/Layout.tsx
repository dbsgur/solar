import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Stack from '@mui/material/Stack';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import { Suspense } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { useLogout, useMe } from '~hooks';
import { useAuthToken } from '~libs/auth';
import { ROUTE_LOGIN, ROUTE_MYPAGE } from '~routes/const';
import { Loading } from '../Loading';

function AuthMenu() {
  const token = useAuthToken();
  const { data: user } = useMe();
  const logout = useLogout();

  if (!token) {
    return (
      <Button component={Link} to={ROUTE_LOGIN} variant="outlined" size="small">
        로그인
      </Button>
    );
  }
  return (
    <Stack direction="row" spacing={1} alignItems="center">
      <Button component={Link} to={ROUTE_MYPAGE} size="small" sx={{ textTransform: 'none' }}>
        {user?.email ?? '마이페이지'}
      </Button>
      <Button onClick={logout} size="small" color="inherit">
        로그아웃
      </Button>
    </Stack>
  );
}

function Layout() {
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <AppBar position="sticky" color="default" elevation={0}>
        <Toolbar sx={{ justifyContent: 'space-between' }}>
          <Typography component={Link} to="/" variant="h6" fontWeight={700}>
            ☀️ 1name1
          </Typography>
          <AuthMenu />
        </Toolbar>
      </AppBar>
      <Container component="main" maxWidth="md" sx={{ flex: 1, py: 4 }}>
        <Suspense fallback={<Loading fullScreen={false} />}>
          <Outlet />
        </Suspense>
      </Container>
    </Box>
  );
}

export { Layout };
