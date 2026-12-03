import { QueryClientProvider } from '@tanstack/react-query';
import { Suspense } from 'react';
import { RouterProvider } from 'react-router-dom';
import { ErrorBoundary, Loading, ThemeProvider } from '~components';
import { queryClient } from '~libs/react-query';
import { AppRouter } from '~routes';

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ErrorBoundary>
          <Suspense fallback={<Loading />}>
            <RouterProvider router={AppRouter} />
          </Suspense>
        </ErrorBoundary>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
