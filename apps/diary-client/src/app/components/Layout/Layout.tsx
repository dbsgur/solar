import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import { Suspense } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { ROUTE_DIARY_WRITE } from '~routes/const';
import { Contact } from '../Contact';
import { Loading } from '../Loading';

function Layout() {
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <AppBar position="sticky" color="default" elevation={0}>
        <Toolbar>
          <Typography component={Link} to="/" variant="h6" fontWeight={700} sx={{ flex: 1 }}>
            ☀️ Diary
          </Typography>
          <Button component={Link} to={ROUTE_DIARY_WRITE} variant="contained">
            일기 쓰기
          </Button>
        </Toolbar>
      </AppBar>
      <Container component="main" maxWidth="md" sx={{ flex: 1, py: 4 }}>
        <Suspense fallback={<Loading fullScreen={false} />}>
          <Outlet />
        </Suspense>
      </Container>
      <Contact />
    </Box>
  );
}

export { Layout };
