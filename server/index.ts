/**
 * Main server entry point
 */
const path = require('node:path');
import e from 'express';
import express, { Request, Response } from 'express';
import { EnhancedSmartForecastAgent } from './agent';
const cors = require('cors');
require('dotenv').config();

// Display environment variables for debugging
console.log('Environment variables:');
console.log('OPENAI_API_KEY:', process.env.OPENAI_API_KEY ? '✓ Set' : '✗ Not set');
console.log('ANTHROPIC_API_KEY:', process.env.ANTHROPIC_API_KEY ? '✓ Set' : '✗ Not set');
console.log('PORT:', process.env.PORT);

// Import configuration
const config = require('./config/default');

// Import LLM providers
const { createLLMProvider } = require('./llm');

// Import tools
const { createTools } = require('./tools');

// Import agents
const { createAgent } = require('./agent');

// Import API router
const initApiRouter = require('./api');

/**
 * Initialize the server
 * @returns {Promise<Object>} - The initialized Express app
 */
async function initServer() {
  // Create Express app
  const app = express();

  // Configure middleware
  app.use(cors(config.server.cors));
  app.use(express.json());

  // Initialize LLM provider
  console.log(`Initializing LLM provider: ${config.llm.defaultProvider}`);
  const llmProvider = await createLLMProvider(
    config.llm.defaultProvider,
    config.llm[config.llm.defaultProvider]
  );

  // Initialize tools
  console.log('Initializing tools...');

  // Create a unified LLM config for tools that need it
  const llmConfig = {
    apiKey: process.env[`${config.llm.defaultProvider.toUpperCase()}_API_KEY`],
    ...config.llm[config.llm.defaultProvider]
  };

  // Override the tool configs to use the same LLM provider for tools that need it
  const unifiedToolsConfig = { ...config.tools };

  // Add LLM config to news_ranker tool
  if (unifiedToolsConfig.news_ranker) {
    unifiedToolsConfig.news_ranker = {
      ...unifiedToolsConfig.news_ranker,
      llmType: config.llm.defaultProvider,
      llmConfig: llmConfig
    };
  }

  const tools = await createTools(unifiedToolsConfig);
  console.log(`Initialized tools: ${Object.keys(tools).join(', ')}`);

  // Initialize agents
  console.log('Initializing agents...');
  const agents = {
    forecast: null,
    smart_forecast: null,
    enhanced_smart_forecast: null
  };

  // Use common agent configuration for all agents
  const commonAgentConfig = config.agent.common;

  // Create forecast agents
  agents.forecast = await createAgent(
    'forecast',
    {
      ...commonAgentConfig,
      // Add any forecast-specific config here if needed
    },
    llmProvider,
    tools
  );

  // Create smart forecast agent
  agents.smart_forecast = await createAgent(
    'smart_forecast',
    {
      ...commonAgentConfig,
      // Add any smart-forecast-specific config here if needed
    },
    llmProvider,
    tools
  );

  // Create enhanced smart forecast agent
  // TODO: Add any specific configuration for enhanced smart forecast
  agents.enhanced_smart_forecast = await createAgent(
    'enhanced_smart_forecast',
    {
      ...commonAgentConfig,
      maxRounds: 10,
      temperature: 0.3,
      max_tokens: 500
    },
    llmProvider,
    tools
  );

  console.log(`Initialized agents: ${Object.keys(agents).join(', ')}`);

  // Initialize API router
  app.use('/api', initApiRouter(agents));

  // Serve static frontend files in production
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.join(__dirname, '../dist')));

    // Catch-all route to serve `index.html` for client-side routing
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(__dirname, '../dist', 'index.html'));
    });
  }

  return app;
}

/**
 * Start the server
 */
async function startServer() {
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

// If this file is run directly, start the server
if (require.main === module) {
  startServer();
}

module.exports = {
  initServer,
  startServer
};
