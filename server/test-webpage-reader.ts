/**
 * Test script for the WebpageReaderTool
 * This script fetches a webpage and converts it to markdown
 */
import WebpageReaderTool from './tools/webpageReader';
import { WebpageReaderConfig } from './config/default';

// URL to test
const testUrl = 'https://en.wikipedia.org/wiki/Markdown';

async function main() {
  try {
    console.log(`Testing WebpageReaderTool with URL: ${testUrl}`);
    
    // Create a new instance of the WebpageReaderTool
    const config: WebpageReaderConfig = {
      enabled: true,
      userAgentRotation: true,
      browserHeaderSimulation: true,
      referrerSpoofing: true,
      retryOnFailure: true,
      maxRetries: 3,
      requestTimeout: 30000,
    };
    
    const webpageReader = new WebpageReaderTool(config);
    await webpageReader.initialize();
    
    // Execute the tool
    console.log('Fetching webpage content...');
    const result = await webpageReader.execute({ url: testUrl });
    
    // Display the result
    console.log('\nWebpage Content (Markdown format):');
    console.log('=================================\n');
    console.log(result.content);
    
    console.log('\nDone!');
  } catch (error) {
    console.error('Error testing WebpageReaderTool:', error);
  }
}

main();
