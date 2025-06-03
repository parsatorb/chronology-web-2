/**
 * Main server entry point
 */
import path from 'node:path';
import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

// Load env vars
dotenv.config();

// Resolve __dirname for ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Display environment variables for debugging
console.log('Environment variables:');
console.log('OPENAI_API_KEY:', process.env.OPENAI_API_KEY ? '✓ Set' : '✗ Not set');
console.log('ANTHROPIC_API_KEY:', process.env.ANTHROPIC_API_KEY ? '✓ Set' : '✗ Not set');
console.log('PORT:', process.env.PORT);

// Import configuration
import config from './config/default.js';

// Import LLM provider and tools
import { createLLMProvider } from './llm';
import { createTools } from './tools';

const llmConfig = config.llm[config.llm.defaultProvider as 'anthropic' | 'openai' | 'openai-compatible']
// Initialize LLM provider
console.log(`Initializing LLM provider: ${config.llm.defaultProvider}`);
const llmProvider = await createLLMProvider(
  config.llm.defaultProvider,
  llmConfig
);

const unifiedToolsConfig = { ...config.tools};
if (unifiedToolsConfig.news_ranker) {
  unifiedToolsConfig.news_ranker = {
    ...unifiedToolsConfig.news_ranker,
    llmType: config.llm.defaultProvider,
    llmConfig: llmConfig
  };
}

// Initialize tools
console.log('Initializing tools...');
const tools = await createTools(unifiedToolsConfig);
console.log(`Initialized tools: ${Object.keys(tools).join(', ')}`);

// Import and initialize agents
import { createAgent } from './agent';

console.log('Initializing agents...');
const agents = {
  forecast: await createAgent('forecast', { ...config.agent.common }, llmProvider, tools),
  smart_forecast: await createAgent('smart_forecast', { ...config.agent.common }, llmProvider, tools),
  enhanced_smart_forecast: await createAgent('enhanced_smart_forecast', {
    ...config.agent.common,
    maxRounds: 10,
    temperature: 0.3,
    max_tokens: 500
  }, llmProvider, tools)
};
console.log(`Initialized agents: ${Object.keys(agents).join(', ')}`);

// Import API router
import initApiRouter from './api';
const appRouter = initApiRouter(agents);

/**
 * Initialize the server
 */
export async function initServer() {
  const app = express();

  app.use(cors());
  app.use(express.json());
  app.use('/api', appRouter);

  // Serve static frontend files in production
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.join(__dirname, '../dist')));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(__dirname, '../dist', 'index.html'));
    });
  }

  return app;
}

/**
 * Start the server
 */
export async function startServer() {
  try {
    const app = await initServer();
    const port = config.server.port;
    app.listen(port, () => {
      console.log(`Server is running on http://localhost:${port}`);
    });
  } catch (error) {
    console.error('Error starting server:', error);
    process.exit(1);
  }
}

// Start server if run directly
if (import.meta.url === `file://${process.argv[1]}`) {
  startServer();
}

export type AppRouter = typeof appRouter;
