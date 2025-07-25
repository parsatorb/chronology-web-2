// New version of the cli where all logic exists within the routers.
import dotenv from 'dotenv';
dotenv.config();
import readline from 'readline';

import { taskRouter } from "@server/api/tasks";
import { createContext } from "@server/index";
import { Context } from './trpc/core';
import WikipediaTool from '@server/tools/wikipedia';
import NewsRankerTool from '@server/tools/newsRanker';
import NewsSearchTool from '@server/tools/news';
import GoogleSearchTool from '@server/tools/google';
import WebpageReaderTool from '@server/tools/webpageReader';
import { populateHistoricalPrices } from './services/evaluation/populate';
import { runBatchEvaluation } from './services/evaluation';
import { baseForecast, v2Forecast, smartForecast, enhancedForecast } from './services/forecast';

import { populateHistoricalPrices } from './services/evaluation/populate';
import { runEvaluationService } from './services/evaluation';
import { baseForecast, v2Forecast, smartForecast, enhancedForecast } from './services/forecast';

import { parseDateParameters } from './utils';
import { Article } from './shared/types/Article.types';

type TaskCaller = Awaited<ReturnType<typeof taskRouter.createCaller>>;

// Create readline interface
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

/**
 * Display help information
 */
function displayHelp() {
  console.log('\n=== Forecast CLI ===');
  console.log('\nAvailable commands:');
  console.log('  exit (e) - Exit the CLI');
  console.log('  help (h) - Show this help message');
  console.log('  forecast (f) <question> - Make a forecast');
  console.log('  forecast-news (fn) <question> [<start_date> <end_date>] - Make a forecast with news search');
  console.log('  smart-forecast-news (sfn) <question> [<start_date> <end_date>] - Make a smart forecast with news search');
  console.log('  enhanced-smart-forecast-news (esfn) <question> [<start_date> <end_date>] [--maxRounds <number>] [--temperature <number>] [--maxTokens <number>] - Make an enhanced multi-round smart forecast');
  console.log('    (If dates are omitted, defaults to 10 days ago until today)');
  console.log('  rank-news (rn) <query> [<start_date> <end_date>] [--top_k <number>] [--no-duplicates] - Rank news articles');
  console.log('    (If dates are omitted, defaults to 10 days ago until today)');
  console.log('    (Use --no-duplicates to keep duplicate article titles)');
  console.log('  google (g) <query> [--limit <number>] [--rank] [--no-duplicates] - Search Google for information');
  console.log('    (Use --limit to specify the number of results to return, default is 5)');
  console.log('    (Use --rank to rank results by relevance to the query)');
  console.log('  wikipedia (wiki) <query> [--limit <number>] - Search Wikipedia for information');
  console.log('    (Use --limit to specify the number of results to return, default is 1)');
  console.log('  webpage (web) <url> - Read and display the content of a webpage');
  console.log('  populate-prices (pp) - Populate historical prices from Polymarket');
  console.log('  evaluate-all (ea) - Run batch evaluation of tasks');
  console.log('  webpage (web) <url> - Read and display the content of a webpage');
  console.log('  populate-prices (pp) - Populate historical prices from Polymarket');
  console.log('  evaluate-all (ea) - Run batch evaluation of tasks');
  console.log('');
  console.log('Shortcuts:');
  console.log('  e - exit');
  console.log('  h - help');
  console.log('  f - forecast');
  console.log('  fn - forecast-news');
  console.log('  sfn - smart-forecast-news');
  console.log('  esfn - enhanced-smart-forecast-news');
  console.log('  rn - rank-news');
  console.log('  g - google');
  console.log('  wiki - wikipedia');
  console.log('  web - webpage');
  console.log('  pp - populate-prices');
  console.log('  ea - evaluate-all');
  console.log('  web - webpage');
  console.log('  pp - populate-prices');
  console.log('  ea - evaluate-all');
  console.log('');
  console.log('Example: forecast Will it rain tomorrow?');
  console.log('Example: forecast-news Will SpaceX launch a rocket this month? 2024-01-01 2024-05-31');
  console.log('Example: smart-forecast-news Will SpaceX launch a rocket this month?');
  console.log('Example: enhanced-smart-forecast-news Will SpaceX launch a rocket this month? --maxRounds 5 --temperature 0.5 --maxTokens 1000');
  console.log('Example: rank-news "climate change" 2023-01-01 2023-12-31 --top_k 5');
  console.log('Example: rank-news "SpaceX rocket" --no-duplicates');
  console.log('Example: google "machine learning" --limit 10');
  console.log('Example: google "climate change" --rank --limit 15 --no-duplicates');
  console.log('Example: wikipedia "artificial intelligence" --limit 3');
  console.log('Example: webpage https://example.com');
  console.log('');
}


/**
 * Handle forecast with news command
 * @param {Object} params - Parameters for the command
 * @param {string} params.rawInput - The raw input without the command prefix
 * @param {any} params.taskCaller - The tRPC caller for task router
 * @param {Context} params.context - The tRPC context
 */
async function handleForecastNews({ rawInput, taskCaller, context }: { rawInput: string, taskCaller: TaskCaller, context: Context }) {
  const { startDate, endDate, question, usingDefaultDates } = parseDateParameters(rawInput);

  if (!question) {
    console.log('Error: Please provide a question for the forecast with news.');
    return;
  }

  console.log(`Making forecast with news search: "${question}"`);
  console.log(`Date range: ${startDate} to ${endDate}`);
  console.log(usingDefaultDates ? '(Using default date range)' : '(Using provided date range)');

  try {
    const task = await taskCaller.create({ name: question, question: question });
    const result = await v2Forecast(context, task.id, startDate, endDate);

    if (result.search_result && result.search_result.results.length > 0) {
      console.log('\nRelevant articles:');
      result.search_result.results.forEach((article: any, index: number) => {
        console.log(`${index + 1}. ${article.title} - ${article.url}`);
      });
    } else {
      console.log('\nNo relevant articles found.');
    }
    console.log('\nForecast:');
    console.log(result.forecast);
  } catch (error) {
    console.error('Error making forecast with news:', error);
  }
}

/**
 * Handle smart forecast with news command
 * @param {Object} params - Parameters for the command
 * @param {string} params.rawInput - The raw input without the command prefix
 * @param {any} params.taskCaller - The tRPC caller for task router
 * @param {Context} params.context - The tRPC context
 */
async function handleSmartForecastNews({ rawInput, taskCaller, context }: { rawInput: string, taskCaller: TaskCaller, context: Context }) {
  const { startDate, endDate, question, usingDefaultDates } = parseDateParameters(rawInput);

  if (!question) {
    console.log('Error: Please provide a question for the smart forecast with news.');
    return;
  }

  console.log(`Making smart forecast with news search: "${question}"`);
  console.log(`Date range: ${startDate} to ${endDate}`);
  console.log(usingDefaultDates ? '(Using default date range)' : '(Using provided date range)');

  try {
    const task = await taskCaller.create({ name: question, question: question });
    const result = await smartForecast(context, task.id, startDate, endDate);

    if (result.search_query) {
      console.log('\nGenerated search query:', result.search_query);
    }

    if (result.search_result && result.search_result.results.length > 0) {
      console.log('\nRelevant articles:');
      result.search_result.results.forEach((article: any, index: number) => {
        console.log(`${index + 1}. ${article.title} - ${article.url} - Relevance: ${article.relevance}`);
      });
    } else {
      console.log('\nNo relevant articles found.');
    }
    console.log('\nSmart Forecast:');
    console.log(result.forecast);
  } catch (error) {
    console.error('Error making smart forecast:', error);
  }
}

/**
 * Handle enhanced smart forecast with news command
 * @param {Object} params - Parameters for the command
 * @param {string} params.rawInput - The raw input without the command prefix
 * @param {any} params.taskCaller - The tRPC caller for task router
 * @param {Context} params.context - The tRPC context
 */
async function handleEnhancedSmartForecastNews({ rawInput, taskCaller, context }: { rawInput: string, taskCaller: TaskCaller, context: Context }) {
  // Parse maxRounds parameter
  let maxRounds: number | undefined;
  const maxRoundsMatch = rawInput.match(/--maxRounds\s+(\d+)/);
  if (maxRoundsMatch && maxRoundsMatch[1]) {
    maxRounds = parseInt(maxRoundsMatch[1], 10);
    rawInput = rawInput.replace(/--maxRounds\s+\d+/, '').trim();
  }

  // Parse temperature parameter
  let temperature: number | undefined;
  const temperatureMatch = rawInput.match(/--temperature\s+([\d.]+)/);
  if (temperatureMatch && temperatureMatch[1]) {
    temperature = parseFloat(temperatureMatch[1]);
    rawInput = rawInput.replace(/--temperature\s+[\d.]+/, '').trim();
  }

  // Parse maxTokens parameter
  let maxTokens: number | undefined;
  const maxTokensMatch = rawInput.match(/--maxTokens\s+(\d+)/);
  if (maxTokensMatch && maxTokensMatch[1]) {
    maxTokens = parseInt(maxTokensMatch[1], 10);
    rawInput = rawInput.replace(/--maxTokens\s+\d+/, '').trim();
  }

  const { startDate, endDate, question, usingDefaultDates } = parseDateParameters(rawInput);

  if (!question) {
    console.log('Error: Please provide a question for the enhanced smart forecast with news.');
    return;
  }

  console.log(`Making enhanced smart forecast with news search: "${question}"`);
  console.log(`Date range: ${startDate} to ${endDate}`);
  console.log(usingDefaultDates ? '(Using default date range)' : '(Using provided date range)');

  try {
    const task = await taskCaller.create({ name: question, question: question });
    const result = await enhancedForecast(
      context,
      task.id,
      startDate,
      endDate,
      maxRounds ?? 10,
      temperature ?? 0.3,
      maxTokens ?? 500,
    );

    // Display decision history
    console.log('\nDecision History:');
    result.decision_history.forEach((decision: any) => {
      console.log(`Round ${decision.round}: ${decision.action} - ${decision.reasoning}`);
    });

    // Display articles if available
    if (result.search_result && result.search_result.results.length > 0) {
      console.log('\nRelevant articles:');
      result.search_result.results.forEach((article: any, index: number) => {
        const expandedFlag = article.expanded ? ' - [EXPANDED]' : '';
        console.log(`${index + 1}. ${article.title} - ${article.url} - Relevance: ${article.relevance_score} ${expandedFlag}`);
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
 * Handle rank news command
 * @param {Object} params - Parameters for the command
 * @param {string} params.rawInput - The raw input without the command prefix
 * @param {any} params.newsRankerTool - The initialized NewsRankerTool
 * @param {any} params.newsSearchTool - The initialized NewsSearchTool
 */
async function handleRankNews({ rawInput, newsRankerTool, newsSearchTool }: { 
  rawInput: string, 
  newsRankerTool: NewsRankerTool,
  newsSearchTool: NewsSearchTool 
}) {
  // Check for top_k parameter
  let topK = 10; // Default value
  const topKMatch = rawInput.match(/--top_k\s+(\d+)/);
  if (topKMatch && topKMatch[1]) {
    topK = parseInt(topKMatch[1], 10);
    rawInput = rawInput.replace(/--top_k\s+\d+/, '').trim();
  }

  // Check for remove_duplicates parameter
  let removeDuplicates = true; // Default value
  if (rawInput.includes('--no-duplicates')) {
    removeDuplicates = false;
    rawInput = rawInput.replace(/--no-duplicates/, '').trim();
  }

  // Parse the query - it should be in quotes
  const quotedStrings = [];
  let match;
  const quoteRegex = /"([^"]*)"|'([^']*)'/g;

  while ((match = quoteRegex.exec(rawInput)) !== null) {
    quotedStrings.push(match[1] || match[2]);
  }

  if (quotedStrings.length < 1) {
    console.log('Error: Please provide a query in quotes for rank-news.');
    console.log('Example: rank-news "climate change"');
    return;
  }

  const query = quotedStrings[0];
  const { startDate, endDate, usingDefaultDates } = parseDateParameters(rawInput, 10);

  console.log(`Date range: ${startDate} to ${endDate}`);
  console.log(usingDefaultDates ? '(Using default date range)' : '(Using provided date range)');
  console.log(`Ranking news articles for query: "${query}"`);
  console.log(`Top results: ${topK}`);
  console.log(`Remove duplicates: ${removeDuplicates ? 'Yes' : 'No'}`);

  try {
    // First, search for news articles using the NewsSearchTool
    console.log('Searching for news articles...');
    const searchResults = await newsSearchTool.execute({
      query,
      start_date: startDate,
      end_date: endDate,
      top_k: topK * 2 // Get more articles than needed to ensure we have enough after ranking
    });

    // Extract articles from the search results
    const articles = searchResults.articles || searchResults.results || [];
    
    if (articles.length === 0) {
      console.log('No articles found with the given query and date range.');
      return;
    }
    
    console.log(`Found ${articles.length} articles, now ranking them by relevance...`);
    
    // Now rank the articles using the NewsRankerTool
    const result = await newsRankerTool.execute({
      query,
      articles,
      top_k: topK,
      remove_duplicates: removeDuplicates,
    });

    console.log('\nRanked News Articles:');
    console.log('=====================\n');

    if (!result.articles || result.articles.length === 0) {
      console.log('No articles found.');
    } else {
      result.articles.forEach((article: any, index: number) => {
        console.log(`${index + 1}. ${article.title}`);
        console.log(`   URL: ${article.url || 'No URL available'}`);
        console.log(`   Relevance: ${article.relevance_score !== undefined ? article.relevance_score.toFixed(2) : 'Not available'}`);
        console.log('');
      });
      console.log(`Total articles ranked: ${result.articles.length}`);
    }
  } catch (error) {
    console.error('Error ranking news articles:', error);
  }
}

/**
 * Handle forecast command
 * @param {Object} params - Parameters for the command
 * @param {string} params.question - The question for the forecast
 * @param {any} params.taskCaller - The tRPC caller for task router
 * @param {Context} params.context - The tRPC context
 */
async function handleForecast({ question, taskCaller, context }: { question: string, taskCaller: TaskCaller, context: Context }) {
  if (!question) {
    console.log('Error: Please provide a question for the forecast.');
    return;
  }
  console.log(`Making forecast: "${question}"`);
  try {
    const task = await taskCaller.create({ name: question, question: question });
    const result = await baseForecast(context, task.id);
    console.log('\nForecast:');
    console.log(result.forecast);
  } catch (error) {
    console.error('Error making forecast:', error);
  }
}

/**
 * Handle Google search command with optional ranking
 * @param {Object} params - Parameters for the command
 * @param {string} params.rawInput - The raw input without the command prefix
 * @param {any} params.googleTool - The initialized GoogleSearchTool
 * @param {any} params.newsRankerTool - The initialized NewsRankerTool (required for ranking)
 * @param {boolean} params.shouldRank - Whether to rank the results (default: false)
 */
async function handleGoogle({ 
  rawInput, 
  googleTool, 
  newsRankerTool, 
  shouldRank = false 
}: { 
  rawInput: string, 
  googleTool: GoogleSearchTool,
  newsRankerTool?: NewsRankerTool,
  shouldRank?: boolean
}) {
  // Check if we should rank but don't have the ranker tool
  if (shouldRank && !newsRankerTool) {
    console.log('Error: News ranker tool is required for ranking.');
    return;
  }
  
  // Check for rank parameter in the command (overrides the shouldRank parameter)
  if (rawInput.includes('--rank')) {
    shouldRank = true;
    rawInput = rawInput.replace(/--rank/, '').trim();
  }
  
  // Check for limit parameter
  let limit = shouldRank ? 10 : 5; // Default value (10 for ranking, 5 for regular search)
  const limitMatch = rawInput.match(/--limit\s+(\d+)/);
  if (limitMatch && limitMatch[1]) {
    limit = parseInt(limitMatch[1], 10);
    rawInput = rawInput.replace(/--limit\s+\d+/, '').trim();
  }

  // Check for remove_duplicates parameter (only used for ranking)
  let removeDuplicates = true; // Default value
  if (rawInput.includes('--no-duplicates')) {
    removeDuplicates = false;
    rawInput = rawInput.replace(/--no-duplicates/, '').trim();
  }

  // The remaining input is the query
  const query = rawInput.trim();

  if (!query) {
    console.log('Error: Please provide a search query for Google.');
    console.log(`Example: google "${shouldRank ? 'climate change" --rank' : 'machine learning"'}`);
    return;
  }

  console.log(`Searching Google for: "${query}"`);
  console.log(`Limit: ${limit} result(s)`);
  if (shouldRank) {
    console.log(`Remove duplicates: ${removeDuplicates ? 'Yes' : 'No'}`);
  }

  try {
    // Search Google - get more results if we're going to rank them
    console.log('Searching Google...');
    const searchResults = await googleTool.execute({ 
      query, 
      limit
      // limit: shouldRank ? limit * 2 : limit // Get more results if ranking to ensure we have enough after filtering
    });

    // Extract results
    const results = searchResults.results || [];
    
    if (results.length === 0) {
      console.log('No results found from Google search.');
      return;
    }
    
    // If we're not ranking, just display the results
    if (!shouldRank) {
      console.log('\nGoogle Search Results:');
      console.log('=====================\n');

      results.forEach((item: any, index: number) => {
        console.log(`${index + 1}. ${item.title}`);
        console.log(`   Date: ${item.date || 'No date available'}`);
        console.log(`   URL: ${item.url || 'No URL available'}`);
        console.log(`   Snippet: ${item.snippet || 'No snippet available'}`);
        console.log(`   Source: ${item.source_name || 'No source name available'}`);
        console.log('');
      });
      console.log(`Total results: ${results.length}`);
      return;
    }
    
    // If we're ranking, convert and rank the results
    console.log(`Found ${results.length} Google results, now ranking them by relevance...`);
    
    // Convert Google results to Article format for the ranker
    const articles: Article[] = results.map((result: any) => ({
      title: result.title,
      content: result.snippet, // Use snippet as content for ranking
      description: result.snippet,
      url: result.url,
      source: result.source_name, // Use the source name as the source for ranker.
      source_name: result.source_name,
      date: result.date,
      type: result.type,
      shortId: result.shortId
    }));
    
    // Now rank the articles using the NewsRankerTool
    const rankedResults = await newsRankerTool!.execute({
      query,
      articles,
      top_k: limit,
      remove_duplicates: removeDuplicates,
    });

    console.log('\nRanked Google Search Results:');
    console.log('============================\n');

    if (!rankedResults.articles || rankedResults.articles.length === 0) {
      console.log('No results found after ranking.');
    } else {
      rankedResults.articles.forEach((article: any, index: number) => {
        console.log(`${index + 1}. ${article.title}`);
        console.log(`   URL: ${article.url || 'No URL available'}`);
        console.log(`   Snippet: ${article.content || article.description || 'No snippet available'}`);
        console.log(`   Source: ${article.source_name || 'No source name available'}`);
        console.log(`   Relevance: ${article.relevance_score !== undefined ? article.relevance_score.toFixed(2) : 'Not available'}`);
        console.log('');
      });
      console.log(`Total results ranked: ${rankedResults.articles.length}`);
    }
  } catch (error) {
    console.error(`Error ${shouldRank ? 'searching and ranking' : 'searching'} Google results:`, error);
  }
}

/**
 * Handle Wikipedia search command
 * @param {Object} params - Parameters for the command
 * @param {string} params.rawInput - The raw input without the command prefix
 * @param {any} params.wikipediaTool - The initialized WikipediaTool
  */
async function handleWikipedia({ rawInput, wikipediaTool }: { rawInput: string, wikipediaTool: WikipediaTool }) {
  // Check for limit parameter
  let limit = 1; // Default value
  const limitMatch = rawInput.match(/--limit\s+(\d+)/);
  if (limitMatch && limitMatch[1]) {
    limit = parseInt(limitMatch[1], 10);
    rawInput = rawInput.replace(/--limit\s+\d+/, '').trim();
  }

  // The remaining input is the query
  const query = rawInput.trim();

  if (!query) {
    console.log('Error: Please provide a search query for wikipedia.');
    console.log('Example: wikipedia "climate change"');
    return;
  }

  console.log(`Searching Wikipedia for: "${query}"`);
  console.log(`Limit: ${limit} result(s)`);

  try {
    const result = await wikipediaTool.execute({ query, limit });

    console.log('\nWikipedia Results:');
    console.log('=================\n');

    if (!result.results || result.results.length === 0) {
      console.log('No results found.');
    } else {
      result.results.forEach((article: any, index: number) => {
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
 * Handle populate prices command
 */
async function handlePopulatePrices(context: Context) {
  console.log('Populating historical prices...');
  try {
    await populateHistoricalPrices(context);
    console.log('Historical prices populated successfully.');
  } catch (error) {
    console.error('Error populating historical prices:', error);
  }
}

/**
 * Handle Webpage Reader command
 * @param {Object} params - Parameters for the command
 * @param {string} params.rawInput - The raw input without the command prefix
 * @param {any} params.webpageReaderTool - The initialized WebpageReaderTool
 */
async function handleWebpageReader({ rawInput, webpageReaderTool }: { rawInput: string, webpageReaderTool: WebpageReaderTool }) {
  // The input is the URL
  const url = rawInput.trim();

  if (!url) {
    console.log('Error: Please provide a URL for the webpage reader.');
    console.log('Example: webpage https://example.com');
    return;
  }

  console.log(`Reading webpage: "${url}"`);

  try {
    const result = await webpageReaderTool.execute({ url });

    console.log('\nWebpage Content:');
    console.log('===============\n');

    if (!result.content) {
      console.log('No content found or error reading the webpage.');
    } else {
      console.log(`URL: ${result.url}`);
      console.log('\nContent:');
      console.log(result.content);
    }
  } catch (error) {
    console.error('Error reading webpage:', error);
  }
}

/**
 * Handle populate prices command
 */
async function handlePopulatePrices(context: Context) {
  console.log('Populating historical prices...');
  try {
    await populateHistoricalPrices(context);
    console.log('Historical prices populated successfully.');
  } catch (error) {
    console.error('Error populating historical prices:', error);
  }
}

async function promptUser(context: Context) {
  // Create callers from your routers:
  const taskCaller = taskRouter.createCaller(context);

  // Initialize independant tools directly
  const wikipediaTool = new WikipediaTool(context.config.tools.wikipedia);
  await wikipediaTool.initialize();
  const newsSearchTool = new NewsSearchTool(context.config.tools.news_search);
  await newsSearchTool.initialize();
  const newsRankerTool = new NewsRankerTool(context.config.tools.news_ranker);
  await newsRankerTool.initialize();
  const googleTool = new GoogleSearchTool(context.config.tools.google_search);
  await googleTool.initialize();
  const webpageReaderTool = new WebpageReaderTool(context.config.tools.webpage_reader);
  await webpageReaderTool.initialize();

  rl.question('> ', async (input) => {
    const lowerInput = input.toLowerCase();

    if (lowerInput === 'exit' || lowerInput === 'e') {
      console.log('Goodbye!');
      rl.close();
      process.exit(0);
    }
    else if (lowerInput === 'help' || lowerInput === 'h') {
      displayHelp();
    }
    /* ================================================================= */
    /*                   Forecast with news command                      */
    /* ================================================================= */
    else if (lowerInput.startsWith('forecast-news ') || lowerInput.startsWith('fn ')) {
      const prefix = lowerInput.startsWith('fn ') ? 'fn ' : 'forecast-news ';
      const rawInput = input.substring(prefix.length).trim();
      await handleForecastNews({ rawInput, taskCaller, context });
    }
    /* ================================================================= */
    /*                 Smart forecast with news command                  */
    /* ================================================================= */
    else if (lowerInput.startsWith('smart-forecast-news ') || lowerInput.startsWith('sfn ')) {
      const prefix = lowerInput.startsWith('sfn ') ? 'sfn ' : 'smart-forecast-news ';
      const rawInput = input.substring(prefix.length).trim();
      await handleSmartForecastNews({ rawInput, taskCaller, context });
    }
    /* ================================================================= */
    /*             Enhanced smart forecast with news command             */
    /* ================================================================= */
    else if (lowerInput.startsWith('enhanced-smart-forecast-news ') || lowerInput.startsWith('esfn ')) {
      const prefix = lowerInput.startsWith('esfn ') ? 'esfn ' : 'enhanced-smart-forecast-news ';
      const rawInput = input.substring(prefix.length).trim();
      await handleEnhancedSmartForecastNews({ rawInput, taskCaller, context });
    }
    /* ================================================================= */
    /*                         Rank news command                         */
    /* ================================================================= */
    else if (lowerInput.startsWith('rank-news ') || lowerInput.startsWith('rn ')) {
      const prefix = lowerInput.startsWith('rn ') ? 'rn ' : 'rank-news ';
      const rawInput = input.substring(prefix.length).trim();
      await handleRankNews({ rawInput, newsRankerTool, newsSearchTool });
    }
    /* ================================================================= */
    /*                          Forecast command                         */
    /* ================================================================= */
    else if (lowerInput.startsWith('forecast ') || lowerInput.startsWith('f ')) {
      const prefix = lowerInput.startsWith('f ') ? 'f ' : 'forecast ';
      const question = input.substring(prefix.length).trim();
      await handleForecast({ question, taskCaller, context });
    }
    /* ================================================================= */
    /*                          Google command                          */
    /* ================================================================= */
    else if (lowerInput.startsWith('google ') || lowerInput.startsWith('g ')) {
      const prefix = lowerInput.startsWith('g ') ? 'g ' : 'google ';
      const rawInput = input.substring(prefix.length).trim();
      await handleGoogle({ rawInput, googleTool, newsRankerTool });
    }
    /* ================================================================= */
    /*                         Wikipedia command                         */
    /* ================================================================= */
    else if (lowerInput.startsWith('wikipedia ') || lowerInput.startsWith('wiki ')) {
      const prefix = lowerInput.startsWith('wiki ') ? 'wiki ' : 'wikipedia ';
      const rawInput = input.substring(prefix.length).trim();
      await handleWikipedia({ rawInput, wikipediaTool });
    }
    /* ================================================================= */
    /*                         Webpage Reader command                    */
    /* ================================================================= */
    else if (lowerInput.startsWith('webpage ') || lowerInput.startsWith('web ')) {
      const prefix = lowerInput.startsWith('web ') ? 'web ' : 'webpage ';
      const rawInput = input.substring(prefix.length).trim();
      await handleWebpageReader({ rawInput, webpageReaderTool });
    }
    /* ================================================================= */
    /*                     Populate prices command                       */
    /* ================================================================= */
    else if (lowerInput === 'populate-prices' || lowerInput === 'pp') {
      await handlePopulatePrices(context);
    }
    /* ================================================================= */
    /*                     Evaluate all command                          */
    /* ================================================================= */
    else if (lowerInput === 'evaluate-all' || lowerInput === 'ea') {
      await runBatchEvaluation(context);
    }
    /*                         Webpage Reader command                    */
    /* ================================================================= */
    else if (lowerInput.startsWith('webpage ') || lowerInput.startsWith('web ')) {
      const prefix = lowerInput.startsWith('web ') ? 'web ' : 'webpage ';
      const rawInput = input.substring(prefix.length).trim();
      await handleWebpageReader({ rawInput, webpageReaderTool });
    }
    /* ================================================================= */
    /*                     Populate prices command                       */
    /* ================================================================= */
    else if (lowerInput === 'populate-prices' || lowerInput === 'pp') {
      await handlePopulatePrices(context);
    }
    /* ================================================================= */
    /*                     Evaluate all command                          */
    /* ================================================================= */
    else if (lowerInput === 'evaluate-all' || lowerInput === 'ea') {
      await runEvaluationService(context);
    }
    /* ================================================================= */
    /*                          Unknown command                          */
    /* ================================================================= */
    else {
      console.log('Unknown command. Type "help" or "h" for available commands.');
    }
    promptUser(context)
  });
}



async function main() {
  const ctx = await createContext()
  displayHelp()
  promptUser(ctx)
}

main().catch(console.error);
