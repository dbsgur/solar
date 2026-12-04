import CircularProgress from '@mui/material/CircularProgress';
import Stack from '@mui/material/Stack';

function Loading({ fullScreen = true }: { fullScreen?: boolean }) {
  return (
    <Stack
      alignItems="center"
      justifyContent="center"
      sx={{ minHeight: fullScreen ? '100vh' : 160 }}
      aria-busy="true"
      aria-live="polite"
    >
      <CircularProgress />
    </Stack>
  );
}

export { Loading };
