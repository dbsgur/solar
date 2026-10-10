import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { FormEvent, useState } from 'react';
import { Location, Navigate, useLocation } from 'react-router-dom';
import { useLogin, useSignup } from '~hooks';
import { useAuthToken } from '~libs/auth';
import { ROUTE_MYPAGE } from '~routes/const';

type Mode = 'login' | 'signup';

function LoginScreen() {
  const token = useAuthToken();
  const location = useLocation();
  const [mode, setMode] = useState<Mode>('login');
  const login = useLogin();
  const signup = useSignup();
  const mutation = mode === 'login' ? login : signup;

  // NOTE: AuthorizedRoute 가 보낸 경우 원래 가려던 곳으로 돌려보낸다.
  const from = (location.state as { from?: Location } | null)?.from?.pathname ?? ROUTE_MYPAGE;
  if (token) return <Navigate to={from} replace />;

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    mutation.mutate({
      email: String(form.get('email') ?? ''),
      password: String(form.get('password') ?? ''),
    });
  };

  const toggle = () => {
    login.reset();
    signup.reset();
    setMode(mode === 'login' ? 'signup' : 'login');
  };

  return (
    <Card variant="outlined" sx={{ maxWidth: 420, mx: 'auto' }}>
      <CardContent>
        <Stack component="form" spacing={2} onSubmit={onSubmit} noValidate>
          <Typography variant="h5" fontWeight={700}>
            {mode === 'login' ? '로그인' : '회원가입'}
          </Typography>
          {mutation.isError && <Alert severity="error">{mutation.error.message}</Alert>}
          <TextField name="email" type="email" label="이메일" autoComplete="email" required />
          <TextField
            name="password"
            type="password"
            label="비밀번호"
            helperText={mode === 'signup' ? '8자 이상' : undefined}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            required
          />
          <Button type="submit" variant="contained" disabled={mutation.isPending}>
            {mode === 'login' ? '로그인' : '가입하기'}
          </Button>
          <Button type="button" variant="text" onClick={toggle}>
            {mode === 'login' ? '계정이 없나요? 회원가입' : '이미 계정이 있나요? 로그인'}
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}

export { LoginScreen };
