import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Link } from 'react-router-dom';
import { ROUTE_ROOT } from '~routes/const';

function NotFound() {
  return (
    <Stack alignItems="center" justifyContent="center" spacing={2} sx={{ py: 12 }}>
      <Typography variant="h2" fontWeight={800}>
        404
      </Typography>
      <Typography color="text.secondary">페이지를 찾을 수 없어요.</Typography>
      <Button component={Link} to={ROUTE_ROOT} variant="outlined">
        홈으로
      </Button>
    </Stack>
  );
}

export { NotFound };
