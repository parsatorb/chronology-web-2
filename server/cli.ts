#!/usr/bin/env node
//@ts-nocheck -- TODO: Convert to typescript properly
/**
 * Command-line interface for the server
 */
import readline from 'readline';
import dotenv from 'dotenv';
dotenv.config();

import { createLLMProvider } from './llm';
import { createTools } from './tools';
import { createAgent } from './agent';
import config from './config/default';

// Display environment variables for debugging
console.log('Environment variables:');
console.log('OPENAI_API_KEY:', process.env.OPENAI_API_KEY ? '✓ Set' : '✗ Not set');
console.log('ANTHROPIC_API_KEY:', process.env.ANTHROPIC_API_KEY ? '✓ Set' : '✗ Not set');
console.log('PORT:', process.env.PORT);

// Create readline interface
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

/**
 * Parse date parameters from input
 * @param {string} rawInput - The raw input string
 * @param {number} daysAgo - Number of days ago for default start date
 * @returns {Object} - Object containing parsed dates and question
 */
function parseDateParameters(rawInput:string, daysAgo = 20) {
  // Get today's date and X days ago for default date range
  const today = new Date();
  const pastDate = new Date();
  pastDate.setDate(today.getDate() - daysAgo);

  // Format dates as YYYY-MM-DD
  const formatDate = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const defaultEndDate = formatDate(today);
  const defaultStartDate = formatDate(pastDate);

  // Check if the input contains date parameters (look for YYYY-MM-DD pattern)
  const dateRegex = /\d{4}-\d{2}-\d{2}/g;
  const dates = rawInput.match(dateRegex);

  let startDate, endDate, question;

  if (dates && dates.length >= 2) {
    // Extract the dates from the input
    startDate = dates[0];
    endDate = dates[1];

    // Remove the dates from the query
    question = rawInput.replace(startDate, '').replace(endDate, '').trim();
    // Clean up any extra spaces
    question = question.replace(/\s+/g, ' ');

    return { startDate, endDate, question, usingDefaultDates: false };
  } else {
    // Use default dates
    question = rawInput;
    startDate = defaultStartDate;
    endDate = defaultEndDate;

    return { startDate, endDate, question, usingDefaultDates: true };
  }
}

/**
 * Handle forecast command
 * @param {Object} context - The CLI context
 * @param {string} question - The question to forecast
 */
async function handleForecast(context: any, question: string) {
  console.log(`Making forecast: "${question}"`);

  try {
    const result = await context.agents.forecast.process(question);
    console.log('\nForecast:');
    console.log(result.forecast);
  } catch (error) {
    console.error('Error making forecast:', error);
  }
}

/**
 * Handle forecast with news command
 * @param {Object} context - The CLI context
 * @param {string} rawInput - The raw input without the command prefix
 * @param {boolean} isSmart - Whether this is a smart forecast
 */
async function handleForecastWithNews(context: any, rawInput: string, isSmart = false) {
  const { startDate, endDate, question, usingDefaultDates } = parseDateParameters(rawInput);

  const forecastType = isSmart ? 'smart forecast' : 'forecast';
  const agent = isSmart ? context.agents.smartForecast : context.agents.forecast;

  console.log(`Making ${forecastType} with news search: "${question}"`);
  console.log(`Date range: ${startDate} to ${endDate}`);
  console.log(usingDefaultDates ? '(Using default date range)' : '(Using provided date range)');

  try {
    // No need for special handling since we're using a unified LLM provider
    const result = await agent.process(question, {
      useNews: true,
      startDate,
      endDate
    });

    if (isSmart && result.searchQuery) {
      console.log('\nGenerated search query:', result.searchQuery);
    }

    if (result.articles && result.articles.length > 0) {
      console.log('\nRelevant articles:');
      result.articles.forEach((article: any, index: number) => {
        console.log(`${index + 1}. ${agent.formatArticle(article, `A${index + 1}`)}`);
      });
    } else {
      console.log('\nNo relevant articles found.');
    }

    console.log(`\n${isSmart ? 'Smart Forecast' : 'Forecast'}:`);
    console.log(result.forecast);
  } catch (error) {
    console.error(`Error making ${forecastType}:`, error);
  }
}

/**
 * Handle enhanced smart forecast with news command
 * @param {Object} context - The CLI context
 * @param {string} rawInput - The raw input without the command prefix
 */
async function handleEnhancedSmartForecastWithNews(context, rawInput) {
  const { startDate, endDate, question, usingDefaultDates } = parseDateParameters(rawInput);

  console.log(`Making enhanced smart forecast with news search: "${question}"`);
  console.log(`Date range: ${startDate} to ${endDate}`);
  console.log(usingDefaultDates ? '(Using default date range)' : '(Using provided date range)');

  try {
    const result = await context.agents.enhancedSmartForecast.process(question, {
      startDate,
      endDate,
      topK: 20
    });

    // Display decision history
    console.log('\nDecision History:');
    result.decision_history.forEach((decision) => {
      console.log(`Round ${decision.round}: ${decision.action} - ${decision.reasoning}`);
    });

    // Display articles if available
    if (result.articles && result.articles.length > 0) {
      console.log('\nRelevant articles:');
      result.articles.forEach((article, index) => {
        console.log(`${index + 1}. ${context.agents.enhancedSmartForecast.formatArticle(article, `A${index + 1}`)}`);
      });
    } else {
      console.log('\nNo relevant articles found.');
    }

    console.log(`\nEnhanced Smart Forecast (used ${result.rounds_used}/${result.max_rounds} rounds):`);
    console.log(result.forecast);
  } catch (error) {
    console.error('Error making enhanced smart forecast:', error);
  }
}

/**
 * Handle Wikipedia search command
 * @param {Object} context - The CLI context
 * @param {string} rawInput - The raw input without the command prefix
 */
async function handleWikipedia(context, rawInput) {
  // Check for limit parameter
  let limit = 1; // Default value
  const limitMatch = rawInput.match(/--limit\s+(\d+)/);
  if (limitMatch && limitMatch[1]) {
    limit = parseInt(limitMatch[1], 10);
    // Remove the limit parameter from the input
    rawInput = rawInput.replace(/--limit\s+\d+/, '').trim();
  }

  // The remaining input is the query
  const query = rawInput.trim();

  if (!query) {
    console.log('Error: Please provide a search query.');
    console.log('Example: wikipedia "climate change"');
    return;
  }

  console.log(`Searching Wikipedia for: "${query}"`);
  console.log(`Limit: ${limit} result(s)`);

  try {
    // Use the wikipedia tool from the context
    const wikipediaTool = context.tools.wikipedia;

    // Execute the tool with the provided parameters
    const result = await wikipediaTool.execute({
      query,
      limit
    });

    // Display the results
    console.log('\nWikipedia Results:');
    console.log('=================\n');

    if (!result.results || result.results.length === 0) {
      console.log('No results found.');
    } else {
      result.results.forEach((article, index) => {
        console.log(`${index + 1}. ${article.title}`);
        console.log(`   URL: ${article.url || 'No URL available'}`);
        console.log(`   Extract: ${article.extract || 'No extract available'}`);
        console.log('');
      });

      console.log(`Total results: ${result.results.length}`);
    }
  } catch (error) {
    console.error('Error searching Wikipedia:', error);
  }
}

/**
 * Handle rank news command
 * @param {Object} context - The CLI context
 * @param {string} rawInput - The raw input without the command prefix
 */
async function handleRankNews(context, rawInput) {
  // Check for top_k parameter
  let topK = 10; // Default value
  const topKMatch = rawInput.match(/--top_k\s+(\d+)/);
  if (topKMatch && topKMatch[1]) {
    topK = parseInt(topKMatch[1], 10);
    // Remove the top_k parameter from the input
    rawInput = rawInput.replace(/--top_k\s+\d+/, '').trim();
  }

  // Check for remove_duplicates parameter
  let removeDuplicates = true; // Default value
  if (rawInput.includes('--no-duplicates')) {
    removeDuplicates = false;
    // Remove the parameter from the input
    rawInput = rawInput.replace(/--no-duplicates/, '').trim();
  }

  // Parse the query - it should be in quotes
  const quotedStrings = [];
  let match;
  const quoteRegex = /"([^"]*)"|'([^']*)'/g;

  while ((match = quoteRegex.exec(rawInput)) !== null) {
    quotedStrings.push(match[1] || match[2]);
  }

  // Check if we have at least a query
  if (quotedStrings.length < 1) {
    console.log('Error: Please provide a query in quotes.');
    console.log('Example: rank-news "climate change"');
    return;
  }

  const query = quotedStrings[0];

  // Parse date parameters
  const { startDate, endDate, usingDefaultDates } = parseDateParameters(rawInput, 10);

  console.log(`Date range: ${startDate} to ${endDate}`);
  console.log(usingDefaultDates ? '(Using default date range)' : '(Using provided date range)');
  console.log(`Ranking news articles for query: "${query}"`);
  console.log(`Top results: ${topK}`);
  console.log(`Remove duplicates: ${removeDuplicates ? 'Yes' : 'No'}`);

  try {
    // Use the news ranker tool from the context
    const newsRanker = context.tools.news_ranker;

    // Execute the tool with the provided parameters
    const result = await newsRanker.execute({
      query,
      start_date: startDate,
      end_date: endDate,
      top_k: topK,
      remove_duplicates: removeDuplicates
    });

    // Display the results
    console.log('\nRanked News Articles:');
    console.log('=====================\n');

    if (!result.articles || result.articles.length === 0) {
      console.log('No articles found.');
    } else {
      result.articles.forEach((article, index) => {
        // Use the forecast agent's formatArticle method
        console.log(`${index + 1}. ${context.agents.forecast.formatArticle(article, `A${index + 1}`)}`);
        console.log(`   URL: ${article.url || 'No URL available'}`);
        console.log('');
      });

      console.log(`Total articles ranked: ${result.articles.length}`);
    }
  } catch (error) {
    console.error('Error ranking news articles:', error);
  }
}

/**
 * Display help information
 */
function displayHelp() {
  console.log('\nAvailable commands:');
  console.log('  exit (e) - Exit the CLI');
  console.log('  help (h) - Show this help message');
  console.log('  forecast (f) <question> - Make a forecast');
  console.log('  forecast-news (fn) <question> [<start_date> <end_date>] - Make a forecast with news search');
  console.log('  smart-forecast-news (sfn) <question> [<start_date> <end_date>] - Make a smart forecast with news search');
  console.log('  enhanced-smart-forecast-news (esfn) <question> [<start_date> <end_date>] - Make an enhanced multi-round smart forecast');
  console.log('    (If dates are omitted, defaults to 10 days ago until today)');
  console.log('  rank-news (rn) <query> [<start_date> <end_date>] [--top_k <number>] [--no-duplicates] - Rank news articles');
  console.log('    (If dates are omitted, defaults to 10 days ago until today)');
  console.log('    (Use --no-duplicates to keep duplicate article titles)');
  console.log('  wikipedia (wiki) <query> [--limit <number>] - Search Wikipedia for information');
  console.log('    (Use --limit to specify the number of results to return, default is 1)');
  console.log('');
  console.log('Shortcuts:');
  console.log('  e - exit');
  console.log('  h - help');
  console.log('  f - forecast');
  console.log('  fn - forecast-news');
  console.log('  sfn - smart-forecast-news');
  console.log('  esfn - enhanced-smart-forecast-news');
  console.log('  rn - rank-news');
  console.log('  wiki - wikipedia');
  console.log('');
}

/**
 * Prompt the user for input
 * @param {Object} context - The CLI context containing agents and other resources
 */
function promptUser(context) {
  rl.question('> ', async (input) => {
    const lowerInput = input.toLowerCase();

    // Exit command
    if (lowerInput === 'exit' || lowerInput === 'e') {
      console.log('Goodbye!');
      rl.close();
      process.exit(0);
    }
    // Help command
    else if (lowerInput === 'help' || lowerInput === 'h') {
      displayHelp();
      promptUser(context);
    }
    // Forecast with news command (fn)
    else if (lowerInput.startsWith('forecast-news ') || lowerInput.startsWith('fn ')) {
      const prefix = lowerInput.startsWith('fn ') ? 'fn ' : 'forecast-news ';
      await handleForecastWithNews(context, input.substring(prefix.length));
      promptUser(context);
    }
    // Smart forecast with news command (sfn)
    else if (lowerInput.startsWith('smart-forecast-news ') || lowerInput.startsWith('sfn ')) {
      const prefix = lowerInput.startsWith('sfn ') ? 'sfn ' : 'smart-forecast-news ';
      await handleForecastWithNews(context, input.substring(prefix.length), true);
      promptUser(context);
    }
    // Enhanced smart forecast with news command (esfn)
    else if (lowerInput.startsWith('enhanced-smart-forecast-news ') || lowerInput.startsWith('esfn ')) {
      const prefix = lowerInput.startsWith('esfn ') ? 'esfn ' : 'enhanced-smart-forecast-news ';
      await handleEnhancedSmartForecastWithNews(context, input.substring(prefix.length));
      promptUser(context);
    }
    // Rank news command (rn)
    else if (lowerInput.startsWith('rank-news ') || lowerInput.startsWith('rn ')) {
      const prefix = lowerInput.startsWith('rn ') ? 'rn ' : 'rank-news ';
      await handleRankNews(context, input.substring(prefix.length));
      promptUser(context);
    }
    // Forecast command (f)
    else if (lowerInput.startsWith('forecast ') || lowerInput.startsWith('f ')) {
      const prefix = lowerInput.startsWith('f ') ? 'f ' : 'forecast ';
      await handleForecast(context, input.substring(prefix.length));
      promptUser(context);
    }
    // Wikipedia command (wiki)
    else if (lowerInput.startsWith('wikipedia ') || lowerInput.startsWith('wiki ')) {
      const prefix = lowerInput.startsWith('wiki ') ? 'wiki ' : 'wikipedia ';
      await handleWikipedia(context, input.substring(prefix.length));
      promptUser(context);
    }
    // Unknown command
    else {
      console.log('Unknown command. Type "help" or "h" for available commands.');
      promptUser(context);
    }
  });
}

/**
 * Initialize the CLI
 */
async function initCLI() {
  console.log('Initializing CLI...');

  // Initialize LLM provider
  console.log(`Initializing LLM provider: ${config.llm.defaultProvider}`);
  const llmProvider = await createLLMProvider(
    config.llm.defaultProvider,
    config.llm[config.llm.defaultProvider]
  );

  // Create a unified LLM config for all components
  const llmConfig = {
    apiKey: process.env[`${config.llm.defaultProvider.toUpperCase()}_API_KEY`],
    ...config.llm[config.llm.defaultProvider]
  };

  // Initialize tools with the unified LLM provider
  console.log('Initializing tools with unified LLM provider...');

  // Override the tool configs to use the same LLM provider
  const unifiedToolsConfig = { ...config.tools };

  // Add LLM config to each tool that might need it
  if (unifiedToolsConfig.news_ranker) {
    unifiedToolsConfig.news_ranker = {
      ...unifiedToolsConfig.news_ranker,
      llmType: config.llm.defaultProvider,
      llmConfig: llmConfig
    };
  }

  const tools = await createTools(unifiedToolsConfig);
  console.log(`Initialized tools: ${Object.keys(tools).join(', ')}`);

  // Initialize agents with the unified LLM provider
  console.log('Initializing forecast agents with unified LLM provider...');

  // Use common agent configuration for all agents
  const commonAgentConfig = config.agent.common;

  const forecastAgent = await createAgent(
    'forecast',
    {
      ...commonAgentConfig,
      // Add any forecast-specific config here if needed
    },
    llmProvider,
    tools
  );

  const smartForecastAgent = await createAgent(
    'smart_forecast',
    {
      ...commonAgentConfig,
      // Add any smart-forecast-specific config here if needed
    },
    llmProvider,
    tools
  );

  // TODO: Add any specific configuration for enhanced smart forecast
  const enhancedSmartForecastAgent = await createAgent(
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

  // Create CLI context
  const cliContext = {
    agents: {
      forecast: forecastAgent,
      smartForecast: smartForecastAgent,
      enhancedSmartForecast: enhancedSmartForecastAgent
    },
    tools: tools,
    llmProvider: llmProvider,
    llmConfig: llmConfig
  };

  console.log('\n=== Forecast CLI ===');
  console.log('Type "exit" (or "e") to quit');
  console.log('Type "help" (or "h") for available commands');
  console.log('Type "forecast" (or "f") <question> to make a forecast');
  console.log('Type "forecast-news" (or "fn") <question> [<start_date> <end_date>] to make a forecast with news search');
  console.log('Type "smart-forecast-news" (or "sfn") <question> [<start_date> <end_date>] to make a smart forecast with news search');
  console.log('Type "enhanced-smart-forecast-news" (or "esfn") <question> [<start_date> <end_date>] to make an enhanced multi-round smart forecast');
  console.log('  (If dates are omitted, defaults to 10 days ago until today)');
  console.log('Type "rank-news" (or "rn") <query> [<start_date> <end_date>] [--top_k <number>] [--no-duplicates] to rank news articles');
  console.log('  (If dates are omitted, defaults to 10 days ago until today)');
  console.log('Example: forecast Will it rain tomorrow?');
  console.log('Example: forecast-news Will SpaceX launch a rocket this month? 2024-01-01 2024-05-31');
  console.log('Example: smart-forecast-news Will SpaceX launch a rocket this month?');
  console.log('Example: enhanced-smart-forecast-news Will SpaceX launch a rocket this month?');
  console.log('Example: rank-news "climate change" 2023-01-01 2023-12-31 --top_k 5');
  console.log('Example: rank-news "SpaceX rocket" --no-duplicates');
  console.log('Example: wikipedia "artificial intelligence" --limit 3');
  console.log('');

  // Start the CLI loop with context
  promptUser(cliContext);
}

// Start the CLI
initCLI().catch(error => {
  console.error('Error initializing CLI:', error);
  process.exit(1);
});

// No longer exporting parseDateParameters via module.exports as this is an ESM module.
// If parseDateParameters needs to be exported, it should be done with `export function`.
// For now, assuming it's internal to cli.ts.
