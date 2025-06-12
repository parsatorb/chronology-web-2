import { useState } from 'react'
import { Provider } from 'react-redux'
import { store } from '@/store/store'
import { Sidebar } from '@/components/sidebar/Sidebar'
import { MainContent } from '@/components/layout/MainContent'
import { NavigationBar } from '@/components/layout/NavigationBar'
import { ThemeHandler } from '@/components/layout/ThemeHandler'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createTRPCClient, httpBatchLink, createWSClient, wsLink } from '@trpc/client';
import { TRPCProvider } from '@/utils/trpc';
import superjson from 'superjson';

import type { AppRouter } from '@server/index';


function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // With SSR, we usually want to set some default staleTime
        // above 0 to avoid refetching immediately on the client
        staleTime: 60 * 1000,
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined = undefined;


function getQueryClient() {
  if (typeof window === 'undefined') {
    // Server: always make a new query client
    return makeQueryClient();
  } else {
    // Browser: make a new query client if we don't already have one
    // This is very important, so we don't re-make a new client if React
    // suspends during the initial render. This may not be needed if we
    // have a suspense boundary BELOW the creation of the query client
    if (!browserQueryClient) browserQueryClient = makeQueryClient();
    return browserQueryClient;
  }
}


const getBaseUrl = () =>
  'http://localhost:5174';

function App() {
  const wsClient = createWSClient({ url: getBaseUrl().replace(/^http/, 'ws') });

  const queryClient = getQueryClient();
  const [trpcClient] = useState(() =>
    createTRPCClient<AppRouter>({
      links: [
        wsLink<AppRouter>({ // NOTE: Comment this out to run a rest endpoint instead. Useful for debugging
          client: wsClient,
          transformer: superjson
        }),
        httpBatchLink({
          url: `${getBaseUrl()}/trpc`,
          transformer: superjson
        }),
      ],
    }),
  );

  const [sidebarOpen, setSidebarOpen] = useState(true)

  return (
    <QueryClientProvider client={queryClient}>
      <TRPCProvider trpcClient={trpcClient} queryClient={queryClient}>
        <Provider store={store}>
          <ThemeHandler />
          <div className="flex h-screen bg-background">
            <Sidebar open={sidebarOpen} onOpenChange={setSidebarOpen} />
            <div className="flex flex-col flex-1">
              <NavigationBar sidebarOpen={sidebarOpen} onSidebarToggle={() => setSidebarOpen(!sidebarOpen)} />
              <MainContent />
            </div>
          </div>
        </Provider>
      </TRPCProvider>
    </QueryClientProvider>
  )
}

export default App
