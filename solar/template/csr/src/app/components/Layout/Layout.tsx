import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import { Suspense } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { Loading } from '../Loading';

function Layout() {
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <AppBar position="sticky" color="default" elevation={0}>
        <Toolbar>
          <Typography component={Link} to="/" variant="h6" fontWeight={700}>
            ☀️ 1name1
          </Typography>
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
