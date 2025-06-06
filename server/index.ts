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

import { createLLMProvider } from './llm';
import { createTools } from './tools';
import config from './config/default';
import { BaseAgent, createAgent } from './agent';

import { appRouter, buildRestRouter } from './api';
import { Context } from './trpc/core';

async function main() {

  /* ───────────────── init agents & tools ───── */
  const llmConfig    = config.llm[config.llm.defaultProvider as keyof Omit<typeof config.llm, "defaultProvider">];
  const llmProvider  = await createLLMProvider(config.llm.defaultProvider, llmConfig);

  const unifiedTools = { ...config.tools };
  if (unifiedTools.news_ranker) {
    unifiedTools.news_ranker = { ...unifiedTools.news_ranker, llmType: config.llm.defaultProvider, llmConfig };
  }
  const tools = await createTools(unifiedTools);

  const agents: Record<string, BaseAgent> = {
    forecast: await createAgent('forecast', config, llmProvider, tools),
    smart_forecast: await createAgent('smart_forecast', config, llmProvider, tools),
    enhanced_smart_forecast: await createAgent(
      'enhanced_smart_forecast',
      config,
      // { ...config.agent.common, config.agent.common.maxRounds: 10, temperature: 0.3, max_tokens: 500 },
      llmProvider,
      tools,
    ),
  };

  /* ───────────────── context factory ───────── */
  function createContext(): Context {
    return { agents };
  }

  /* ───────────────── Express HTTP server ───── */
  const app    = express();
  const server = http.createServer(app);

  app.use(cors());
  app.use(
    '/trpc',
    trpcExpress.createExpressMiddleware({
      router: appRouter,
      createContext,
    }),
  );
  app.use('/api', buildRestRouter());   // now served over HTTP(S)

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
    console.log('SIGTERM – closing WebSocket connections');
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

// Run the async main() and catch any errors
main().catch((err) => {
  console.error("Fatal startup error:", err);
  process.exit(1);
});

export type { AppRouter } from './api';
