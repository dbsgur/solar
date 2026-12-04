import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // TODO: Sentry 등 에러 리포팅 연동
    console.error('Uncaught error:', error, errorInfo);
  }

  private reset = () => this.setState({ error: null });

  render() {
    const { error } = this.state;
    const { children, fallback } = this.props;
    if (!error) return children;
    if (fallback) return fallback;

    return (
      <Stack
        role="alert"
        alignItems="center"
        justifyContent="center"
        spacing={2}
        sx={{ p: 4, minHeight: '100vh' }}
      >
        <Typography variant="h5">문제가 발생했어요 😢</Typography>
        <Typography color="text.secondary">{error.message}</Typography>
        <Button variant="contained" onClick={this.reset}>
          다시 시도
        </Button>
      </Stack>
    );
  }
}
