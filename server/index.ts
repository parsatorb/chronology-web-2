/**
 * Main server entry (Express + tRPC + WebSockets)
 */
import path from 'node:path';
import http from 'node:http';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import ws from 'ws';
dotenv.config();

import * as trpcExpress from '@trpc/server/adapters/express';
import { applyWSSHandler } from '@trpc/server/adapters/ws';
import config from './config/default';

import { appRouter, buildRestRouter } from './api';
import { createAuthContext, clerkMiddleware } from './auth';
import { Context } from './trpc/core';
import prisma from './db';
import { CreateWSSContextFnOptions } from '@trpc/server/adapters/ws';

export async function createContext(
  opts: trpcExpress.CreateExpressContextOptions | CreateWSSContextFnOptions,
): Promise<Context> {
  const auth = await createAuthContext(opts);

  const llmConfig =
    config.llm[config.llm.defaultProvider as keyof Omit<typeof config.llm, 'defaultProvider'>];

  if (config.tools.news_ranker) {
    config.tools.news_ranker = { ...config.tools.news_ranker, llmConfig };
  }

  return {
    config,
    prisma,
    auth,
  };
}

async function main() {
  const app    = express();
  const server = http.createServer(app);

  app.use(clerkMiddleware())

  app.use(cors({  
    origin: ['http://localhost:5174', 'http://localhost:5173'],
    credentials: true
  }));
  app.use(
    '/trpc',
    trpcExpress.createExpressMiddleware({
      router: appRouter,
      createContext,
    }),
  );
  app.use('/api', buildRestRouter()); // traditional REST API routes

  /* ───────────────── optional static front ─── */
  if (process.env.NODE_ENV === 'production') {
    const distFolder = path.join(__dirname, "../dist");
    app.use(express.static(distFolder));
    app.get('*', (_, res) => res.sendFile(path.join(distFolder, "index.html")));
  }

  /* ───────────────── WebSocket upgrade ─────── */
  const wss = new ws.Server({ server });
  applyWSSHandler({
    wss,
    router: appRouter,
    createContext,
  });

  /* graceful shutdown */
  process.on('SIGTERM', () => {
    console.log('SIGTERM -> closing WebSocket connections');
    wss.clients.forEach((client) => client.close());
    server.close();
  });

  /* ───────────────── start ─────────────────── */
  const PORT = config.server.port ?? 3000;
  server.listen(PORT, () => {
    console.log(`✅ HTTP  ready on  http://localhost:${PORT}`);
    console.log(`✅ WS    ready on  ws://localhost:${PORT}`);
  });

}

if (require.main === module) {
  main().catch(err => {
    console.error("Failed to start server:", err);
    process.exit(1);
  });
}

export type { AppRouter } from './api';
