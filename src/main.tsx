import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Outlet, Link } from 'react-router-dom';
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
import { ClerkProvider } from '@clerk/clerk-react'
import { Protected } from './components/auth/protected';
import { useAppSelector } from './hooks/redux';
import { SignIn } from './components/auth/signin';



// Import your Clerk Publishable Key
// @ts-ignore -- this will throw an error since tsconfig has commonjs, but VITE is actually ESM
const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY

if (!PUBLISHABLE_KEY) {
  throw new Error('Add your Clerk Publishable Key to the .env file')
}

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
          fetch(url, options) {
            return fetch(url, { ...options, credentials: 'include' });
          },
        }),
      ],
    }),
  );

  return (
    <ClerkProvider publishableKey={PUBLISHABLE_KEY!}>
      <QueryClientProvider client={queryClient}>
        <TRPCProvider trpcClient={trpcClient} queryClient={queryClient}>
          <Provider store={store}>
            <ThemeHandler />
            <Outlet />
          </Provider>
        </TRPCProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

ReactDOM.createRoot(document.getElementById('app')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route element={<Root />}>
          <Route path="/signin" element={<SignIn />} />
          <Route path="/" element={
              <Protected>
              <App />
              </Protected> 
          }/>
          <Route path="/admin" element={
            <Protected>
              <AdminView />  
            </Protected>
          } />
          <Route path="/admin/task/:taskId" element={
            <Protected>
              <TaskPage />
            </Protected>
          } />
          <Route path="/*" element={
            <div className="flex flex-col items-center justify-center h-screen space-y-4">
              <span>404 <br/>Not all those who wander are lost <br/> But it seems we are</span>
              <Link to="/" className="px-4 py-2 rounded bg-foreground hover:bg-accent text-background hover:text-foreground">
                Take me home
              </Link>
            </div>
          } />
        </Route>
      </Routes>
    </BrowserRouter>
  </React.StrictMode>,
);
