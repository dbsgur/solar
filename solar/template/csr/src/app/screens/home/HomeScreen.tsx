import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useHealth } from '~hooks';

const STACK = ['React 18', 'TypeScript', 'React Router', 'TanStack Query', 'MUI', 'Webpack 5'];

function HomeScreen() {
  const { data, isPending, isError } = useHealth();

  let status = <Chip label="checking…" />;
  if (data) status = <Chip color="success" label={`online · uptime ${Math.round(data.uptime)}s`} />;
  else if (isError && !isPending) status = <Chip color="warning" label="offline" />;

  return (
    <Stack spacing={3}>
      <Typography variant="h3" fontWeight={800}>
        Hello, 1name1 ☀️
      </Typography>
      <Typography color="text.secondary">
        <code>src/app/screens/home/HomeScreen.tsx</code> 를 수정해서 시작하세요.
      </Typography>

      <Card variant="outlined">
        <CardContent>
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <Typography fontWeight={600}>API</Typography>
            <Typography color="text.secondary" component="code">
              {__API_HOST__}
            </Typography>
            {status}
          </Stack>
        </CardContent>
      </Card>

      <Stack direction="row" flexWrap="wrap" gap={1}>
        {STACK.map((name) => (
          <Chip key={name} label={name} variant="outlined" />
        ))}
      </Stack>
    </Stack>
  );
}

export { HomeScreen };
