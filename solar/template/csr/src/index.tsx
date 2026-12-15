import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './app/App';
import { authToken } from './app/libs/auth';

// NOTE: 첫 요청보다 먼저 저장된 토큰을 httpClient 에 연결한다.
authToken.init();

const container = document.getElementById('app');
if (!container) throw new Error('#app element not found');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
