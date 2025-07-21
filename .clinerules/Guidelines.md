# Guidelines.md

This file provides guidance when working with code in this repository.

## Development Commands

### Setup
```bash
npm install
cp .env.sample .env  # Configure environment variables
npx prisma format
npx prisma db push
npx prisma generate client
```

### Development
```bash
npm run dev              # Start both frontend and backend in development mode
npm run dev:frontend     # Start only frontend (Vite dev server)
npm run dev:backend      # Start only backend (nodemon + ts-node)
```

### Building & Production
```bash
npm run build            # Build frontend for production
npm run build:backend    # Build backend TypeScript
npm run start            # Start production server
```

### Code Quality & Testing
```bash
npm run lint            # Run ESLint with auto-fix
npm test               # Run Jest test suite with coverage
```

### Database
```bash
npm run prisma:seed     # Seed database with initial data
npx prisma studio       # Open Prisma Studio for database management
```

### CLI & Evaluation
```bash
npm run cli             # Start interactive CLI for agent commands
npm run eval:run        # Run evaluation service
```

## Architecture Overview

This is a full-stack LLM-powered forecasting application with a React frontend and Node.js backend.

### Tech Stack
- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS + Radix UI + Tanstack-Router
- **State Management**: Redux Toolkit + RTK Query + React Query
- **Backend**: Node.js + Express + TypeScript
- **API Layer**: tRPC for type-safe API + legacy REST endpoints
- **Database**: SQLite with Prisma ORM
- **LLM Integration**: OpenAI + Anthropic SDKs
- **Testing**: Jest + Supertest

### Project Structure

#### Frontend (`src/`)
- **Components**: Modular React components organized by feature
  - `layout/`: App shell, navigation, theme handling
  - `panels/`: Different view modes (Grid, List, Window)
  - `sidebar/`: Navigation, panel management, admin controls
  - `tasks/`: Task display components including Polymarket integration
  - `evaluation/`: Agent evaluation and metrics display
  - `ui/`: Reusable UI components (buttons, inputs, etc.)
- **Store**: Redux store with feature-based slices
  - `polymarket/`: Polymarket API integration
  - `telemetry/`: Application telemetry and logging
  - `ui/`: UI state management (themes, view modes)
- **Utils**: tRPC client setup and utility functions

#### Backend (`server/`)
- **Agent System**: Modular LLM agent architecture
  - `agent/base.ts`: Base agent class
  - `agent/forecast.ts`: Basic forecasting agent
  - `agent/smartForecast.ts`: Advanced forecasting with news ranking
  - `agent/enhancedSmartForecast.ts`: Enhanced version with better reasoning
- **LLM Providers**: Abstracted LLM provider system
  - `llm/base.ts`: Base LLM provider interface
  - `llm/openai.ts`: OpenAI integration
  - `llm/anthropic.ts`: Anthropic integration
- **Tools**: Agent tools for external data
  - `tools/news.ts`: News search functionality
  - `tools/newsRanker.ts`: LLM-based news relevance ranking
  - `tools/polymarket/`: Polymarket API tools
  - `tools/calculator.ts`: Mathematical calculations
- **API Layer**: 
  - `api/`: tRPC routers for different features (tasks, forecasts, agents, panels)
  - Legacy REST endpoints for Polymarket integration
- **Services**:
  - `services/evaluation/`: Agent evaluation system with metrics
  - `services/telemetry/`: Application telemetry and logging

#### Database Schema (`prisma/`)
- **Core Entities**: Agent, Task, Forecast, Panel, User
- **Data Management**: DataItem, HistoricalMarket, HistoricalPrice
- **Evaluation**: Eval model for storing evaluation metrics
- **Relationships**: Many-to-many relationships via join tables

### Key Patterns

#### Agent Architecture
Agents inherit from `BaseAgent` and can be configured with different tools and hyperparameters. The system supports multiple forecasting strategies:
- Basic forecasting without external data
- News-enhanced forecasting with search and ranking
- Enhanced forecasting with step-by-step reasoning

#### tRPC Integration
The app uses tRPC for type-safe API communication. New endpoints should be added as tRPC routers in `server/api/` and consumed via the tRPC client in `src/utils/trpc.ts`.

#### Database Access
All database operations use Prisma ORM. The generated client is available in the tRPC context and throughout the backend.

#### State Management
Frontend uses Redux Toolkit for global state and RTK Query for server state. UI preferences are persisted to localStorage.

#### Data Fetching, Mutations, and Invalidation (React Query & tRPC)
This application leverages React Query (via `@tanstack/react-query`) in conjunction with tRPC for efficient data fetching, mutations, and cache invalidation.

**Queries:**
To fetch data, use `trpc.<module>.<queryName>.queryKey()` to generate a unique query key. This key is then used with React Query's `useQuery` hook.

**Mutations:**
For data modifications, use `trpc.<module>.<mutationName>.mutationOptions()` within React Query's `useMutation` hook. This provides a structured way to handle API calls that alter server-side data.

**Invalidation:**
After a successful mutation, it's crucial to invalidate relevant queries to ensure the UI reflects the latest data. This is achieved by calling `queryClient.invalidateQueries({ queryKey: trpc.<module>.<queryName>.queryKey(...) })` within the `onSuccess` callback of a mutation. For example, after updating a task, you might invalidate the `getById` query for that specific task, and `getAll` queries for tasks and panels to refresh lists. Multiple invalidations can be batched using `Promise.all`.

**Example (from `src/components/ui/EditableTaskName.tsx`):**
```typescript
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTRPC } from '@/utils/trpc';

// ... inside a component
const trpc = useTRPC();
const queryClient = useQueryClient();

const { mutate: updateTaskName } = useMutation(trpc.tasks.update.mutationOptions({
  onSuccess: async () => {
    await Promise.all([
      // Invalidate specific task query
      queryClient.invalidateQueries({
        queryKey: trpc.tasks.getById.queryKey({ taskId: task.id }),
      }),
      // Invalidate specific panel query (if relevant data changed)
      queryClient.invalidateQueries({
        queryKey: trpc.panels.getById.queryKey({ id: panel_id }),
      }),
      // Invalidate all tasks and panels queries to refresh lists
      queryClient.invalidateQueries({
        queryKey: trpc.tasks.getAll.queryKey(),
      }),
      queryClient.invalidateQueries({
        queryKey: trpc.panels.getAll.queryKey(),
      }),
    ]);
  },
}));

// ... later, to trigger the mutation
updateTaskName({ id: task.id, name: taskName.trim() });
```

### Environment Configuration
- Copy `.env.sample` to `.env` and configure:
  - Database URL
  - LLM provider API keys (OpenAI, Anthropic)
  - Polymarket API credentials
  - Port configurations

### Testing
- Tests are located in `tests/` directory
- Use Jest for unit and integration tests
- Backend tests cover agents, tools, LLM providers, and API endpoints
- Run tests with coverage reporting via `npm test`
