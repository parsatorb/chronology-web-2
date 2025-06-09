// New version of the cli where all logic exists within the routers.
import dotenv from 'dotenv';
dotenv.config();
import readline from 'readline';

import { forecastRouter } from "@server/api/forecast";
import { taskRouter } from "@server/api/tasks";
import { createContext } from "@server/index";
import { Context } from './trpc/core';
import WikipediaTool from '@server/tools/wikipedia';
import NewsRankerTool from '@server/tools/newsRanker';

import { parseDateParameters } from './utils';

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
  console.log('Example: forecast Will it rain tomorrow?');
  console.log('Example: forecast-news Will SpaceX launch a rocket this month? 2024-01-01 2024-05-31');
  console.log('Example: smart-forecast-news Will SpaceX launch a rocket this month?');
  console.log('Example: enhanced-smart-forecast-news Will SpaceX launch a rocket this month?');
  console.log('Example: rank-news "climate change" 2023-01-01 2023-12-31 --top_k 5');
  console.log('Example: rank-news "SpaceX rocket" --no-duplicates');
  console.log('Example: wikipedia "artificial intelligence" --limit 3');
  console.log('');
}

/**
 * Prompt the user for input
 * @param {Object} context - The CLI context containing agents and other resources
 */
async function promptUser(context: Context) {
  // Create callers from your routers:
  const forecastCaller = forecastRouter.createCaller(context);
  const taskCaller = taskRouter.createCaller(context);

  // Initialize independant tools directly
  const wikipediaTool = new WikipediaTool(context.config.tools.wikipedia);
  await wikipediaTool.initialize();
  const newsRankerTool = new NewsRankerTool(context.config.tools.news_ranker);
  await newsRankerTool.initialize();

  rl.question('> ', async (input) => {
    const lowerInput = input.toLowerCase();

    if (lowerInput === 'exit' || lowerInput === 'e') {
      console.log('Goodbye!');
      rl.close();
      process.exit(0);
    }
    else if (lowerInput === 'help' || lowerInput === 'h') {
      displayHelp();
      promptUser(context);
    }
    /* ================================================================= */
    /*                   Forecast with news command                      */
    /* ================================================================= */
    else if (lowerInput.startsWith('forecast-news ') || lowerInput.startsWith('fn ')) {
      const prefix = lowerInput.startsWith('fn ') ? 'fn ' : 'forecast-news ';
      const rawInput = input.substring(prefix.length).trim();
      const { startDate, endDate, question, usingDefaultDates } = parseDateParameters(rawInput);

      if (!question) {
        console.log('Error: Please provide a question for the forecast with news.');
        promptUser(context);
        return;
      }

      console.log(`Making forecast with news search: "${question}"`);
      console.log(`Date range: ${startDate} to ${endDate}`);
      console.log(usingDefaultDates ? '(Using default date range)' : '(Using provided date range)');

      try {
        const task = await taskCaller.create({ name: question, question: question });
        const result = await forecastCaller.v2({ taskId: task.id, start_date: startDate, end_date: endDate });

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
      promptUser(context);
    }
    /* ================================================================= */
    /*                 Smart forecast with news command                  */
    /* ================================================================= */
    else if (lowerInput.startsWith('smart-forecast-news ') || lowerInput.startsWith('sfn ')) {
      const prefix = lowerInput.startsWith('sfn ') ? 'sfn ' : 'smart-forecast-news ';
      const rawInput = input.substring(prefix.length).trim();
      const { startDate, endDate, question, usingDefaultDates } = parseDateParameters(rawInput); // endDate is not used by smart forecast, but parseDateParameters returns it

      if (!question) {
        console.log('Error: Please provide a question for the smart forecast with news.');
        promptUser(context);
        return;
      }

      console.log(`Making smart forecast with news search: "${question}"`);
      console.log(`Date range: ${startDate} to ${endDate}`); // Still display for user context
      console.log(usingDefaultDates ? '(Using default date range)' : '(Using provided date range)');

      try {
        const task = await taskCaller.create({ name: question, question: question });
        const result = await forecastCaller.smart({ taskId: task.id, today: endDate }); // Use endDate as 'today' for smart forecast

        if (result.search_query) {
          console.log('\nGenerated search query:', result.search_query);
        }

        if (result.search_result && result.search_result.results.length > 0) {
          console.log('\nRelevant articles:');
          result.search_result.results.forEach((article: any, index: number) => {
            console.log(`${index + 1}. ${article.title} - ${article.url}`);
          });
        } else {
          console.log('\nNo relevant articles found.');
        }
        console.log('\nSmart Forecast:');
        console.log(result.forecast);
      } catch (error) {
        console.error('Error making smart forecast:', error);
      }
      promptUser(context);
    }
    /* ================================================================= */
    /*             Enhanced smart forecast with news command             */
    /* ================================================================= */
    else if (lowerInput.startsWith('enhanced-smart-forecast-news ') || lowerInput.startsWith('esfn ')) {
      const prefix = lowerInput.startsWith('esfn ') ? 'esfn ' : 'enhanced-smart-forecast-news ';
      const rawInput = input.substring(prefix.length).trim();
      const { startDate, endDate, question, usingDefaultDates } = parseDateParameters(rawInput); // endDate is used as 'today'

      if (!question) {
        console.log('Error: Please provide a question for the enhanced smart forecast with news.');
        promptUser(context);
        return;
      }

      console.log(`Making enhanced smart forecast with news search: "${question}"`);
      console.log(`Date range: ${startDate} to ${endDate}`);
      console.log(usingDefaultDates ? '(Using default date range)' : '(Using provided date range)');

      try {
        const task = await taskCaller.create({ name: question, question: question });
        const result = await forecastCaller.enhanced({ taskId: task.id, today: endDate });

        // Display decision history
        console.log('\nDecision History:');
        result.decision_history.forEach((decision: any) => {
          console.log(`Round ${decision.round}: ${decision.action} - ${decision.reasoning}`);
        });

        // Display articles if available
        if (result.search_result && result.search_result.results.length > 0) {
          console.log('\nRelevant articles:');
          result.search_result.results.forEach((article: any, index: number) => {
            console.log(`${index + 1}. ${article.title} - ${article.url}`);
          });
        } else {
          console.log('\nNo relevant articles found.');
        }

        console.log(`\nEnhanced Smart Forecast (used ${result.rounds_used}/${result.max_rounds} rounds):`);
        console.log(result.forecast);
      } catch (error) {
        console.error('Error making enhanced smart forecast:', error);
      }
      promptUser(context);
    }
    /* ================================================================= */
    /*                         Rank news command                         */
    /* ================================================================= */
    else if (lowerInput.startsWith('rank-news ') || lowerInput.startsWith('rn ')) {
      const prefix = lowerInput.startsWith('rn ') ? 'rn ' : 'rank-news ';
      let rawInput = input.substring(prefix.length).trim();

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
        promptUser(context);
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
        const result = await newsRankerTool.execute({
          query,
          start_date: startDate,
          end_date: endDate,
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
            console.log('');
          });
          console.log(`Total articles ranked: ${result.articles.length}`);
        }
      } catch (error) {
        console.error('Error ranking news articles:', error);
      }
      promptUser(context);
    }
    /* ================================================================= */
    /*                          Forecast command                         */
    /* ================================================================= */
    else if (lowerInput.startsWith('forecast ') || lowerInput.startsWith('f ')) {
      const prefix = lowerInput.startsWith('f ') ? 'f ' : 'forecast ';
      const question = input.substring(prefix.length).trim();
      if (!question) {
        console.log('Error: Please provide a question for the forecast.');
        promptUser(context);
        return;
      }
      console.log(`Making forecast: "${question}"`);
      try {
        const task = await taskCaller.create({ name: question, question: question });
        const result = await forecastCaller.base({ taskId: task.id });
        console.log('\nForecast:');
        console.log(result.forecast);
      } catch (error) {
        console.error('Error making forecast:', error);
      }
      promptUser(context);
    }
    /* ================================================================= */
    /*                         Wikipedia command                         */
    /* ================================================================= */
    else if (lowerInput.startsWith('wikipedia ') || lowerInput.startsWith('wiki ')) {
      const prefix = lowerInput.startsWith('wiki ') ? 'wiki ' : 'wikipedia ';
      let rawInput = input.substring(prefix.length).trim();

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
        promptUser(context);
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
      promptUser(context);
    }
    /* ================================================================= */
    /*                          Unknown command                          */
    /* ================================================================= */
    else {
      console.log('Unknown command. Type "help" or "h" for available commands.');
      promptUser(context);
    }
  });
}



async function main() {
  const ctx = await createContext()
  displayHelp()
  promptUser(ctx)
}

main().catch(console.error);
