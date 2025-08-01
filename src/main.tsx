import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Outlet } from 'react-router-dom';
import App from './App';
import './index.css';
import { AdminView } from '@/components/admin/AdminView';
import TaskPage from '@/components/evaluation/TaskPage';
import { Provider } from 'react-redux';
import { store } from '@/store/store';
import { ThemeHandler } from '@/components/layout/ThemeHandler';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createTRPCClient, httpBatchLink } from '@trpc/client';
import { TRPCProvider } from '@/utils/trpc';
import superjson from 'superjson';
import type { AppRouter } from '@server/index';

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined = undefined;

function getQueryClient() {
  if (typeof window === 'undefined') {
    return makeQueryClient();
  } else {
    if (!browserQueryClient) browserQueryClient = makeQueryClient();
    return browserQueryClient;
  }
}

const getBaseUrl = () => 'http://localhost:5174';

function Root() {
  const queryClient = getQueryClient();
  const [trpcClient] = React.useState(() =>
    // TODO: Figure out why this is throwing a TS error after moving from App.tsx to main.tsx
    // @ts-ignore
    createTRPCClient<AppRouter>({
      links: [
        httpBatchLink({
          url: `${getBaseUrl()}/trpc`,
          transformer: superjson,
        }),
      ],
    }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <TRPCProvider trpcClient={trpcClient} queryClient={queryClient}>
        <Provider store={store}>
          <ThemeHandler />
          <Outlet />
        </Provider>
      </TRPCProvider>
    </QueryClientProvider>
  );
}

ReactDOM.createRoot(document.getElementById('app')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route element={<Root />}>
          <Route path="/" element={<App />} />
          <Route path="/admin" element={<AdminView />} />
          <Route path="/admin/task/:taskId" element={<TaskPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </React.StrictMode>,
);
