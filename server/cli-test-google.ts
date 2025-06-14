/**
 * CLI script to test the Google search tool
 */
import { createTool } from './tools';
import config from './config/default';

async function main() {
  try {
    console.log('Creating Google search tool...');
    const tool = await createTool('google_search', config.tools.google_search);
    
    console.log('Executing Google search...');
    const result = await tool.execute({ query: 'climate change', limit: 10 });
    
    console.log('Search results:');
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error('Error testing Google search:', error);
  }
}

main();
