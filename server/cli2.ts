// New version of the cli where all logic exists within the routers.
import readline from 'readline';
import dotenv from 'dotenv';
dotenv.config();

import { forecastRouter } from "@server/api/forecast";
import { createContext } from "@server/index";
import { Context } from './trpc/core';

// Create readline interface
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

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
function promptUser(context: Context) {
  // Create a “caller” from your router:
  const caller = forecastRouter.createCaller(context);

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
    //   await handleForecastWithNews(context, input.substring(prefix.length));
      promptUser(context);
    }
    // Smart forecast with news command (sfn)
    else if (lowerInput.startsWith('smart-forecast-news ') || lowerInput.startsWith('sfn ')) {
      const prefix = lowerInput.startsWith('sfn ') ? 'sfn ' : 'smart-forecast-news ';
    //   await handleForecastWithNews(context, input.substring(prefix.length), true);
      promptUser(context);
    }
    // Enhanced smart forecast with news command (esfn)
    else if (lowerInput.startsWith('enhanced-smart-forecast-news ') || lowerInput.startsWith('esfn ')) {
      const prefix = lowerInput.startsWith('esfn ') ? 'esfn ' : 'enhanced-smart-forecast-news ';
    //   await handleEnhancedSmartForecastWithNews(context, input.substring(prefix.length));
      promptUser(context);
    }
    // Rank news command (rn)
    else if (lowerInput.startsWith('rank-news ') || lowerInput.startsWith('rn ')) {
      const prefix = lowerInput.startsWith('rn ') ? 'rn ' : 'rank-news ';
    //   await handleRankNews(context, input.substring(prefix.length));
      promptUser(context);
    }
    // Forecast command (f)
    else if (lowerInput.startsWith('forecast ') || lowerInput.startsWith('f ')) {
      const prefix = lowerInput.startsWith('f ') ? 'f ' : 'forecast ';
    //   await handleForecast(context, input.substring(prefix.length));
      caller.base({question: input.substring(prefix.length)})
      promptUser(context);
    }
    // Wikipedia command (wiki)
    else if (lowerInput.startsWith('wikipedia ') || lowerInput.startsWith('wiki ')) {
      const prefix = lowerInput.startsWith('wiki ') ? 'wiki ' : 'wikipedia ';
    //   await handleWikipedia(context, input.substring(prefix.length));
      promptUser(context);
    }
    // Unknown command
    else {
      console.log('Unknown command. Type "help" or "h" for available commands.');
      promptUser(context);
    }
  });
}



async function main() {
  const ctx = await createContext()

  promptUser(ctx)
}

main().catch(console.error);

