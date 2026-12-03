import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Link } from 'react-router-dom';
import { useHealth } from '~hooks';
import { ROUTE_DIARY_WRITE } from '~routes/const';

function HomeScreen() {
  const { data, isError } = useHealth();

  let status = <Chip size="small" label="API checking…" />;
  if (data) status = <Chip size="small" color="success" label="API online" />;
  else if (isError) status = <Chip size="small" color="warning" label="API offline" />;

  return (
    <Stack spacing={3} alignItems="flex-start" sx={{ py: 6 }}>
      {status}
      <Typography variant="h3" fontWeight={800}>
        일기를 시로, 랩으로, 그림으로.
      </Typography>
      <Typography color="text.secondary">
        오늘 하루를 적으면 AI가 시 / 랩 가사 / 그림으로 바꿔줘요.
      </Typography>
      <Button component={Link} to={ROUTE_DIARY_WRITE} variant="contained" size="large">
        일기 쓰러 가기
      </Button>
    </Stack>
  );
}

export { HomeScreen };
